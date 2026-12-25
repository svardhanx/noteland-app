# Noteland authentication rollout

Each browser profile has its own session. The server sets its deadline to seven days after sign-in. Access JWTs last up to 15 minutes and cannot outlive that deadline. The browser keeps access JWTs in memory and sends them only to protected Noteland API routes. The refresh cookie is HttpOnly and scoped to `/api/auth`. Tabs within one profile share the cookie and sign-out state.

## Configuration

- Set `AUTH_SESSION_SECRET` to a high-entropy secret shared by every backend instance. The app can use its existing `TOKEN_SECRET` in development. Keep the production session secret stable across releases.
- Set `AUTH_ORIGIN` to the public HTTPS origin, without a trailing slash, if the proxy changes the `Host` header. Requests use the same-origin `/api` route in Vite and Vercel.
- Keep `TOKEN_SECRET` and `TOKEN_EXPIRY` available for legacy clients during the transition. Check the actual legacy token lifetime when choosing the cutoff.
- Set `AUTH_LEGACY_UNTIL` to an ISO UTC timestamp when ready to start upgrading existing cookie sessions. Before that setting is present, existing legacy sessions can continue using the legacy contract. After the cutoff, clients with legacy cookies need a fresh sign-in.

## Release order

1. Run `npm run db:migrate` from `backend` against the intended database. Confirm the additive session migration is present before serving the versioned auth endpoints.
2. Deploy the backend and frontend together. The original auth endpoints now use `/api/auth/v1`, including registration and profile calls. Older frontend bundles need a reload to use the new paths. Keep the legacy secret available during the transition.
3. Verify fresh sign-in, reload on a note URL, sign-out from one of two browser profiles, and refresh after an access JWT expires. Confirm that production responses use `Secure`, `HttpOnly`, `SameSite=Lax`, and the expected cookie path.
4. Set the shared legacy cutoff when ready to start automatic upgrades. Eligible legacy sign-ins keep their original sign-in time. A browser clears its legacy cookie after conversion, so any older app tabs in that same profile should reload. Legacy sessions in other profiles work through the announced compatibility window.
5. Keep the new tables and a backend release that understands both auth formats available for rollback. Evaluate legacy endpoint removal after the cutoff and after clients have moved to the new frontend.
