import { httpResource, HttpResourceRef } from '@angular/common/http'
import { Signal } from '@angular/core'

export const buildPrice = (
  parts: Signal<string[] | undefined>,
): HttpResourceRef<number | undefined> =>
  httpResource<number>(() => {
    const partIds = parts()

    return partIds && { url: '/api/build/price', params: { parts: partIds } }
  })
