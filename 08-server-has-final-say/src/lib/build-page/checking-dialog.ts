import { Component, effect, ElementRef, input, viewChild } from '@angular/core'

@Component({
  selector: 'lib-checking-dialog',
  template: `
    <dialog
      #dialog
      closedby="none"
      aria-label="Checking the parts"
      (cancel)="$event.preventDefault()"
    >
      Checking the parts
    </dialog>
  `,
})
export class CheckingDialog {
  readonly isOpen = input.required<boolean>()

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog')

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement

      if (this.isOpen()) {
        dialog.showModal()
      } else {
        dialog.close()
      }
    })
  }
}
