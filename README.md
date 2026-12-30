# Mookbooks server setup

## 1. Add these files
Copy this folder over your project in GitHub and replace matching files (`js/app.js`, `css/style.css`). New: `api/`, `admin.html`, `package.json`, `vercel.json`.

## 2. Database (Upstash Redis)
Vercel project > Storage (or Marketplace) > Upstash Redis > create a new, empty database > connect it to the project. This adds the URL and token variables.
A new database has no users. If you reuse one, run `FLUSHDB` in the Upstash console first (this erases everything).

## 3. Storage (Cloudflare R2)
1. Create a bucket.
2. Bucket > Settings: enable public access (custom domain preferred; the r2.dev address is for testing). Copy that address.
3. Add this CORS policy (use your real site address):

        [{"AllowedOrigins":["https://mookbooks.vercel.app"],"AllowedMethods":["GET","PUT"],"AllowedHeaders":["content-type"]}]

4. Create an R2 API token with Object Read & Write for this bucket.

## 4. Email (Resend)
You cannot send from `no-reply@mookbooks.vercel.app`: you can't add the required DNS records to vercel.app.
Buy a domain (e.g. mookbooks.org), verify it in Resend, and create an API key.
Before that, `onboarding@resend.dev` only delivers to your own Resend account email.

## 5. Environment variables (Vercel > Settings > Environment Variables)
    R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
    R2_PUBLIC_URL   (no trailing slash)
    RESEND_API_KEY
    MAIL_FROM       Mookbooks <no-reply@yourdomain>
    ADMIN_EMAIL, ADMIN_PASSWORD   (long and unique)

## 6. Deploy and test
1. Redeploy.
2. Open /sign-in and sign in with the admin details. The account is created and /admin opens. Add volunteers there.
3. Sign up as a writer, check the code arrives, and publish a book with a cover.
4. Sign up as a reader and confirm the book appears.

## Notes
- Covers, uploaded files and written text go to R2; accounts and book details go to Redis.
- R2 files are public to anyone who has their long random link.
- The built-in sample books still use `js/books.js` and `assets/img`.
- Google, Apple and Facebook buttons show icons but sign-in isn't connected yet.

## 7. Social sign-in
Add `SITE_URL` (e.g. https://mookbooks.vercel.app, no trailing slash), then register an app with each provider you want, using these redirect addresses:

| Provider | Redirect address | Variables |
|---|---|---|
| Google (Cloud Console, OAuth client) | SITE_URL/api/auth/google | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET |
| Facebook (Meta for Developers, Facebook Login) | SITE_URL/api/auth/facebook | FACEBOOK_CLIENT_ID, FACEBOOK_CLIENT_SECRET |
| Apple (Developer account, Services ID and key) | SITE_URL/api/auth/apple | APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY |

Redeploy. Users sign in with email once, connect an account under Profile, and can then use that button on the sign-in page.
Check each provider's branding rules for its button, and its current setup steps.
