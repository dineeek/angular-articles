import { computed, inject } from '@angular/core'
import { tapResponse } from '@ngrx/operators'
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals'
import { rxMethod } from '@ngrx/signals/rxjs-interop'
import { concatMap, pipe, switchMap, tap } from 'rxjs'
import { CatalogApi } from '../catalog/catalog-api'
import { CatalogQuery, Laptop } from '../catalog/laptop'

export const RxMethodCatalogStore = signalStore(
  withState({
    brand: 'Acme',
    page: 1,
    laptops: [] as Laptop[],
    isLoading: false,
    hasError: false,
    hasRemoveError: false,
  }),
  withComputed(({ brand, page }) => ({
    _query: computed(() => ({ brand: brand(), page: page() })),
  })),
  withMethods((store, api = inject(CatalogApi)) => ({
    _load: rxMethod<CatalogQuery>(
      pipe(
        tap(() => patchState(store, { isLoading: true, hasError: false })),
        switchMap((query) =>
          api.search(query).pipe(
            tapResponse({
              next: (laptops) => patchState(store, { laptops, isLoading: false }),
              error: () => patchState(store, { hasError: true, isLoading: false }),
            }),
          ),
        ),
      ),
    ),
  })),
  withMethods((store, api = inject(CatalogApi)) => ({
    setBrand(brand: string) {
      const laptops = brand === store.brand() ? store.laptops() : []

      patchState(store, { brand, page: 1, laptops })
    },
    setPage(page: number) {
      patchState(store, { page })
    },
    remove: rxMethod<string>(
      pipe(
        concatMap((id) =>
          api.remove(id).pipe(
            tapResponse({
              next: () => {
                patchState(store, { hasRemoveError: false })
                store._load(store._query())
              },
              error: () => patchState(store, { hasRemoveError: true }),
            }),
          ),
        ),
      ),
    ),
  })),
  withHooks({
    onInit: (store) => {
      store._load(store._query)
    },
  }),
)
