import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { ProductDetailComponent } from './features/product-detail/product-detail';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'product/:id', component: ProductDetailComponent },
  { path: '**', redirectTo: '' },
];
