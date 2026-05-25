import NextAuth from "next-auth";
import MicrosoftEntraId from "next-auth/providers/microsoft-entra-id";

const tenantId =
  process.env.AUTH_MICROSOFT_ENTRA_ID_TENANT_ID ??
  process.env.MS_PARTNER_TENANT_ID ??
  "common";
const clientId =
  process.env.AUTH_MICROSOFT_ENTRA_ID_ID ?? process.env.MS_CLIENT_ID ?? "";
const clientSecret =
  process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET ??
  process.env.MS_CLIENT_SECRET ??
  "";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    MicrosoftEntraId({
      clientId,
      clientSecret,
      issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
  callbacks: {
    jwt({ token, account, profile }) {
      if (account && profile) {
        token.name =
          profile.name ??
          (profile as { preferred_username?: string }).preferred_username;
        token.email =
          profile.email ??
          (profile as { preferred_username?: string }).preferred_username;
        token.picture = profile.picture;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.name = token.name ?? session.user.name;
        session.user.email = token.email ?? session.user.email;
        session.user.image = token.picture ?? session.user.image;
      }
      return session;
    },
  },
  trustHost: true,
});
