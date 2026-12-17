# 20. Where to create a resource

Companion code for the article "Where to create an Angular resource: component, service or store" (publishes 5 Jan 2027).

The same laptop list, with the resource created in a component, in a service factory, in a field of a root service and in a signal store. The specs count the requests for each place.

Angular 22.2, @ngrx/signals 22.0, @ngrx/operators 22.0, RxJS 7.8, TypeScript 6.0, Vitest. The API is invented.

## What is here

| Path | What it shows |
|-|-|
| `src/lib/in-component/laptop-list.ts` | `httpResource` in a component with one read |
| `src/lib/in-service/catalog-resources.ts` | A factory in a root service. Each call creates a new resource |
| `src/lib/in-service/shared-catalog.ts` | A resource in a field of a root service. All readers share it |
| `src/lib/in-store/catalog.store.ts` | `rxResource` in a signal store, with plain signals outside and `rxMethod` for the delete |
| `src/lib/in-store/catalog.routes.ts` | Provides the store in a route. All components below the route read the same store |
| `src/lib/in-store/rx-method-catalog.store.ts` | The same store with `rxMethod` for the load |
| `src/lib/in-store/catalog-page.spec.ts` | One page spec that runs against both stores |
| `src/lib/places.spec.ts` | Requests for two readers in each place, and what happens when a component is destroyed |
| `src/lib/resource-behavior.spec.ts` | `value()` after an error, the value during a load, `reload()` during a load |
| `experiments/run.mjs` | Breaks the two stores in five ways, one at a time, and checks which specs fail |
| `RESULTS.md` | What each check found |

## Run it

From the repository root:

```bash
corepack pnpm install
corepack pnpm exec ng build resource-places
corepack pnpm exec ng test resource-places --watch=false
corepack pnpm exec ng lint resource-places
node 20-where-to-create-a-resource/experiments/run.mjs
```
