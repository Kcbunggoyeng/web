import { AsyncLocalStorage } from 'node:async_hooks';
import nodeConsole from 'node:console';
import { skipCSRFCheck } from '@auth/core';
import Credentials from '@auth/core/providers/credentials';
import { authHandler, initAuthConfig } from '@hono/auth-js';
import { Pool, neonConfig } from '@neondatabase/serverless';
import { hash, compare } from 'bcryptjs';
import { Hono } from 'hono';
import { contextStorage } from 'hono/context-storage';
import { cors } from 'hono/cors';
import { proxy } from 'hono/proxy';
import { bodyLimit } from 'hono/body-limit';
import { requestId } from 'hono/request-id';
import { createHonoServer } from 'react-router-hono-server/node';
import { serializeError } from 'serialize-error';
import ws from 'ws';
import NeonAdapter from './adapter';
import { getHTMLForErrorPage } from './get-html-for-error-page';
import { API_BASENAME, api } from './route-builder';

neonConfig.webSocketConstructor = ws;

const als = new AsyncLocalStorage<{ requestId: string }>();

// Setup Console Logging
for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
  const original = nodeConsole[method].bind(console);
  console[method] = (...args: unknown[]) => {
    const requestId = als.getStore()?.requestId;
    if (requestId) {
      original(`[traceId:${requestId}]`, ...args);
    } else {
      original(...args);
    }
  };
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = NeonAdapter(pool);

const app = new Hono();

// =============================================================================
// 1. AUTH SECTION (Diletakkan di paling atas agar tidak terblokir middleware lain)
// =============================================================================

// Middleware Konfigurasi Auth
app.use(
  '/api/auth/*',
  async (c, next) => {
    console.log(`DEBUG: Auth Config Middleware hit for path: ${c.req.path}`);
    const config = initAuthConfig((c) => ({
      basePath: '/api/auth',
      secret: process.env.NEXTAUTH_SECRET || 'fallback-secret-123',
      pages: {
        signIn: '/account/signin',
        signOut: '/account/logout',
      },
      skipCSRFCheck,
      session: { strategy: 'jwt' },
      callbacks: {
        session({ session, token }) {
          if (token.sub) session.user.id = token.sub;
          return session;
        },
      },
      cookies: {
        csrfToken: { options: { secure: true, sameSite: 'none' } },
        sessionToken: { options: { secure: true, sameSite: 'none' } },
        callbackUrl: { options: { secure: true, sameSite: 'none' } },
      },
      providers: [
        Credentials({
          id: 'credentials',
          name: 'Credentials',
          credentials: {
            email: { label: 'Email', type: 'email' },
            password: { label: 'Password', type: 'password' },
          },
          authorize: async (credentials) => {
            console.log("DEBUG: Authorize function called");
            const email = credentials?.email;
            const password = credentials?.password;
            const name = credentials?.name;
            const isSignup = credentials?.isSignup === "true";

            if (!email || !password) return null;

            const existingUser = await adapter.getUserByEmail(email);

            if (isSignup) {
              console.log("DEBUG: Processing Signup Flow");
              if (existingUser) throw new Error("EMAIL_EXISTS");
              const newUser = await adapter.createUser({
                email,
                name: name || email.split("@")[0],
                emailVerified: null,
              });
              await adapter.linkAccount({
                userId: newUser.id,
                provider: "credentials",
                providerAccountId: newUser.id,
                type: "credentials",
                extraData: { password: await hash(password, 10) },
              });
              return newUser;
            }

            if (!existingUser) {
              const newUser = await adapter.createUser({
                emailVerified: null,
                email,
                name: email.split('@')[0],
              });
              await adapter.linkAccount({
                extraData: { password: await hash(password, 10) },
                type: 'credentials',
                userId: newUser.id,
                providerAccountId: newUser.id,
                provider: 'credentials',
              });
              return newUser;
            } else {
              const matchingAccount = existingUser.accounts.find(a => a.provider === 'credentials');
              const accountPassword = matchingAccount?.password;
              if (!accountPassword) return null;
              const isValid = await compare(password, accountPassword);
              return isValid ? existingUser : null;
            }
          },
        }),
      ],
    }));
    return config(c, next);
  }
);

// Handler Auth
app.all('/api/auth/*', async (c, next) => {
  console.log(`DEBUG: Auth Handler hit for path: ${c.req.path}`);
  return authHandler()(c, next);
});

// =============================================================================
// 2. GLOBAL MIDDLEWARES (Diletakkan SETELAH Auth)
// =============================================================================

app.use('*', requestId());
app.use('*', (c, next) => {
  const requestId = c.get('requestId');
  return als.run({ requestId }, () => next());
});
app.use(contextStorage());

app.onError((err, c) => {
  if (c.req.method !== 'GET') {
    return c.json({ error: 'An error occurred', details: serializeError(err) }, 500);
  }
  return c.html(getHTMLForErrorPage(err), 200);
});

if (process.env.CORS_ORIGINS) {
  app.use('/*', cors({
    origin: process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()),
  }));
}

for (const method of ['post', 'put', 'patch'] as const) {
  app[method]('*', bodyLimit({
    maxSize: 4.5 * 1024 * 1024,
    onError: (c) => c.json({ error: 'Body size limit exceeded' }, 413),
  }));
}

// =============================================================================
// 3. OTHER ROUTES
// =============================================================================

app.all('/integrations/:path{.+}', async (c) => {
  const queryParams = c.req.query();
  const url = `${process.env.NEXT_PUBLIC_CREATE_BASE_URL ?? 'https://www.create.xyz'}/integrations/${c.req.param('path')}${Object.keys(queryParams).length > 0 ? ` ?${new URLSearchParams(queryParams).toString()}` : ''}`;

  return proxy(url, {
    method: c.req.method,
    body: c.req.raw.body ?? null,
    duplex: 'half',
    redirect: 'manual',
    headers: {
      ...c.req.header(),
      'X-Forwarded-For': process.env.NEXT_PUBLIC_CREATE_HOST,
      'x-createxyz-host': process.env.NEXT_PUBLIC_CREATE_HOST,
      Host: process.env.NEXT_PUBLIC_CREATE_HOST,
      'x-createxyz-project-group-id': process.env.NEXT_PUBLIC_PROJECT_GROUP_ID,
    },
  });
});

app.route(API_BASENAME, api);

export default await createHonoServer({
  app,
  defaultLogger: false,
});