import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core'
import { rxResource } from '@angular/core/rxjs-interop'
import { TestBed } from '@angular/core/testing'
import { Observable, of, throwError } from 'rxjs'

function setup() {
  const page = signal<number | undefined>(1)
  const load = vi.fn((params: number): Observable<string> => of(`page ${params}`))
  const resource = runInInjectionContext(TestBed.inject(Injector), () =>
    rxResource({ params: () => page(), stream: ({ params }) => load(params) }),
  )
  const settle = async () => {
    TestBed.tick()
    await TestBed.inject(ApplicationRef).whenStable()
  }

  return { page, load, resource, settle }
}

describe('rxResource', () => {
  it('throws on value() after a failed load, and hasValue() is false', async () => {
    const { load, resource, settle } = setup()
    load.mockReturnValueOnce(throwError(() => new Error('500')))
    await settle()

    expect(resource.status()).toBe('error')
    expect(resource.hasValue()).toBe(false)
    expect(() => resource.value()).toThrow('Resource is currently in an error state')
  })

  it('has no value while new params load, and keeps it during a reload', async () => {
    const { page, resource, settle } = setup()
    await settle()

    resource.reload()

    expect(resource.status()).toBe('reloading')
    expect(resource.value()).toBe('page 1')

    await settle()
    page.set(2)

    expect(resource.status()).toBe('loading')
    expect(resource.value()).toBeUndefined()
  })

  it('ignores reload() while a load runs', async () => {
    const { page, load, resource, settle } = setup()
    await settle()
    page.set(2)

    expect(resource.reload()).toBe(false)

    await settle()

    expect(load).toHaveBeenCalledTimes(2)
  })

  it('does not load again when the signal gets the same value', async () => {
    const { page, load, settle } = setup()
    await settle()

    page.set(1)
    await settle()

    expect(load).toHaveBeenCalledTimes(1)
  })

  it('does not load while params are undefined', async () => {
    const { page, load, resource, settle } = setup()
    page.set(undefined)
    await settle()

    expect(load).not.toHaveBeenCalled()
    expect(resource.status()).toBe('idle')
  })
})
