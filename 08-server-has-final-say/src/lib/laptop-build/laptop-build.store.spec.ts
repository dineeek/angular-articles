import { HttpErrorResponse } from '@angular/common/http'
import { computed } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Subject } from 'rxjs'
import { BuildCheckApi } from './build-check-api'
import { LaptopBuildStore } from './laptop-build.store'

const REJECTION = 'The 8 GB GPU needs the 230 W charger.'
const rejection = () => new HttpErrorResponse({ status: 422, error: { message: REJECTION } })

function setup() {
  const checks: Subject<void>[] = []
  const api = {
    check: vi.fn<BuildCheckApi['check']>(() => {
      const check = new Subject<void>()
      checks.push(check)

      return check
    }),
  }

  TestBed.configureTestingModule({
    providers: [LaptopBuildStore, { provide: BuildCheckApi, useValue: api }],
  })

  const accept = (index: number) => {
    checks[index].next()
    checks[index].complete()
  }
  const fail = (index: number, error: HttpErrorResponse) => checks[index].error(error)

  return { store: TestBed.inject(LaptopBuildStore), api, accept, fail }
}

describe('LaptopBuildStore', () => {
  it('is not accepted before the build loads', () => {
    const { store } = setup()

    expect(store.isAccepted()).toBe(false)
  })

  it('accepts the parts the server sent on load', () => {
    const { store, api } = setup()

    store.loadBuild(['ram-16'])

    expect(store.isAccepted()).toBe(true)
    expect(api.check).not.toHaveBeenCalled()
  })

  it('is not accepted while a check runs', () => {
    const { store, api, accept } = setup()
    store.loadBuild(['ram-16'])

    store.togglePart('ssd-2tb')

    expect(api.check.mock.calls).toEqual([[['ram-16', 'ssd-2tb']]])
    expect(store.isAccepted()).toBe(false)
    expect(store.isChecking()).toBe(true)

    accept(0)

    expect(store.isAccepted()).toBe(true)
    expect(store.isChecking()).toBe(false)
    expect(store.selectedParts()).toEqual(['ram-16', 'ssd-2tb'])
  })

  it('returns to the last accepted parts after a rejection', () => {
    const { store, accept, fail } = setup()
    store.loadBuild(['ram-16'])
    store.togglePart('ssd-2tb')
    accept(0)

    store.togglePart('gpu-8gb')
    fail(1, rejection())

    expect(store.selectedParts()).toEqual(['ram-16', 'ssd-2tb'])
    expect(store.isAccepted()).toBe(true)
    expect(store.isChecking()).toBe(false)
    expect(store.failureMessage()).toBe(REJECTION)
  })

  it('returns to an empty list when the first part is rejected', () => {
    const { store, fail } = setup()
    store.loadBuild([])

    store.togglePart('gpu-8gb')
    fail(0, rejection())

    expect(store.selectedParts()).toEqual([])
    expect(store.isAccepted()).toBe(true)
  })

  it('puts a removed part back after a rejection', () => {
    const { store, api, fail } = setup()
    store.loadBuild(['gpu-8gb', 'charger-230w'])

    store.togglePart('charger-230w')
    fail(0, rejection())

    expect(api.check.mock.calls).toEqual([[['gpu-8gb']]])
    expect(store.selectedParts()).toEqual(['gpu-8gb', 'charger-230w'])
  })

  it.each([500, 0])('takes the same path with a general message for status %i', (status) => {
    const { store, fail } = setup()
    store.loadBuild(['ram-16'])

    store.togglePart('ssd-2tb')
    fail(0, new HttpErrorResponse({ status, error: { message: 'NullPointerException' } }))

    expect(store.selectedParts()).toEqual(['ram-16'])
    expect(store.isAccepted()).toBe(true)
    expect(store.failureMessage()).toBe('The change was not accepted.')
  })

  it('takes the same path when a rejection has no message', () => {
    const { store, fail } = setup()
    store.loadBuild(['ram-16'])

    store.togglePart('ssd-2tb')
    fail(0, new HttpErrorResponse({ status: 422, error: null }))

    expect(store.selectedParts()).toEqual(['ram-16'])
    expect(store.isChecking()).toBe(false)
    expect(store.failureMessage()).toBe('The change was not accepted.')
  })

  it('accepts the same parts in another order', () => {
    const { store } = setup()
    store.loadBuild(['ram-16', 'ssd-2tb'])

    store.togglePart('ram-16')
    store.togglePart('ram-16')

    expect(store.selectedParts()).toEqual(['ssd-2tb', 'ram-16'])
    expect(store.isAccepted()).toBe(true)
  })

  it('still checks the next part after a rejection', () => {
    const { store, accept, fail } = setup()
    store.loadBuild([])
    store.togglePart('gpu-8gb')
    fail(0, rejection())

    store.togglePart('ssd-2tb')
    accept(1)

    expect(store.selectedParts()).toEqual(['ssd-2tb'])
    expect(store.isAccepted()).toBe(true)
  })

  it('counts a second rejection that a reader of the message cannot see', () => {
    const { store, fail } = setup()
    let messageRuns = 0
    let countRuns = 0
    const message = computed(() => {
      messageRuns++

      return store.failureMessage()
    })
    const count = computed(() => {
      countRuns++

      return store.failedChecks()
    })
    const readBoth = () => [message(), count()]
    store.loadBuild([])
    readBoth()

    store.togglePart('gpu-8gb')
    fail(0, rejection())
    readBoth()
    store.togglePart('gpu-8gb')
    fail(1, rejection())

    expect(readBoth()).toEqual([REJECTION, 2])
    expect(messageRuns).toBe(2)
    expect(countRuns).toBe(3)
  })

  describe('when a second change arrives during a check', () => {
    it('stays in the checking state until the second check answers', () => {
      const { store, api, accept } = setup()
      store.loadBuild([])

      store.togglePart('ssd-2tb')
      store.togglePart('ram-32')

      expect(api.check.mock.calls).toEqual([[['ssd-2tb']], [['ssd-2tb', 'ram-32']]])
      expect(store.isChecking()).toBe(true)

      accept(1)

      expect(store.isChecking()).toBe(false)
      expect(store.isAccepted()).toBe(true)
    })

    it('loses both changes when the second check is rejected', () => {
      const { store, fail } = setup()
      store.loadBuild([])

      store.togglePart('ssd-2tb')
      store.togglePart('gpu-8gb')
      fail(1, rejection())

      expect(store.selectedParts()).toEqual([])
      expect(store.isAccepted()).toBe(true)
    })
  })
})
