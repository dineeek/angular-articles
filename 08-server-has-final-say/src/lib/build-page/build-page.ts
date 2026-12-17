import { Component, effect, inject, input, OnInit, output, untracked } from '@angular/core'
import { MatSnackBar } from '@angular/material/snack-bar'
import { LaptopBuildStore } from '../laptop-build/laptop-build.store'
import { Part } from '../laptop-build/part'
import { buildPrice } from './build-price'
import { CheckingDialog } from './checking-dialog'

@Component({
  selector: 'lib-build-page',
  imports: [CheckingDialog],
  providers: [LaptopBuildStore],
  template: `
    @for (part of parts(); track part.id) {
      <label>
        <input
          type="checkbox"
          [checked]="store.selectedParts().includes(part.id)"
          (change)="store.togglePart(part.id)"
        />
        {{ part.name }}
      </label>
    }

    @if (price.hasValue()) {
      <p>Price: {{ price.value() }}</p>
    }

    <button type="button" [disabled]="!store.isAccepted()" (click)="save()">Save</button>
    <lib-checking-dialog [isOpen]="store.isChecking()" />
  `,
})
export class BuildPage implements OnInit {
  protected readonly store = inject(LaptopBuildStore)
  private readonly snackBar = inject(MatSnackBar)

  readonly parts = input.required<Part[]>()
  readonly defaultParts = input.required<string[]>()
  readonly saved = output<string[]>()

  protected readonly price = buildPrice(this.store.acceptedParts)

  constructor() {
    effect(() => {
      if (this.store.failedChecks()) {
        untracked(() =>
          this.snackBar.open(
            `${this.store.failureMessage()} The page is back to the last accepted parts.`,
            'OK',
            { duration: 8_000 },
          ),
        )
      }
    })
  }

  ngOnInit() {
    this.store.loadBuild(this.defaultParts())
  }

  protected save() {
    this.saved.emit(this.store.selectedParts())
  }
}
