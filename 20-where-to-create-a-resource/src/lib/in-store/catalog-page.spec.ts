import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { CatalogPage } from './catalog-page'
import { CatalogStore } from './catalog.store'
import { RxMethodCatalogStore } from './rx-method-catalog.store'

const SERVER_ERROR = { status: 500, statusText: 'Server Error' }
const firstPage = [
  { id: 'a1', name: 'Air 13' },
  { id: 'a2', name: 'Air 15' },
]
const secondPage = [{ id: 'p1', name: 'Pro 14' }]

describe.each([
  { name: 'rxResource store', useClass: CatalogStore },
  { name: 'rxMethod store', useClass: RxMethodCatalogStore },
])('CatalogPage with the $name', ({ useClass }) => {
  afterEach(() => {
    const http = TestBed.inject(HttpTestingController)
    // A failed verify() skips the reset that Angular adds after each test.
    TestBed.resetTestingModule()
    http.verify()
  })

  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting(), { provide: CatalogStore, useClass }],
    })
    const fixture = TestBed.createComponent(CatalogPage)
    const http = TestBed.inject(HttpTestingController)
    const page: HTMLElement = fixture.nativeElement
    fixture.detectChanges()

    const expectLoad = (pageNumber: number) =>
      http.expectOne(`/api/laptops?brand=Acme&page=${pageNumber}`)
    const render = async () => {
      await fixture.whenStable()
      fixture.detectChanges()
    }
    const click = (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)?.click()
      fixture.detectChanges()
    }
    const names = () =>
      [...page.querySelectorAll('li')].map((item) => item.firstChild?.textContent?.trim())
    const has = (role: string) => !!page.querySelector(`[role=${role}]`)

    return { http, expectLoad, render, click, names, has }
  }

  it('loads the first page without a call from the component', async () => {
    const { expectLoad, render, names, has } = setup()

    expect(has('status')).toBe(true)

    expectLoad(1).flush(firstPage)
    await render()

    expect(names()).toEqual(['Air 13', 'Air 15'])
    expect(has('status')).toBe(false)
  })

  it('keeps the rows while the next page loads', async () => {
    const { expectLoad, render, click, names, has } = setup()
    expectLoad(1).flush(firstPage)
    await render()

    click('.next')

    expect(names()).toEqual(['Air 13', 'Air 15'])
    expect(has('status')).toBe(true)

    expectLoad(2).flush(secondPage)
    await render()

    expect(names()).toEqual(['Pro 14'])
  })

  it('shows no rows of the old brand while another brand loads and after it fails', async () => {
    const { http, expectLoad, render, click, names, has } = setup()
    expectLoad(1).flush(firstPage)
    await render()

    click('.brand')

    expect(names()).toEqual([])

    http.expectOne('/api/laptops?brand=Nimbus&page=1').flush(null, SERVER_ERROR)
    await render()

    expect(has('alert')).toBe(true)
    expect(names()).toEqual([])
  })

  it('keeps the rows when the same brand is selected again', async () => {
    const { http, expectLoad, render, click, names } = setup()
    expectLoad(1).flush(firstPage)
    await render()
    click('.brand')
    http.expectOne('/api/laptops?brand=Nimbus&page=1').flush(secondPage)
    await render()

    click('.brand')
    await render()

    expect(names()).toEqual(['Pro 14'])
  })

  it('keeps the rows when the next page fails', async () => {
    const { expectLoad, render, click, names, has } = setup()
    expectLoad(1).flush(firstPage)
    await render()

    click('.next')
    expectLoad(2).flush(null, SERVER_ERROR)
    await render()

    expect(has('alert')).toBe(true)
    expect(names()).toEqual(['Air 13', 'Air 15'])
  })

  it('cancels a request when the page changes again', () => {
    const { expectLoad, click } = setup()
    const first = expectLoad(1)

    click('.next')

    expect(first.cancelled).toBe(true)
    expectLoad(2)
  })

  it('shows an error, then loads the next page', async () => {
    const { expectLoad, render, click, names, has } = setup()
    expectLoad(1).flush(null, SERVER_ERROR)
    await render()

    expect(has('alert')).toBe(true)
    expect(names()).toEqual([])

    click('.next')
    expectLoad(2).flush(secondPage)
    await render()

    expect(has('alert')).toBe(false)
    expect(names()).toEqual(['Pro 14'])
  })

  it('loads the page again after a laptop is removed', async () => {
    const { http, expectLoad, render, click, names } = setup()
    expectLoad(1).flush(firstPage)
    await render()

    click('.remove')
    http.expectOne({ method: 'DELETE', url: '/api/laptops/a1' }).flush(null)
    TestBed.tick()
    expectLoad(1).flush([firstPage[1]])
    await render()

    expect(names()).toEqual(['Air 15'])
  })

  it('loads again when a laptop is removed during a load', async () => {
    const { http, expectLoad, render, click } = setup()
    expectLoad(1).flush(firstPage)
    await render()
    click('.next')
    const loadBeforeRemoval = expectLoad(2)

    click('.remove')
    http.expectOne({ method: 'DELETE', url: '/api/laptops/a1' }).flush(null)
    TestBed.tick()

    expect(loadBeforeRemoval.cancelled).toBe(true)
    expectLoad(2)
  })

  it('sends the second removal after the first one ends', async () => {
    const { http, expectLoad, render, click } = setup()
    const removal = { method: 'DELETE', url: '/api/laptops/a1' }
    expectLoad(1).flush(firstPage)
    await render()

    click('.remove')
    click('.remove')
    const firstRemoval = http.expectOne(removal)

    expect(firstRemoval.cancelled).toBe(false)

    firstRemoval.flush(null)
    TestBed.tick()
    expectLoad(1)
    http.expectOne(removal).flush(null)
    TestBed.tick()
    expectLoad(1)
  })

  it('keeps the rows and sends no new load when a removal fails', async () => {
    const { http, expectLoad, render, click, names, has } = setup()
    expectLoad(1).flush(firstPage)
    await render()

    click('.remove')
    http.expectOne({ method: 'DELETE', url: '/api/laptops/a1' }).flush(null, SERVER_ERROR)
    await render()

    http.expectNone('/api/laptops?brand=Acme&page=1')
    expect(has('alert')).toBe(true)
    expect(names()).toEqual(['Air 13', 'Air 15'])
  })
})
