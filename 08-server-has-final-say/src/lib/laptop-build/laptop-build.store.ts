import { HttpErrorResponse } from '@angular/common/http'
import { computed, inject } from '@angular/core'
import { tapResponse } from '@ngrx/operators'
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals'
import { rxMethod } from '@ngrx/signals/rxjs-interop'
import { pipe, switchMap, tap } from 'rxjs'
import { BuildCheckApi } from './build-check-api'
import { hasSameParts, togglePartId } from './parts-list'

interface LaptopBuildState {
  selectedParts: string[]
  acceptedParts: string[] | undefined
  isChecking: boolean
  failedChecks: number
  failureMessage: string
}

const toFailureMessage = (error: HttpErrorResponse): string =>
  (error.status === 422 && error.error?.message) || 'The change was not accepted.'

export const LaptopBuildStore = signalStore(
  withState<LaptopBuildState>({
    selectedParts: [],
    acceptedParts: undefined,
    isChecking: false,
    failedChecks: 0,
    failureMessage: '',
  }),
  withComputed(({ selectedParts, acceptedParts }) => ({
    isAccepted: computed(() => {
      const accepted = acceptedParts()

      return !!accepted && hasSameParts(selectedParts(), accepted)
    }),
  })),
  withMethods((store, api = inject(BuildCheckApi)) => ({
    loadBuild(parts: string[]) {
      patchState(store, { selectedParts: parts, acceptedParts: parts })
    },
    togglePart: rxMethod<string>(
      pipe(
        tap((partId) =>
          patchState(store, {
            selectedParts: togglePartId(store.selectedParts(), partId),
            isChecking: true,
          }),
        ),
        switchMap(() => {
          const parts = store.selectedParts()

          return api.check(parts).pipe(
            tapResponse({
              next: () => patchState(store, { acceptedParts: parts, isChecking: false }),
              error: (error: HttpErrorResponse) =>
                patchState(store, {
                  selectedParts: store.acceptedParts() ?? [],
                  isChecking: false,
                  failedChecks: store.failedChecks() + 1,
                  failureMessage: toFailureMessage(error),
                }),
            }),
          )
        }),
      ),
    ),
  })),
)
