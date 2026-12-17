import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { LaptopBuildStore } from '../laptop-build/laptop-build.store'
import { buildPrice } from './build-price'

type PartsField = 'selectedParts' | 'acceptedParts'

async function setup(partsField: PartsField) {
  TestBed.configureTestingModule({
    providers: [LaptopBuildStore, provideHttpClient(), provideHttpClientTesting()],
  })
  const store = TestBed.inject(LaptopBuildStore)
  const http = TestBed.inject(HttpTestingController)
  store.loadBuild(['ram-16'])
  runInInjectionContext(TestBed.inject(Injector), () => buildPrice(store[partsField]))

  const countPriceRequests = async () => {
    TestBed.tick()
    const requests = http.match(({ url }) => url === '/api/build/price')
    requests.filter(({ cancelled }) => !cancelled).forEach((request) => request.flush(1299))
    await TestBed.inject(ApplicationRef).whenStable()

    return requests.length
  }

  await countPriceRequests()

  return { store, http, countPriceRequests }
}

describe('buildPrice', () => {
  it.each([
    { partsField: 'selectedParts', onChange: 1, onRejection: 1 },
    { partsField: 'acceptedParts', onChange: 0, onRejection: 0 },
  ] as const)(
    'reads $partsField: price requests on a change $onChange, on its rejection $onRejection',
    async ({ partsField, onChange, onRejection }) => {
      const { store, http, countPriceRequests } = await setup(partsField)

      store.togglePart('gpu-8gb')

      expect(await countPriceRequests()).toBe(onChange)

      http
        .expectOne('/api/build/check')
        .flush({ message: 'Rejected' }, { status: 422, statusText: 'Unprocessable Content' })

      expect(await countPriceRequests()).toBe(onRejection)
    },
  )

  it('reads acceptedParts: one price request after the server accepts a change', async () => {
    const { store, http, countPriceRequests } = await setup('acceptedParts')

    store.togglePart('ssd-2tb')
    http.expectOne('/api/build/check').flush(null)

    expect(await countPriceRequests()).toBe(1)
  })

  it('sends the part ids as query parameters', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    runInInjectionContext(TestBed.inject(Injector), () => buildPrice(signal(['ram-16', 'ssd-2tb'])))
    TestBed.tick()

    const { request } = TestBed.inject(HttpTestingController).expectOne(
      ({ url }) => url === '/api/build/price',
    )

    expect(request.params.getAll('parts')).toEqual(['ram-16', 'ssd-2tb'])
  })
})
