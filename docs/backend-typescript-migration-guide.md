# Noteland backend JavaScript-to-TypeScript migration

## Scope and current branch

The frontend TypeScript migration is complete. Migrate the Express 5 backend in `backend/` to TypeScript and preserve its existing behavior and API contracts.

**Work on the currently checked-out branch. Do not create or switch branches.** Make every migration change inside `backend/`, including source, tests, dependencies, lockfiles, and tooling. Leave `frontend/` and repository-root files untouched. Preserve existing user edits.

From the repository root, record the current branch, commit, and working-tree status so you can verify the scope of your changes at the end. Then run the backend commands from `backend/`.

```bash
git branch --show-current
git rev-parse HEAD
git status --short --untracked-files=all
cd backend
```

## 1. Establish the JavaScript baseline

- Inventory all tracked `.js` and `.jsx` files under `backend/`. The reviewed ZIP contained 26 `.js` files, including 23 source files, one integration test, and two tooling configs. Use the local checkout as the source of truth.
- Before editing, run `npm ci`, `npm run lint`, `node --test test/profile.test.js`, and `npm run db:check`. Record the Node version and any pre-existing failures. The reviewed lockfile lists ESLint 10.9.1 with Node support `^20.19.0 || ^22.13.0 || >=24`. Verify compatibility against the current lockfile.
- Use isolated local or test databases for verification. The existing profile integration test uses an in-memory LibSQL database and applies the checked-in SQL migrations.

## 2. Convert every backend JavaScript file

- Rename every tracked backend `.js` file to `.ts` and every `.jsx` file, if present, to `.tsx`. Include the server entry point, routes, controllers, middleware, services, repositories, database client and schema, utilities, `test/profile.test.js`, `drizzle.config.js`, and `eslint.config.js`.
- Preserve native ESM. For a compiled workflow, use TypeScript's `NodeNext` module and resolution settings. Keep `.js` import specifiers where Node resolves them to emitted JavaScript. Verify module resolution through development, tests, and production startup.
- Configure strict TypeScript with `strict: true` and `allowJs: false`. Type-check the backend source, tests, and tooling configs. Set up `dev`, `start`, `build`, `typecheck`, `lint`, and `test` so each uses the correct entry point. Keep generated output out of source directories and Git.
- Update ESLint to load its TypeScript flat config and check the full backend inventory. Enable `@typescript-eslint/no-explicit-any` and the type-aware `no-unsafe-*` rules. Limit package and lockfile changes to what the migration requires.
- Point Drizzle Kit at `drizzle.config.ts` and the migrated TypeScript schema. Preserve the Turso dialect, `./drizzle` output, SQL migrations, snapshots, and journal. Confirm the profile test still locates the existing SQL migrations from its configured test entry point.

## 3. Annotate existing types and preserve runtime behavior

**No explicit, implicit, or propagated `any` in backend code.** Annotate function parameters and returns, request and response shapes, middleware, services, repositories, and utilities. Use concrete library types and derive database row and insert types from the Drizzle schema. Let straightforward local expressions infer their types.

Treat external JSON, request bodies, cookies, query values, decoded JWT values, and caught errors as `unknown` where appropriate. Narrow them using existing checks and verified contracts. Preserve accepted inputs, coercion, optional fields, `null`, `undefined`, and error behavior. Avoid unchecked casts, double assertions, permissive declaration shims, and compiler suppressions. If resolving a type would require a behavior change, report the exact call site and the contract that needs confirmation.

| Area                       | Contract to preserve                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Express and error handling | Type route parameters, handlers, and middleware. Model `req.user` as optional before authentication and use the verified user projection in protected handlers. Preserve middleware order, `headersSent` delegation, status and message fallbacks, and development-only stack output. Type `asyncHandler` and `dbOperation` so they preserve request and result types. Keep existing database error mapping and rethrows. |
| Authentication and profile | Preserve token lookup order, JWT claims and expiration, cookie settings, Argon2 behavior, and environment loading and failure timing. Keep the distinction between stored and serialized `isLoggedIn` values. Login returns its user in `ApiResponse.data`. Session returns `{ id }` or `null` in `data` with `Cache-Control: no-store`. Preserve profile trimming, duplicate-email handling, and account scoping.        |
| Drizzle and response types | Preserve repository projections and missing-row results. Keep nullable numeric foreign keys, nullable task `completed`, non-null boolean `pinned`, and existing timestamp types. Type `ApiResponse<T>` with the actual payload, including `null`. Preserve response keys, HTTP status codes, and messages.                                                                                                                |
| Notes and tasks            | Keep route IDs as strings at the HTTP boundary and preserve each route's existing parsing or numeric conversion. Preserve ownership checks, returned fields and task relations, full-text search behavior, pinned-first ordering with ascending ID as the tie-breaker, and boolean validation for pinning and task updates. Preserve behavior for existing database rows.                                                 |

The reviewed backend returned the login user under `data`, while the frontend snapshot read a top-level `user` field. If that mismatch still exists in the current checkout, report it separately and preserve the existing backend payload. Keep unrelated fixes and refactors outside this migration.

## 4. Verify and report

1. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`, and `npm test`. Start the emitted backend and check `GET /api/health`. Run the converted profile integration test against its isolated in-memory LibSQL database.
2. Compare behavior with the JavaScript baseline using the same fixtures. Cover registration, login, session, logout, profile reads and edits, note CRUD, search, pinning and unpinning, and task creation and updates. Check existing validation, authorization, missing-record behavior, and response payloads.
3. Run `npm run db:check` and confirm schema generation produces no migration changes. Audit tracked backend files for remaining `.js` or `.jsx` source files, stale entry points, unsafe types, and runtime changes. Valid `.js` import specifiers targeting emitted files may remain in TypeScript source.
4. Compare the final Git status and diff with the initial state, including untracked files. Confirm the active branch is the same and every migration change is under `backend/`. Report the branch, starting commit, file conversion count, verification results, and any baseline failures or unverified behavior.
