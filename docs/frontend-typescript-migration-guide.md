# Noteland frontend JavaScript-to-TypeScript migration

## Scope

Migrate the Vite and React frontend in the local repository to TypeScript now. The backend migration will be a separate task later. Preserve the current API contract and frontend behavior. Keep all implementation work on the local branch `DEV/js-ts-frontend-migration`.

## 1. Create and switch to the local migration branch

Use the currently checked-out branch as the base. Before editing, record its name, commit SHA, and working-tree status from the repository root.

```bash
git branch --show-current
git rev-parse HEAD
git status --short --branch
```

Create and switch to the migration branch from the current commit.

```bash
git switch -c DEV/js-ts-frontend-migration
git branch --show-current
```

If existing user edits could overlap with the migration, create a separate local worktree on `DEV/js-ts-frontend-migration` from the recorded commit and work there. If the branch already exists, inspect its base and changes before resuming. Preserve existing user edits. Keep the migration local for review.

Before changing source or dependencies, inventory the tracked frontend files and run `npm ci`, `npm run lint`, `npm run build`, and any existing tests. Record pre-existing failures. The reviewed lockfile lists React Router 8.5.4 with Node `>=22.22.0`. Verify the requirement against the local checkout.

## 2. Convert every frontend JavaScript file

- Rename every tracked frontend `.js` file to `.ts` and every `.jsx` file to `.tsx`. The reviewed snapshot contained 8 `.js` and 26 `.jsx` files. Use the local checkout as the source of truth. Include unused modules such as `WarningToast.js` and convert `use-mobile.jsx` and `use-mutation.jsx` to `.tsx` under the requested extension mapping.
- Rename `vite.config.js` to `vite.config.ts`. Preserve the React SWC and Tailwind plugins and the `/api` proxy to `http://localhost:3000`.
- Update the `index.html` entry point to `/src/main.tsx`. Update explicit `.js` and `.jsx` imports, especially in `main`, `NewNote`, and `TaskCreator`, and fix tooling and documentation references to renamed files.
- Add compatible TypeScript tooling. Use `strict: true`, `noEmit: true`, `allowJs: false`, `jsx: "react-jsx"`, and Vite-compatible bundler module resolution. Include all frontend files and `vite.config.ts` in type checking. Scope browser and Node types appropriately.
- Add `npm run typecheck` and have the production build run it before Vite bundles. Update the existing ESLint setup to cover `.ts` and `.tsx`, preserve applicable React and Hooks rules, and enable `@typescript-eslint/no-explicit-any` and the type-aware `no-unsafe-*` rules. Limit dependency and lockfile updates to what the migration needs.

## 3. Annotate the existing types and preserve behavior

**No explicit, implicit, or propagated `any` in project code.** Annotate component props, function parameters and return types, callbacks, form values, store state and actions, and state initialized with `null`, `undefined`, or `[]`. Use concrete library types for React events, MUI callbacks, React Hook Form, and fetch options. Let obvious local expressions infer their types.

Use existing validators, JSDoc, PropTypes, call sites, and verified API contracts as evidence. Preserve optional fields, literal values, and the distinction between `null` and `undefined`. Treat external JSON and caught errors as `unknown` at the boundary and narrow them before use. Preserve what existing validators accept and reject. Avoid unchecked casts, unconstrained response generics, permissive module declarations, and compiler suppressions. If a type cannot be established without changing behavior, report the exact call site and the contract that needs confirmation.

| Area                       | Contract to preserve                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Notes and tasks            | List and search records use numeric `id`, string `title` and `content`, and boolean `pinned`. Note details also require `tasks`. Tasks have numeric `id` and `noteId`, string `taskName`, and `completed: boolean \| null`. Preserve `null` as pending and keep the check that each task belongs to its note. The router supplies `:id` as a string on the note route, and the detail request URL-encodes it. |
| Authentication and profile | Session initialization reads `data`, accepts `null`, and stores `{ id }` after validating a safe integer. Login reads the top-level `user` and forwards it to the store, including `undefined` when absent. Verify the login user shape before declaring it. Profile reads `data` containing numeric `id` and string `name` and `email`. Preserve cookie credentials and auth update order.                   |
| Mutations and pinning      | Type the request body, supported HTTP methods, request options with optional numeric `timeout`, and hook state. Preserve the five-second timeout fallback, options spread precedence, conditional body serialization, and error rethrow. Distinguish message-only responses from profile and pin responses. Pinning checks `success`, the returned `id`, and the returned `pinned` value before refreshing.   |
| Forms                      | Type `useForm` values for login (`email`, `password`), sign-up (`name`, `email`, `password`), profile (`name`, `email`), note creation and editing (`title`, `content`), and task creation (`taskName`). Preserve defaults and validation.                                                                                                                                                                    |
| UI and stores              | Preserve notes-store values `""`, `"ADD"`, `"EDIT"`, and `"VIEW"` and nullable confirmation data. Type menu anchors as nullable button elements and note tabs as `"content" \| "tasks"`. Preserve button variants, defaults, optional props, and callback signatures.                                                                                                                                         |

Preserve rendered JSX, routing, API URLs and payloads, effects and their dependencies, state transitions, timings, messages, and styling. Use PropTypes as evidence and preserve observable runtime behavior. If Toastify’s declarations reject an existing call or prop in `NewNote` or `WarningToastComponent`, verify how the installed library handles it before changing anything. Keep unrelated refactors, bug fixes, and dependency upgrades outside this migration.

## 4. Verify and report

1. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`, and any existing tests. Resolve migration regressions and report pre-existing failures.
2. Audit the full frontend inventory for remaining `.js` and `.jsx` files and stale extension references. Confirm TypeScript and ESLint cover modules Vite never bundles. Review the diff for logic changes, unsafe types, and suppressions.
3. Compare behavior against the same backend or equivalent fixtures. Cover signed-in and signed-out routes, session restoration, sign-up, login, logout, profile editing, note creation and search, note editing, pinning and unpinning, deletion, task creation and completion, and error and timeout behavior. Report any checks the available environment could not verify.
4. Report the local branch name, base commit SHA, converted file count, verification results, and any unresolved API contract or tooling issue. Leave the work on `DEV/js-ts-frontend-migration` for local review.
