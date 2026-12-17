import { computed, inject, linkedSignal } from '@angular/core'
import { rxResource } from '@angular/core/rxjs-interop'
import { tapResponse } from '@ngrx/operators'
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals'
import { rxMethod } from '@ngrx/signals/rxjs-interop'
import { concatMap, pipe } from 'rxjs'
import { CatalogApi } from '../catalog/catalog-api'
import { Laptop } from '../catalog/laptop'

export const CatalogStore = signalStore(
  withState({ brand: 'Acme', page: 1, _refreshCount: 0, hasRemoveError: false }),
  withProps((store, api = inject(CatalogApi)) => ({
    _laptops: rxResource({
      params: () => ({
        brand: store.brand(),
        page: store.page(),
        refreshCount: store._refreshCount(),
      }),
      stream: ({ params: { brand, page } }) => api.search({ brand, page }),
    }),
  })),
  withComputed(({ _laptops, brand }) => ({
    laptops: linkedSignal<{ brand: string; rows?: Laptop[] }, Laptop[]>({
      source: () => ({
        brand: brand(),
        rows: _laptops.hasValue() ? _laptops.value() : undefined,
      }),
      computation: ({ brand, rows }, previous) =>
        rows ?? (previous?.source.brand === brand ? previous.value : []),
    }).asReadonly(),
    isLoading: _laptops.isLoading,
    hasError: computed(() => !!_laptops.error()),
  })),
  withMethods((store, api = inject(CatalogApi)) => ({
    setBrand(brand: string) {
      patchState(store, { brand, page: 1 })
    },
    setPage(page: number) {
      patchState(store, { page })
    },
    remove: rxMethod<string>(
      pipe(
        concatMap((id) =>
          api.remove(id).pipe(
            tapResponse({
              next: () =>
                patchState(store, {
                  _refreshCount: store._refreshCount() + 1,
                  hasRemoveError: false,
                }),
              error: () => patchState(store, { hasRemoveError: true }),
            }),
          ),
        ),
      ),
    ),
  })),
)
