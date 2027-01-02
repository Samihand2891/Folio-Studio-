# Folio sign-in

Folio's invite-only sign-in mode offers an existing email/password account and Google. Password verification, session cookies and the Google authorization code exchange use [Better Auth](https://better-auth.com/docs/basic-usage). Cloudflare Access remains the separate admission mode used by the existing private staging runbook.

## Try the disposable workspace

From `app/`, run `npm run login:demo`. Open the HTTPS address printed in the terminal. The local certificate is temporary. Use the disposable account shown by the command. The workspace is isolated from your saved work and is removed when the process ends. The demo password is generated for that run alone. Google remains unavailable in this demo.

Run `npm run test:login` to build the normal app and exercise both methods in Chromium against isolated HTTPS Workers. The Google test supplies synthetic responses for the real authorization, token and key endpoints and verifies the Folio callback. It makes no requests to Google. The real Google check uses a separately configured client.

## Set up an authorized Google test

1. Choose an isolated studio origin and database with a valid HTTPS certificate. Apply the additive `0013_folio_auth.sql` migration there. Existing Access memberships and saved work are unchanged. Switching an existing workspace between identity modes requires a separate account migration.
2. Configure `FOLIO_AUTH=on`, exact HTTPS `STUDIO_ORIGIN`, and a unique private `FOLIO_AUTH_SECRET` of at least 32 characters. Keep Access issuer/audience and synthetic fixture admission disabled in this mode. Use the runtime secret store.
3. Create an OAuth **Web application** client for the authorized origin. Register the exact redirect URL `<STUDIO_ORIGIN>/api/auth/callback/google` and set `GOOGLE_CLIENT_ID` and private `GOOGLE_CLIENT_SECRET`. If the Google app is in testing, add the intended Google test identity. [Google OAuth setup](https://developers.google.com/identity/protocols/oauth2/web-server) · [Better Auth provider configuration](https://better-auth.com/docs/authentication/google)
4. Add an active invitation in `memberships` with the verified full email, a unique workspace ID, issuer `folio` and a null subject. Open the studio URL and choose **Continue with Google**. Enter credentials only on Google's page. Folio verifies the result and binds the invitation to the authenticated account. Confirm the expected workspace opens, then sign out.
5. Keep email/password accounts operator-provisioned. Provision the confirmed address in the auth user table and the credential account with a hash produced by the installed Better Auth password implementation. The user ID becomes the credential account ID. Verify the email outside the app before setting the verified flag. Add the matching Folio invitation. The browser exposes no registration or password reset. Automatic linking between an existing password account and a Google identity is disabled.

Folio requests sign-in scopes only and does not store provider access, refresh or ID tokens. The application session requires an active invitation and expires after eight hours. Workspace closure still requires fresh authentication evidence and is unavailable through this mode until that evidence is implemented. The existing Access closure path is available under its original requirements.
