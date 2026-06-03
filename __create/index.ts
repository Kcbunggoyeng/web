import { AsyncLocalStorage }           from "node:async_hooks";
import nodeConsole                      from "node:console";
import { skipCSRFCheck }                from "@auth/core";
import Credentials                      from "@auth/core/providers/credentials";
import { authHandler, initAuthConfig }  from "@hono/auth-js";
import { Pool, neonConfig }             from "@neondatabase/serverless";
import { compare }                      from "bcryptjs";
import { Hono }                         from "hono";
import { contextStorage }               from "hono/context-storage";
import { cors }                         from "hono/cors";
import { proxy }                        from "hono/proxy";
import { bodyLimit }                    from "hono/body-limit";
import { requestId }                    from "hono/request-id";
import { createHonoServer }             from "react-router-hono-server/node";
import { serializeError }               from "serialize-error";
import ws                               from "ws";
import NeonAdapter                      from "./adapter";
import { getHTMLForErrorPage }          from "./get-html-for-error-page";
import { API_BASENAME, api }            from "./route-builder";

neonConfig.webSocketConstructor = ws;

const als = new AsyncLocalStorage<{ requestId: string }>();

for (const method of ["log", "info", "warn", "error", "debug"] as const) {
  const original = nodeConsole[method].bind(console);
  console[method] = (...args: unknown[]) => {
    const id = als.getStore()?.requestId;
    original(id ? `[traceId:${id}]` : "", ...args);
  };
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = NeonAdapter(pool);
const app = new Hono();
const isProduction = process.env.NODE_ENV === "production";

// =============================================================================
// 1. AUTH MIDDLEWARE — paling atas, tapi skip /api/register
// =============================================================================

app.use("/api/auth/*", async (c, next) => {
  console.log("[AUTH] " + c.req.method + " " + c.req.path);

  const config = initAuthConfig(() => ({
    adapter,
    basePath: "/api/auth",
    secret: process.env.NEXTAUTH_SECRET || "streamy-dev-secret-change-in-production",
    skipCSRFCheck,
    session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
    pages: {
      signIn: "/account/signin",
      error:  "/account/signin",
    },
    cookies: {
      csrfToken: {
        options: { httpOnly: true, secure: isProduction, sameSite: isProduction ? "none" : "lax" },
      },
      sessionToken: {
        options: { httpOnly: true, secure: isProduction, sameSite: isProduction ? "none" : "lax" },
      },
      callbackUrl: {
        options: { secure: isProduction, sameSite: isProduction ? "none" : "lax" },
      },
    },
    callbacks: {
      async jwt({ token, user }: any) {
        if (user) {
          token.id    = user.id;
          token.name  = user.name;
          token.email = user.email;
          token.image = user.image;
        }
        return token;
      },
      async session({ session, token }: any) {
        if (session.user && token) {
          session.user.id    = token.id ?? token.sub;
          session.user.name  = token.name;
          session.user.email = token.email;
          session.user.image = token.image;
        }
        return session;
      },
    },
    providers: [
      Credentials({
        id:   "credentials",
        name: "Credentials",
        credentials: {
          email:    { label: "Email",    type: "email"    },
          password: { label: "Password", type: "password" },
        },
        authorize: async (credentials) => {
          console.log("[AUTH] authorize() dipanggil");
          const email    = credentials?.email    as string | undefined;
          const password = credentials?.password as string | undefined;

          if (!email || !password) return null;

          const existingUser = await adapter.getUserByEmail(email.toLowerCase().trim());
          if (!existingUser) {
            console.warn("[AUTH] User tidak ditemukan:", email);
            return null;
          }

          const matchingAccount = existingUser.accounts?.find(
            (a: any) => a.provider === "credentials"
          );
          if (!matchingAccount?.password) {
            console.warn("[AUTH] Password hash tidak ada untuk:", email);
            return null;
          }

          const isValid = await compare(password, matchingAccount.password);
          if (!isValid) {
            console.warn("[AUTH] Password salah untuk:", email);
            return null;
          }

          console.info("[AUTH] Login berhasil:", email);
          return {
            id:    existingUser.id,
            email: existingUser.email,
            name:  existingUser.name,
            image: existingUser.image ?? null,
          };
        },
      }),
    ],
  }));

  return config(c, next);
});

app.all("/api/auth/*", async (c, next) => {
  console.log("[AUTH] Handler: " + c.req.method + " " + c.req.path);
  return authHandler()(c, next);
});

// =============================================================================
// 2. GLOBAL MIDDLEWARES
// =============================================================================

app.use("*", requestId());

app.use("*", (c, next) => {
  const id = c.get("requestId");
  return als.run({ requestId: id }, () => next());
});

app.use(contextStorage());

app.onError((err, c) => {
  console.error("[SERVER] Error:", err);
  if (c.req.method !== "GET") {
    return c.json({ error: "An error occurred", details: serializeError(err) }, 500);
  }
  return c.html(getHTMLForErrorPage(err), 200);
});

if (process.env.CORS_ORIGINS) {
  app.use("/*", cors({
    origin:      process.env.CORS_ORIGINS.split(",").map((o) => o.trim()),
    credentials: true,
  }));
}

for (const method of ["post", "put", "patch"] as const) {
  app[method]("*", bodyLimit({
    maxSize: 4.5 * 1024 * 1024,
    onError: (c) => c.json({ error: "Body size limit exceeded" }, 413),
  }));
}

// =============================================================================
// 3. ROUTES LAINNYA
// =============================================================================

if (process.env.NEXT_PUBLIC_CREATE_BASE_URL) {
  app.all("/integrations/:path{.+}", async (c) => {
    const queryParams = c.req.query();
    const url =
      process.env.NEXT_PUBLIC_CREATE_BASE_URL +
      "/integrations/" +
      c.req.param("path") +
      (Object.keys(queryParams).length > 0
        ? "?" + new URLSearchParams(queryParams).toString()
        : "");

    return proxy(url, {
      method:   c.req.method,
      body:     c.req.raw.body ?? null,
      redirect: "manual",
      headers: {
        ...c.req.header(),
        "X-Forwarded-For":              process.env.NEXT_PUBLIC_CREATE_HOST ?? "",
        "x-createxyz-host":             process.env.NEXT_PUBLIC_CREATE_HOST ?? "",
        Host:                           process.env.NEXT_PUBLIC_CREATE_HOST ?? "",
        "x-createxyz-project-group-id": process.env.NEXT_PUBLIC_PROJECT_GROUP_ID ?? "",
      },
    });
  });
}

app.route(API_BASENAME, api);

export default await createHonoServer({
  app,
  defaultLogger: false,
});
