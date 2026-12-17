import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { MatSnackBar } from '@angular/material/snack-bar'
import { BuildPage } from './build-page'

const REJECTION = 'The 8 GB GPU needs the 230 W charger.'

// jsdom 30 has no showModal() and no close() on a dialog.
function stubDialog() {
  const prototype = HTMLDialogElement.prototype
  const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
  })

  prototype.showModal = showModal
  prototype.close = function () {
    this.open = false
  }

  return showModal
}

function setup() {
  const showModal = stubDialog()
  const snackBar = { open: vi.fn() }

  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: MatSnackBar, useValue: snackBar },
    ],
  })
  const fixture: ComponentFixture<BuildPage> = TestBed.createComponent(BuildPage)
  fixture.componentRef.setInput('parts', [
    { id: 'ssd-2tb', name: '2 TB SSD' },
    { id: 'gpu-8gb', name: '8 GB GPU' },
  ])
  fixture.componentRef.setInput('defaultParts', [])
  fixture.detectChanges()

  const http = TestBed.inject(HttpTestingController)
  const page: HTMLElement = fixture.nativeElement
  const gpu = page.querySelectorAll<HTMLInputElement>('input')[1]
  const save = page.querySelector<HTMLButtonElement>('button')
  const dialog = page.querySelector('dialog')

  const clickGpu = () => {
    gpu.click()
    fixture.detectChanges()
  }
  const reject = () => {
    http
      .expectOne('/api/build/check')
      .flush({ message: REJECTION }, { status: 422, statusText: 'Unprocessable Content' })
    fixture.detectChanges()
  }

  return { fixture, http, snackBar, showModal, gpu, save, dialog, clickGpu, reject }
}

describe('BuildPage', () => {
  it('enables Save on load', () => {
    const { save, dialog } = setup()

    expect(save?.disabled).toBe(false)
    expect(dialog?.open).toBe(false)
  })

  it('opens the dialog and disables Save while a check runs', () => {
    const { showModal, gpu, save, dialog, clickGpu } = setup()

    clickGpu()

    expect(gpu.checked).toBe(true)
    expect(save?.disabled).toBe(true)
    expect(dialog?.open).toBe(true)
    expect(showModal).toHaveBeenCalledTimes(1)
  })

  it('sends no price request for a rejected change', () => {
    const { http, clickGpu, reject } = setup()
    const takePriceRequests = () => http.match(({ url }) => url === '/api/build/price')
    takePriceRequests().forEach((request) => request.flush(1299))

    clickGpu()
    reject()

    expect(takePriceRequests()).toEqual([])
  })

  it('unticks the rejected part, closes the dialog and enables Save', () => {
    const { gpu, save, dialog, clickGpu, reject } = setup()

    clickGpu()
    reject()

    expect(gpu.checked).toBe(false)
    expect(dialog?.open).toBe(false)
    expect(save?.disabled).toBe(false)
  })

  it('shows a message for each rejection with the same text', () => {
    const { snackBar, clickGpu, reject } = setup()

    clickGpu()
    reject()
    clickGpu()
    reject()

    const message = `${REJECTION} The page is back to the last accepted parts.`

    expect(snackBar.open.mock.calls.map(([text]) => text)).toEqual([message, message])
  })

  it('keeps the dialog open when the user presses Esc', () => {
    const { dialog, clickGpu } = setup()
    const cancel = new Event('cancel', { cancelable: true })

    clickGpu()
    dialog?.dispatchEvent(cancel)

    expect(dialog?.getAttribute('closedby')).toBe('none')
    expect(cancel.defaultPrevented).toBe(true)
  })

  it('saves the accepted parts', () => {
    const { fixture, http, save, clickGpu } = setup()
    const saved: string[][] = []
    fixture.componentInstance.saved.subscribe((parts) => saved.push(parts))

    clickGpu()
    const check = http.expectOne('/api/build/check')
    check.flush(null)
    fixture.detectChanges()
    save?.click()

    expect(check.request.method).toBe('POST')
    expect(check.request.body).toEqual({ parts: ['gpu-8gb'] })
    expect(check.request.timeout).toBe(10_000)
    expect(saved).toEqual([['gpu-8gb']])
  })
})
