import { computed, inject } from '@angular/core'
import { tapResponse } from '@ngrx/operators'
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals'
import { rxMethod } from '@ngrx/signals/rxjs-interop'
import { pipe, switchMap, tap } from 'rxjs'
import { BuildCheckApi } from './build-check-api'
import { hasSameParts, togglePartId } from './parts-list'

interface ErrorFlagBuildState {
  selectedParts: string[]
  acceptedParts: string[] | undefined
  isChecking: boolean
  hasCheckError: boolean
}

export const ErrorFlagBuildStore = signalStore(
  withState<ErrorFlagBuildState>({
    selectedParts: [],
    acceptedParts: undefined,
    isChecking: false,
    hasCheckError: false,
  }),
  withComputed(({ selectedParts, acceptedParts }) => ({
    isAccepted: computed(() => {
      const accepted = acceptedParts()

      return !!accepted && hasSameParts(selectedParts(), accepted)
    }),
  })),
  withComputed(({ isAccepted, hasCheckError }) => ({
    canSave: computed(() => isAccepted() && !hasCheckError()),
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
              next: () =>
                patchState(store, {
                  acceptedParts: parts,
                  isChecking: false,
                  hasCheckError: false,
                }),
              error: () =>
                patchState(store, {
                  selectedParts: store.acceptedParts() ?? [],
                  isChecking: false,
                  hasCheckError: true,
                }),
            }),
          )
        }),
      ),
    ),
  })),
)
