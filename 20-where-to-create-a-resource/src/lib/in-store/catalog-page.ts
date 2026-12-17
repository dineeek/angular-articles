import { Component, inject } from '@angular/core'
import { CatalogStore } from './catalog.store'

@Component({
  selector: 'lib-catalog-page',
  template: `
    @if (store.isLoading()) {
      <p role="status">Loading</p>
    }
    @if (store.hasError()) {
      <p role="alert">Could not load the laptops.</p>
    }
    @if (store.hasRemoveError()) {
      <p role="alert">Could not remove the laptop.</p>
    }

    <ul>
      @for (laptop of store.laptops(); track laptop.id) {
        <li>
          {{ laptop.name }}
          <button type="button" class="remove" (click)="store.remove(laptop.id)">Remove</button>
        </li>
      }
    </ul>

    <button type="button" class="brand" (click)="store.setBrand('Nimbus')">Show Nimbus</button>
    <button type="button" class="next" (click)="store.setPage(store.page() + 1)">Next page</button>
  `,
})
export class CatalogPage {
  protected readonly store = inject(CatalogStore)
}
