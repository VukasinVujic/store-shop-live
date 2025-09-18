import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Product, ProductsService } from '../../core/services/products.service';
import {
  catchError,
  distinctUntilChanged,
  filter,
  map,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs/operators';
import { Observable, of } from 'rxjs';

@Component({
  selector: 'app-product-detail',
  imports: [CommonModule, RouterLink],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetailComponent {
  private route = inject(ActivatedRoute);
  private products = inject(ProductsService);

  readonly product$: Observable<Product | undefined> = this.route.paramMap.pipe(
    map((p) => Number(p.get('id') ?? NaN)),
    tap((p) => console.log(p)),
    filter((id): id is number => Number.isFinite(id)),
    distinctUntilChanged(),
    switchMap((id) =>
      this.products.getById(id as number).pipe(
        catchError(() => of(undefined)),
        tap((id) => console.log('id ', id)),
      ),
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );
}
