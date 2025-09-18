import { Injectable } from '@angular/core';
import {
  concatMap,
  delay,
  Observable,
  of,
  scan,
  Subject,
  shareReplay,
  exhaustMap,
  map,
} from 'rxjs';
import { Product } from './products.service';

export interface CartItem {
  product: Product;
  qty: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private add$ = new Subject<{ product: Product; qty: number }>();
  private checkout$ = new Subject<void>();

  readonly items$: Observable<CartItem[]> = this.add$.pipe(
    concatMap(({ product, qty }) => of({ product, qty }).pipe(delay(150))),

    scan((acc, { product, qty }) => {
      const i = acc.findIndex((x) => x.product.id === product.id);
      if (i >= 0) acc[i] = { product, qty: acc[i].qty + qty };
      else acc.push({ product, qty });
      return [...acc];
    }, [] as CartItem[]),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  /** Suma */
  readonly total$ = this.items$.pipe(
    map((items) => items.reduce((s, it) => s + it.product.price * it.qty, 0))
  );

  add(product: Product, qty = 1) {
    this.add$.next({ product, qty });
  }

  /** Checkout: ignoriši dupli klik dok traje (exhaustMap) */
  readonly checkoutResult$ = this.checkout$.pipe(
    exhaustMap(() => of({ ok: true }).pipe(delay(600)))
  );

  checkout() {
    this.checkout$.next();
  }
}
