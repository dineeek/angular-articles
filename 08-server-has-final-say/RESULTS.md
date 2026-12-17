# Results

Checked on 2026-12-17. All commands run from the repository root, `ng` and `prettier` through `corepack pnpm exec`.

## Versions

Read from `node_modules`.

| Package | Version |
|-|-|
| @angular/core, @angular/material | 22.2.1 |
| @angular/build | 22.2.2 |
| @ngrx/signals, @ngrx/operators | 22.0.1 |
| rxjs | 7.8.2 |
| typescript | 6.0.3 |
| vitest | 5.0.3 |
| jsdom | 30.1.2 |
| ng-packagr | 22.2.4 |
| Node | 24.15.0 |

## Gates

| Command | Result | Status |
|-|-|-|
| `ng build server-validation` | Built server-validation, exit 0 | pass |
| `ng test server-validation --watch=false` | 4 files, 27 tests passed, exit 0 | pass |
| `ng lint server-validation` | All files pass linting, exit 0 | pass |
| `node 08-server-has-final-say/experiments/run.mjs` | 8 of 8 cases match their expected result, exit 0 | pass |

## 1. The store with an error flag

File: `src/lib/laptop-build/error-flag-build.store.ts`. `canSave` is `isAccepted() && !hasCheckError()`.

| Spec | Result |
|-|-|
| The first part is rejected. `selectedParts()` is `[]`, `isAccepted()` is `true`, `canSave()` is `false` | pass |
| A second check succeeds. `canSave()` is `true` again | pass |

The only line that sets `hasCheckError` back to `false` is in the `next` handler of a check.

## 2. The store with two lists

File: `src/lib/laptop-build/laptop-build.store.ts`. Every check in the specs is a `Subject` that the test answers by hand.

| Spec | Result |
|-|-|
| `isAccepted()` is `false` before `loadBuild()` | pass |
| `loadBuild()` makes the parts accepted and sends no check | pass |
| While a check runs, `isAccepted()` is `false` and `isChecking()` is `true` | pass |
| After a rejection, the store returns to the last accepted parts and `isAccepted()` is `true` | pass |
| The same for a first part, which returns to `[]`, and for a removed part, which comes back | pass |
| Status 500 and status 0 take the same path, with the text "The change was not accepted." | pass |
| Status 422 with an empty body takes the same path, with the general text | pass |
| After a rejection, the next change is still checked | pass |
| The same parts in another order count as accepted | pass |

## 3. Two rejections with the same text

A `computed` that reads `failureMessage()` ran 2 times: the first read and the first rejection.
A `computed` that reads `failedChecks()` ran 3 times.

`patchState` sets a field only when `currentState[key] !== newState[key]` (`@ngrx/signals/fesm2022/ngrx-signals.mjs:216`).

The page spec "shows a message for each rejection with the same text" rejects one part twice and expects two messages.

## 4. A second change during a check

| Spec | Result |
|-|-|
| The second change sends both parts in one new check. `isChecking()` stays `true` until that check answers | pass |
| The second check is rejected. The store returns to the accepted parts, so both changes are lost | pass |

`switchMap` unsubscribes from the previous inner observable before it calls the project function (`rxjs/src/internal/operators/switchMap.ts:104-108`).
It calls the project function as soon as a value arrives, so `store.selectedParts()` is read at the click.

## 5. Broken on purpose

`experiments/run.mjs` copies `src/lib` to `experiments/out`, makes one change in the copy and runs all specs of the copy. It compares the names of the failed tests with the expected list.
A copy of the runner with one wrong expected list reported `MISMATCH` and exited with 1.

| Case | Change | Result | Failed tests |
|-|-|-|-|
| `no-restore` | The error handler does not restore `selectedParts` | 10 failed, 17 passed | 8 store specs, 1 price spec, 1 page spec |
| `finalize` | `isChecking` is set to `false` in `finalize` and not in `next` and `error` | 1 failed, 26 passed | stays in the checking state until the second check answers |
| `exhaust-map` | `exhaustMap` in place of `switchMap` | 2 failed, 25 passed | both specs for a second change during a check |
| `server-message-for-every-status` | The server text is shown for every status | 2 failed, 25 passed | status 500, status 0 |
| `no-count` | `failedChecks` is set to 1 and not increased | 2 failed, 25 passed | counts a second rejection, shows a message for each rejection |
| `effect-reads-message` | The page effect reads `failureMessage()` in place of `failedChecks()` | 1 failed, 26 passed | shows a message for each rejection (one message, two expected) |
| `dialog-not-modal` | The dialog sets `open` in place of `showModal()` and `close()` | 1 failed, 26 passed | opens the dialog and disables Save while a check runs |
| `price-reads-selected` | The page gives `selectedParts` to the price resource | 1 failed, 26 passed | sends no price request for a rejected change |

The `finalize` case fails because `tapResponse` passes `finalize` to the RxJS operator (`@ngrx/operators/fesm2022/ngrx-operators.mjs:103`), and that operator also runs "when the subscriber explicitly unsubscribes" (`rxjs/src/internal/operators/finalize.ts:7`).

One more change was made by hand and then restored: `error.status === 422 ? error.error.message : ...`, without the check for an empty body.
The spec "takes the same path when a rejection has no message" failed with `TypeError: Cannot read properties of null (reading 'message')`, 1 failed and the rest passed.
A throwaway spec then sent one more change to that store. No check was sent, `selectedParts` still held the rejected part and `isChecking` was `true`.

State of the `exhaustMap` store after two changes and one successful answer, from a throwaway spec:

```text
checks sent    [["ssd-2tb"]]
selectedParts  ["ssd-2tb", "ram-32"]
acceptedParts  ["ssd-2tb"]
isAccepted     false
isChecking     false
```

## 6. Price requests

File: `src/lib/build-page/build-price.ts`, an `httpResource` that gets a list of parts. Spec with `HttpTestingController`.

| List | Requests after a change | Requests after its rejection |
|-|-|-|
| `selectedParts` | 1 | 1 |
| `acceptedParts` | 0 | 0 |

The spec answers the first price request before it rejects the check.

With `acceptedParts`, a change that the server accepts sends one price request.

## 7. The modal dialog

The page specs check that the dialog is open while a check runs and closed after it.
jsdom 30.1.2 has no `showModal()`, so the specs replace `showModal()` and `close()` with functions that set `open`.
Nobody has checked the dialog in a real browser yet. The statements below come from the HTML specification, read on 2026-12-17.

| Statement | Source |
|-|-|
| While a modal dialog is open, "every node that is connected to document, with the exception of the subject element and its flat tree descendants, must become inert" | [Modal dialogs and inert subtrees](https://html.spec.whatwg.org/multipage/interaction.html#modal-dialogs-and-inert-subtrees) |
| "Inert nodes generally cannot be focused" | [Inert subtrees](https://html.spec.whatwg.org/multipage/interaction.html#inert-subtrees) |
| When a modal dialog closes, the browser runs the focusing steps for the element that had focus before | [close the dialog](https://html.spec.whatwg.org/multipage/interactive-elements.html#close-the-dialog) |
| `closedby="none"`: "No user actions automatically close the dialog" | [closedby](https://html.spec.whatwg.org/multipage/interactive-elements.html#attr-dialog-closedby) |

A spec checks that `closedby` is `none` and that the `(cancel)` handler prevents a `cancel` event.
`closedby` works from Chrome 134, Firefox 141 and Safari 27.3 (MDN browser-compat-data, read on 2026-12-17). The `(cancel)` handler is for browsers without `closedby`. Nobody has checked it in such a browser. The standard says that "requesting to close a close watcher twice without any intervening user activation will result in canPreventClose being false the second time", so a second Esc can still close the dialog there.

## 8. The time limit

`BuildCheckApi` sends the check with `{ timeout: 10_000 }`. A page spec checks that value on the request.
A throwaway spec sent a request with `timeout: 300` to a local server that never answers. It failed after 319 ms with an `HttpErrorResponse`, status 0, and a `TimeoutError` inside. Status 0 takes the general path of section 2.

## Known limits

The page checks one change at a time. Two parts that need each other cannot both be selected, because the server rejects each one alone. This follows from the code and was not run.

The page calls `loadBuild()` once, in `ngOnInit`. The store does not ignore the answer to a check that started before a second `loadBuild()`. Add a check for that if your page can load another build.

When a check answers before Angular renders the click, the checkbox stays ticked after a rejection. `[checked]` was `false` before and is `false` after, so Angular does not write it.
A synchronous `throwError()` mock in a throwaway spec showed this. The page specs answer through `HttpTestingController` after a render, and there the checkbox is cleared.
