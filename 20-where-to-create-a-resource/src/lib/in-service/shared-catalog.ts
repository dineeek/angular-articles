import { httpResource } from '@angular/common/http'
import { Injectable, signal } from '@angular/core'
import { Laptop } from '../catalog/laptop'

@Injectable({ providedIn: 'root' })
export class SharedCatalog {
  private readonly brand = signal('Acme')
  private readonly resource = httpResource<Laptop[]>(() => ({
    url: '/api/laptops',
    params: { brand: this.brand(), page: 1 },
  }))

  readonly laptops = this.resource.asReadonly()

  setBrand(brand: string) {
    this.brand.set(brand)
  }
}
