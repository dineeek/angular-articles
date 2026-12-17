import { httpResource } from '@angular/common/http'
import { Component, input } from '@angular/core'
import { Laptop } from '../catalog/laptop'

@Component({
  selector: 'lib-laptop-list',
  template: `
    @if (laptops.hasValue()) {
      <ul>
        @for (laptop of laptops.value(); track laptop.id) {
          <li>{{ laptop.name }}</li>
        }
      </ul>
    } @else if (laptops.error()) {
      <p role="alert">Could not load the laptops.</p>
    }
  `,
})
export class LaptopList {
  readonly brand = input.required<string>()

  protected readonly laptops = httpResource<Laptop[]>(() => ({
    url: '/api/laptops',
    params: { brand: this.brand(), page: 1 },
  }))
}
