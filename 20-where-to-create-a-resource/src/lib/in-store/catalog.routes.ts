import { Routes } from '@angular/router'
import { CatalogPage } from './catalog-page'
import { CatalogStore } from './catalog.store'

export const catalogRoutes: Routes = [
  { path: 'catalog', component: CatalogPage, providers: [CatalogStore] },
]
