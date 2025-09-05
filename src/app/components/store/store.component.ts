import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe, NgIf, NgFor } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Product, Category } from '../../core/model';
import { ProductService } from '../../service/product.service';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { CartService } from '../../service/cart.service';
import { FormsModule } from '@angular/forms';

@Component({
  standalone: true,
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrls: ['./store.component.scss'],
  imports: [FormsModule, CommonModule, RouterLink, DecimalPipe, NgIf, NgFor]
})
export class StoreComponent implements OnInit {
  loading = false;

  products: Product[] = [];
  categories: Category[] = [];
  catNameById = new Map<number, string>();

  nameFilter = '';
  selectedCategory: number | 'none' = 'none';
  onlyAvailable = false;

  pageSize = 8;
  page = 1;

  constructor(
    private api: ProductService,
    private cats: CategoryService,
    private notify: NotificationService,
    private cart: CartService,
    private router: Router
  ) {}

  ngOnInit(): void { this.loadAll(); }

  private loadAll() {
    this.loading = true;
    this.cats.getAllPublic().subscribe({
      next: (cres) => {
        if (cres.baseResponse?.code === 'OK') {
          this.categories = cres.categories ?? [];
          this.catNameById = new Map(this.categories.map(c => [c.id, c.name]));
        }
        this.api.getAll().subscribe({
          next: (res) => {
            if (res.baseResponse?.code === 'OK') {
              this.products = res.products ?? [];
              this.page = 1;
            } else {
              this.notify.error(res.baseResponse?.message || 'Termékek betöltése sikertelen');
            }
          },
          error: () => this.notify.error('Termékek betöltése sikertelen'),
          complete: () => (this.loading = false)
        });
      },
      error: () => { this.notify.error('Kategóriák betöltése sikertelen'); this.loading = false; }
    });
  }

  get filtered(): Product[] {
    let list = this.products;
    if (this.nameFilter.trim()) {
      const q = this.nameFilter.toLowerCase();
      list = list.filter(p => (p.name || '').toLowerCase().includes(q));
    }
    if (this.selectedCategory !== 'none') {
      list = list.filter(p => p.categoryId === this.selectedCategory);
    }
    if (this.onlyAvailable) {
      list = list.filter(p => p.available !== false);
    }
    return list;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filtered.length / this.pageSize));
  }

  get pageItems(): Product[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }

  goTo(page: number) { if (page >= 1 && page <= this.totalPages) this.page = page; }
  prev() { this.goTo(this.page - 1); }
  next() { this.goTo(this.page + 1); }

  catName(id?: number | null): string {
    if (id == null) return '—';
    return this.catNameById.get(id) ?? '—';
  }

  viewProduct(p: Product) { this.router.navigate(['/product', p.id]); }

  addToCart(p: Product) {
    this.cart.add(p.id!, 1);
    this.notify.success('A termék bekerült a kosárba');
  }

  trackById(_i: number, p: Product) { return p.id; }
}
