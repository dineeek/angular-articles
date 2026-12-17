# Results

Checked on 2026-12-17. All commands run from the repository root, `ng` through `corepack pnpm exec`.

## Versions

Read from `node_modules`: @angular/core and @angular/common 22.2.1, @ngrx/signals and @ngrx/operators 22.0.1, rxjs 7.8.2, typescript 6.0.3, vitest 5.0.3. Node 24.15.0.

`rxResource` and `httpResource` carry `@publicApi 22.0` in the type files. `extendResource` in `@ngrx/signals/resource` carries `@experimental`.

## Gates

| Command | Result | Status |
|-|-|-|
| `ng build resource-places` | Built resource-places, exit 0 | pass |
| `ng test resource-places --watch=false` | 3 files, 37 tests passed, exit 0 | pass |
| `ng lint resource-places` | All files pass linting, exit 0 | pass |
| `node 20-where-to-create-a-resource/experiments/run.mjs` | 5 of 5 cases match their expected result, exit 0 | pass |

## 1. Requests for two readers

From `src/lib/places.spec.ts`. Two components are created, and the spec counts the requests.

| Place | Requests |
|-|-|
| `httpResource` in each component | 2 |
| `CatalogResources.search()`, a factory in a root service, called by each component | 2 |
| `SharedCatalog.laptops`, a field of a root service | 1 |
| `CatalogStore`, one store for both components | 1 |

Other results from the same file:

- A component that is destroyed during a load cancels the request of its own resource.
- The request of a store that is provided outside the component is not cancelled.
- A store in the `providers` of a component cancels its request when Angular destroys that component.
- A store in the `providers` of a route, with the default router setup, keeps its request and its page number after the user leaves the route and comes back.
- `CatalogResources.search()` outside an injection context throws `NG0203`.

## 2. One page, two stores

`src/lib/in-store/catalog-page.spec.ts` has 11 tests. They run against `CatalogStore` (`rxResource`) and `RxMethodCatalogStore` (`rxMethod`) with the same `CatalogPage`. All 22 runs pass.

The `rxMethod` store keeps `laptops`, `isLoading` and `hasError` in its state and sets them in four `patchState` calls. The `rxResource` store has none of them in its state: `getState()` returns only `brand`, `page`, `_refreshCount` and `hasRemoveError` (spec in `places.spec.ts`).

## 3. Behavior of rxResource

From `src/lib/resource-behavior.spec.ts`.

| Case | Result |
|-|-|
| The load failed | `status()` is `error`, `hasValue()` is `false`, `value()` throws. In development mode, the text is "Resource is currently in an error state" |
| New params load | `status()` is `loading`, `value()` is `undefined` |
| `reload()` runs | `status()` is `reloading`, `value()` is the last value |
| `reload()` during a load | returns `false`, no second load |
| `reload()` during a reload | returns `false` (seen in a throwaway spec of the Fable review) |
| The signal behind the params is set to the same value | no new load |
| Params are `undefined` | no load, `status()` is `idle` |

`reload()` returns early for the status `idle` and `loading` in the Angular source. The type file says that it returns "false if a reload was unnecessary or unsupported".

## 4. Broken on purpose

`experiments/run.mjs` copies `src/lib`, makes one change in the copy and compares the failed tests with a list. The result is the same with `NO_COLOR=1`.

| Case | Change | Failed tests |
|-|-|-|
| `reload-in-place-of-count` | `store._laptops.reload()` after a delete, in place of the counter | loads again when a laptop is removed during a load, sends the second removal after the first one ends |
| `value-without-hasValue` | `_laptops.value()` without `hasValue()` | the three tests with a failed load |
| `no-previous-rows` | `rows ?? []`, without the previous rows | keeps the rows while the next page loads, keeps the rows when the next page fails, loads again when a laptop is removed during a load (its Remove button is gone) |
| `rows-of-any-brand` | The previous rows stay after a new brand | shows no rows of the old brand |
| `rx-method-error-flag-stays` | The `rxMethod` store does not clear `hasError` when a load starts | shows an error, then loads the next page (the `rxMethod` store) |

## Known limits

- `CatalogPage` does not provide the store. `catalog.routes.ts` does.
- `linkedSignal` keeps only the rows that something read. The page template reads them on each render.
