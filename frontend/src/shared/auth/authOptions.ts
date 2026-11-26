import type { NextAuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { env } from "@/config/env";

export const authOptions: NextAuthOptions = {
  providers: [
    // GitHub OAuth Provider (Primary for developers)
    GithubProvider({
      clientId: env.GITHUB_CLIENT_ID || "placeholder-github-client-id",
      clientSecret: env.GITHUB_CLIENT_SECRET || "placeholder-github-secret",
    }),

    // Google OAuth Provider (Fast verified workspace login)
    GoogleProvider({
      clientId: env.GOOGLE_CLIENT_ID || "placeholder-google-client-id",
      clientSecret: env.GOOGLE_CLIENT_SECRET || "placeholder-google-secret",
    }),
  ],
  pages: {
    signIn: "/#login",
    error: "/#login-error",
  },
  session: {
    strategy: "jwt",
    maxAge: 2 * 24 * 60 * 60, // 48 hours
    updateAge: 12 * 60 * 60, // Freshness check every 12 hours
  },
  jwt: {
    maxAge: 2 * 24 * 60 * 60, // 48 hours
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id || token.sub;
        token.provider = account?.provider || "oauth";
        token.role = (user as any).role || "user";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) || (token.sub as string);
        session.user.provider = (token.provider as string) || "oauth";
        (session.user as any).role = (token.role as string) || "user";
      }
      return session;
    },
  },
  secret: env.NEXTAUTH_SECRET,
};
