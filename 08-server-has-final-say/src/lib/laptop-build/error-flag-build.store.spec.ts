import { TestBed } from '@angular/core/testing'
import { of, throwError } from 'rxjs'
import { BuildCheckApi } from './build-check-api'
import { ErrorFlagBuildStore } from './error-flag-build.store'

function setup() {
  const api = { check: vi.fn<BuildCheckApi['check']>() }

  TestBed.configureTestingModule({
    providers: [ErrorFlagBuildStore, { provide: BuildCheckApi, useValue: api }],
  })

  return { store: TestBed.inject(ErrorFlagBuildStore), api }
}

describe('ErrorFlagBuildStore', () => {
  it('blocks Save on accepted parts after a rejection', () => {
    const { store, api } = setup()
    api.check.mockReturnValueOnce(throwError(() => new Error('rejected')))
    store.loadBuild([])

    store.togglePart('gpu-8gb')

    expect(store.selectedParts()).toEqual([])
    expect(store.isAccepted()).toBe(true)
    expect(store.canSave()).toBe(false)
  })

  it('allows Save again only after another check succeeds', () => {
    const { store, api } = setup()
    api.check
      .mockReturnValueOnce(throwError(() => new Error('rejected')))
      .mockReturnValueOnce(of(undefined))
    store.loadBuild([])
    store.togglePart('gpu-8gb')

    store.togglePart('ssd-2tb')

    expect(store.canSave()).toBe(true)
  })
})
