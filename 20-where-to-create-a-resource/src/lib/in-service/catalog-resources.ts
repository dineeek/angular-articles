import { httpResource } from '@angular/common/http'
import { Injectable, Signal } from '@angular/core'
import { CatalogQuery, Laptop } from '../catalog/laptop'

@Injectable({ providedIn: 'root' })
export class CatalogResources {
  search(query: Signal<CatalogQuery>) {
    return httpResource<Laptop[]>(() => ({ url: '/api/laptops', params: { ...query() } }))
  }
}
