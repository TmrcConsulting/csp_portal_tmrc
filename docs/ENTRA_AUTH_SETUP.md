# Microsoft Entra ID — User Sign-In Setup

This app uses **Auth.js (NextAuth v5)** with your existing **`portal_web_app`** app registration for user login. Partner Center API access continues to use the same app’s application permissions (client credentials).

## Why Web (not SPA)?

ChatGPT’s SPA flow is for pure browser OAuth (e.g. MSAL in React). This Next.js app runs OAuth on the **server** via Auth.js, so you must register a **Web** platform redirect URI — not SPA.

| Platform | Use case |
| -------- | -------- |
| **Web** | Next.js / Auth.js server-side OAuth (this app) |
| SPA | Client-only MSAL in React |

You can add **both** Web and SPA to the same app registration if needed later.

---

## Step 1 — Open the app registration

1. Go to [Microsoft Entra admin center](https://entra.microsoft.com/)
2. **Applications** → **App registrations**
3. Open **`portal_web_app`** (same app used for Partner Center)

---

## Step 2 — Authentication → Add platform → **Web**

1. Open **Authentication**
2. **Add a platform** → **Web**
3. Add redirect URI(s):

   **Local development**
   ```
   http://localhost:3000/api/auth/callback/microsoft-entra-id
   ```

   **Production** (replace with your domain)
   ```
   https://yourdomain.com/api/auth/callback/microsoft-entra-id
   ```

4. Under **Implicit grant and hybrid flows**, enable:
   - **ID tokens**
   - **Access tokens** (optional for login; safe to enable)

5. **Save**

> Do **not** use `http://localhost:3000` alone — Auth.js callback path is required.

---

## Step 3 — API permissions (delegated — for user login)

Under **API permissions** → **Add a permission** → **Microsoft Graph** → **Delegated permissions**:

| Permission   | Purpose              |
| ------------ | -------------------- |
| `openid`     | OpenID Connect       |
| `profile`    | Display name         |
| `email`      | Email address        |
| `User.Read`  | Profile + photo      |

Click **Grant admin consent** for your tenant if prompted.

> Partner Center **application** permissions (e.g. `user_impersonation`) stay as they are for server-to-server API calls. User login uses **delegated** Graph permissions above.

---

## Step 4 — Client secret

If you already have a valid client secret for Partner Center, reuse it. Otherwise:

1. **Certificates & secrets** → **New client secret**
2. Copy the **Value** immediately (shown once)
3. Put it in `.env.local` as `MS_CLIENT_SECRET` (or `AUTH_MICROSOFT_ENTRA_ID_SECRET`)

---

## Step 5 — Supported account types

For org-only access (recommended):

- **Accounts in this organizational directory only (Single tenant)**

This matches the app’s tenant-scoped issuer in `src/auth.ts`.

---

## Step 6 — Environment variables

Add to `.env.local`:

```env
AUTH_SECRET=paste-output-of-openssl-rand-base64-32
AUTH_URL=http://localhost:3000

# Reuses existing Partner Center app credentials:
MS_PARTNER_TENANT_ID=your-tenant-id
MS_CLIENT_ID=your-client-id
MS_CLIENT_SECRET=your-client-secret
```

Generate `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

Optional explicit auth overrides (otherwise `MS_*` values are used):

```env
AUTH_MICROSOFT_ENTRA_ID_TENANT_ID=
AUTH_MICROSOFT_ENTRA_ID_ID=
AUTH_MICROSOFT_ENTRA_ID_SECRET=
```

---

## Step 7 — Verify the flow

1. Restart dev server after changing `.env.local`
2. Open `http://localhost:3000` → redirects to `/login`
3. Click **Sign in with Microsoft**
4. Complete Microsoft login → land on **Dashboard**
5. User avatar (top-right) → **Sign out** → back to `/login`

---

## Troubleshooting

| Symptom | Fix |
| ------- | --- |
| `AADSTS50011` redirect URI mismatch | Add exact callback URL under **Web** platform |
| `Configuration` error on login page | Set `AUTH_SECRET` and restart server |
| Access denied after login | Check **Supported account types** and tenant ID |
| Login works but APIs fail | Partner Center permissions are separate — check app permissions + admin consent |

---

## App routes

| Route | Purpose |
| ----- | ------- |
| `/login` | Sign-in page |
| `/api/auth/*` | Auth.js handlers |
| `/` and all portal pages | Protected by middleware |
| `/api/customers`, `/api/dashboard/*`, etc. | Protected API routes |

Session: JWT, 8-hour max age. Stored in an encrypted httpOnly cookie.
