import { Injectable } from '@angular/core';
import {
  count,
  delay,
  forkJoin,
  map,
  Observable,
  of,
  retry,
  shareReplay,
  Subject,
  switchMap,
  throwError,
  timer,
} from 'rxjs';

export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  rating: number;
}

export interface Filters {
  query: string;
  category: string | 'all';
  maxPrice?: number;
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private MOCK: Product[] = [
    {
      id: 1,
      name: 'Angular Hoodie',
      price: 49,
      category: 'clothes',
      rating: 4.5,
    },
    {
      id: 2,
      name: 'RxJS Mug',
      price: 15,
      category: 'accessories',
      rating: 4.2,
    },
    {
      id: 3,
      name: 'TypeScript Tee',
      price: 29,
      category: 'clothes',
      rating: 4.7,
    },
    {
      id: 4,
      name: 'VSCode Stickers',
      price: 9,
      category: 'accessories',
      rating: 4.1,
    },
    { id: 5, name: 'Node Backpack', price: 89, category: 'gear', rating: 4.6 },
  ];

  /** Simulacija flaky endpointa (povremeno greška) */
  private flaky<T>(value: T, failRate = 0.2, ms = 400): Observable<T> {
    return timer(ms).pipe(
      switchMap(() =>
        Math.random() < failRate
          ? throwError(() => new Error('Random error'))
          : of(value)
      )
    );
  }

  /** Meta podaci (forkJoin) */
  loadMeta() {
    const categories$ = of(['all', 'clothes', 'accessories', 'gear']).pipe(
      delay(200)
    );
    const badges$ = of(['new', 'bestseller']).pipe(delay(200));

    return forkJoin({ categories: categories$, badges: badges$ }).pipe(
      retry({ count: 2, delay: 500 }),
      shareReplay({ bufferSize: 1, refCount: true }) // ***
    );
  }

  /** Svi proizvodi (keširamo) */
  loadAll(): Observable<Product[]> {
    return this.flaky(this.MOCK, 0.1, 350).pipe(
      retry({ count: 2, delay: 500 }),
      shareReplay({ bufferSize: 1, refCount: true })
    );
  }

  /** Detalj po ID (switchMap + keš iz loadAll) */
  getById(id: number): Observable<Product | undefined> {
    return this.loadAll().pipe(map((list) => list.find((p) => p.id === id)));
  }

  search(filters: Filters): Observable<Product[]> {
    const q = (filters.query || '').toLocaleLowerCase();

    return this.loadAll().pipe(
      map((list) =>
        list.filter(
          (p) =>
            (filters.category === 'all' || p.category === filters.category) &&
            (!filters.maxPrice || p.price <= filters.maxPrice) &&
            p.name.toLowerCase().includes(q)
        )
      )
    );
  }
}
