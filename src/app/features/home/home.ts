import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import {
  Product,
  ProductsService,
  Filters,
} from '../../core/services/products.service';
import { CartService } from '../../core/services/cart.service';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  Observable,
  of,
  pairwise,
  shareReplay,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private products = inject(ProductsService);
  private cart = inject(CartService);
  private destroyRef = inject(DestroyRef); //***   */

  search = new FormControl('', { nonNullable: true });
  category = signal<'all' | 'clothes' | 'accessories' | 'gear'>('all');
  maxPrice = signal<number | undefined>(undefined);
  loading = signal(false);

  private category$ = toObservable(this.category);
  private maxPrice$ = toObservable(this.maxPrice);

  readonly meta$ = this.products.loadMeta();

  onCategoryChange(v: string) {
    if (v === 'all' || v === 'clothes' || v === 'accessories' || v === 'gear') {
      this.category.set(v);
    }
  }

  onMaxPriceChange(v: string | number) {
    const n = typeof v === 'number' ? v : Number(v);
    this.maxPrice.set(Number.isFinite(n) ? n : undefined);
  }

  readonly query$ = this.search.valueChanges.pipe(
    map((v) => v.trim()),
    debounceTime(300),
    distinctUntilChanged(),
    startWith('')
  );

  readonly filters$: Observable<Filters> = combineLatest<
    [string, 'all' | 'clothes' | 'accessories' | 'gear', number | undefined]
  >([
    this.query$,
    this.category$.pipe(startWith(this.category())),
    this.maxPrice$.pipe(startWith(this.maxPrice())),
  ]).pipe(
    map(([query, category, maxPrice]) => ({
      query,
      category,
      maxPrice,
    })),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly results$: Observable<Product[]> = this.filters$.pipe(
    switchMap((f) => {
      this.loading.set(true);
      return this.products.search(f).pipe(
        catchError(() => of([] as Product[])),
        finalize(() => this.loading.set(false))
      );
    })
  );

  readonly priceTrend$ = this.maxPrice$.pipe(
    startWith(this.maxPrice()),
    pairwise(),
    map(([prev, curr]) => ((prev ?? 0) <= (curr ?? 0) ? '↑' : '↓'))
  );

  readonly countsByCategory$: Observable<
    Array<{ key: string; count: number }>
  > = this.products.loadAll().pipe(
    map((list) => {
      const counts = list.reduce((acc, p) => {
        acc[p.category] = (acc[p.category] ?? 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      return Object.entries(counts).map(([key, count]) => ({ key, count }));
    })
  );

  addToCart(p: Product) {
    this.cart.add(p, 1);
  }
  checkout() {
    this.cart.checkout();
  }

  ngOnInit() {
    this.cart.total$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }
}
