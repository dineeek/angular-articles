import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { ApplicationRef, Component, inject, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { getState } from '@ngrx/signals'
import { CatalogQuery } from './catalog/laptop'
import { LaptopList } from './in-component/laptop-list'
import { CatalogResources } from './in-service/catalog-resources'
import { SharedCatalog } from './in-service/shared-catalog'
import { CatalogPage } from './in-store/catalog-page'
import { catalogRoutes } from './in-store/catalog.routes'
import { CatalogStore } from './in-store/catalog.store'

const FIRST_PAGE = '/api/laptops?brand=Acme&page=1'

@Component({ selector: 'lib-factory-reader', template: '' })
class FactoryReader {
  readonly laptops = inject(CatalogResources).search(
    signal<CatalogQuery>({ brand: 'Acme', page: 1 }),
  )
}

@Component({ selector: 'lib-shared-reader', template: '' })
class SharedReader {
  readonly laptops = inject(SharedCatalog).laptops
}

afterEach(() => {
  const http = TestBed.inject(HttpTestingController)
  // A failed verify() skips the reset that Angular adds after each test.
  TestBed.resetTestingModule()
  http.verify()
})

function setup() {
  TestBed.configureTestingModule({ providers: [provideHttpClientTesting(), CatalogStore] })

  return { http: TestBed.inject(HttpTestingController) }
}

function createLaptopList() {
  const fixture = TestBed.createComponent(LaptopList)
  fixture.componentRef.setInput('brand', 'Acme')
  fixture.detectChanges()

  return fixture
}

describe('two readers of the same laptops', () => {
  it('send two requests when each component creates the resource', () => {
    const { http } = setup()

    createLaptopList()
    createLaptopList()

    expect(http.match(FIRST_PAGE)).toHaveLength(2)
  })

  it.each([
    { place: 'call a factory in a root service', component: FactoryReader, requests: 2 },
    { place: 'read a field of a root service', component: SharedReader, requests: 1 },
    { place: 'read one store', component: CatalogPage, requests: 1 },
  ])('send $requests when they $place', ({ component, requests }) => {
    const { http } = setup()

    TestBed.createComponent<unknown>(component).detectChanges()
    TestBed.createComponent<unknown>(component).detectChanges()
    TestBed.tick()

    expect(http.match(FIRST_PAGE)).toHaveLength(requests)
  })
})

describe('when the component is destroyed during a load', () => {
  it('its own resource cancels the request', () => {
    const { http } = setup()
    const fixture = createLaptopList()
    const load = http.expectOne(FIRST_PAGE)

    fixture.destroy()

    expect(load.cancelled).toBe(true)
  })

  it('the resource of a store outside the component keeps the request', () => {
    const { http } = setup()
    const fixture = TestBed.createComponent(CatalogPage)
    fixture.detectChanges()
    const load = http.expectOne(FIRST_PAGE)

    fixture.destroy()

    expect(load.cancelled).toBe(false)
  })
})

@Component({
  selector: 'lib-own-store-page',
  imports: [CatalogPage],
  providers: [CatalogStore],
  template: '<lib-catalog-page />',
})
class OwnStorePage {}

@Component({ selector: 'lib-other-page', template: '' })
class OtherPage {}

describe('a store in the providers of a component', () => {
  it('cancels the request when the component is destroyed', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] })
    const http = TestBed.inject(HttpTestingController)
    const fixture = TestBed.createComponent(OwnStorePage)
    fixture.detectChanges()
    const load = http.expectOne(FIRST_PAGE)

    fixture.destroy()

    expect(load.cancelled).toBe(true)
  })
})

describe('a store in the providers of a route', () => {
  it('keeps its request and its page number after the user leaves the route', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClientTesting(),
        provideRouter([...catalogRoutes, { path: 'other', component: OtherPage }]),
      ],
    })
    const http = TestBed.inject(HttpTestingController)
    const harness = await RouterTestingHarness.create('/catalog')
    const page = harness.routeNativeElement
    http.expectOne(FIRST_PAGE)
    page?.querySelector<HTMLButtonElement>('.next')?.click()
    harness.detectChanges()
    const secondPage = http.expectOne('/api/laptops?brand=Acme&page=2')

    await harness.navigateByUrl('/other')

    expect(secondPage.cancelled).toBe(false)

    await harness.navigateByUrl('/catalog')

    http.expectNone(FIRST_PAGE)
  })
})

it('the rxResource store has no laptops in its state', async () => {
  const { http } = setup()
  const store = TestBed.inject(CatalogStore)
  TestBed.tick()
  http.expectOne(FIRST_PAGE).flush([{ id: 'a1', name: 'Air 13' }])
  await TestBed.inject(ApplicationRef).whenStable()

  expect(store.laptops()).toEqual([{ id: 'a1', name: 'Air 13' }])
  expect(getState(store)).toEqual({
    brand: 'Acme',
    page: 1,
    _refreshCount: 0,
    hasRemoveError: false,
  })
})

it('the factory fails outside an injection context', () => {
  setup()
  const query = signal<CatalogQuery>({ brand: 'Acme', page: 1 })

  expect(() => TestBed.inject(CatalogResources).search(query)).toThrow('NG0203')
})
