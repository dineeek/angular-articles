# 08. The server has the final say

Companion code for the article "When server validation rejects a change, return to the last accepted state" (publishes 22 Dec 2026).

A laptop page sends every change to the server for a check. The store keeps two lists: the parts the user selected and the parts the server last accepted.
After a failed check, the store returns to the accepted parts. Save depends only on whether the two lists match.

Angular 22.2, @ngrx/signals 22.0, @ngrx/operators 22.0, RxJS 7.8, TypeScript 6.0, Vitest. The API is invented.

## What is here

| Path | What it shows |
|-|-|
| `src/lib/laptop-build/error-flag-build.store.ts` | The store with an error flag. After a rejection, Save stays disabled although the server accepted the parts on the screen |
| `src/lib/laptop-build/laptop-build.store.ts` | The store with two lists and no error flag. It counts failed checks and returns to the accepted parts |
| `src/lib/build-page/build-page.ts` | The page: checkboxes, Save, and a message for each failed check |
| `src/lib/build-page/checking-dialog.ts` | A modal `<dialog>` that locks the page while a check runs |
| `src/lib/build-page/build-price.ts` | A price `httpResource`. Its spec counts the requests when it reads the selected parts and when it reads the accepted parts |
| `experiments/run.mjs` | Breaks the store, the page or the dialog in eight ways, one at a time, and checks which specs fail |
| `RESULTS.md` | What each check found, and the known limits |

## Run it

From the repository root:

```bash
corepack pnpm install
corepack pnpm exec ng build server-validation
corepack pnpm exec ng test server-validation --watch=false
corepack pnpm exec ng lint server-validation
node 08-server-has-final-say/experiments/run.mjs
```
