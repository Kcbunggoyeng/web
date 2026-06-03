import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",

      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials: any) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const user = await (prisma as any).auth_users.findUnique({
            where: {
              email: String(credentials.email),
            },
          });

          if (!user) {
            console.log("USER TIDAK DITEMUKAN");
            return null;
          }

          const account = await (prisma as any).auth_accounts.findFirst({
            where: {
              userId: user.id,
              provider: "credentials",
            },
          });

          if (!account || !account.password) {
            console.log("ACCOUNT / PASSWORD TIDAK DITEMUKAN");
            return null;
          }

          const isPasswordValid = await bcrypt.compare(
            String(credentials.password),
            String(account.password)
          );

          console.log("EMAIL:", credentials.email);
          console.log("PASSWORD VALID:", isPasswordValid);

          if (!isPasswordValid) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image ?? null,
            role: "user",
          };
        } catch (error) {
          console.error("AUTH ERROR:", error);
          return null;
        }
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.name = user.name;
        token.email = user.email;
        token.image = user.image;
      }

      return token;
    },

    async session({ session, token }: any) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.name = token.name;
        session.user.email = token.email;
        session.user.image = token.image;
      }

      return session;
    },

    async redirect({ url, baseUrl }: any) {
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }

      if (new URL(url).origin === baseUrl) {
        return url;
      }

      return `${baseUrl}/home`;
    },
  },

  pages: {
    signIn: "/account/signin",
    error: "/account/signin",
  },

  secret: process.env.NEXTAUTH_SECRET,
});