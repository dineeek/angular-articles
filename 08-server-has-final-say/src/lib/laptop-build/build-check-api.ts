import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { Observable } from 'rxjs'

@Injectable({ providedIn: 'root' })
export class BuildCheckApi {
  private readonly http = inject(HttpClient)

  check(parts: string[]): Observable<void> {
    return this.http.post<void>('/api/build/check', { parts }, { timeout: 10_000 })
  }
}
