import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { Observable } from 'rxjs'
import { CatalogQuery, Laptop } from './laptop'

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient)

  search({ brand, page }: CatalogQuery): Observable<Laptop[]> {
    return this.http.get<Laptop[]>('/api/laptops', { params: { brand, page } })
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`/api/laptops/${id}`)
  }
}
