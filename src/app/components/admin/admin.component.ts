import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Category, Product } from '../../core/model';
import { ProductService } from '../../service/product.service';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';

@Component({
  standalone: true,
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.scss'],
  imports: [CommonModule, RouterLink, DecimalPipe]
})
export class AdminComponent implements OnInit {
  loading = false;

  products: Product[] = [];
  categories: Category[] = [];
  catNameById = new Map<number, string>();

  pageSize = 8;
  page = 1;

  constructor(
    private api: ProductService,
    private cats: CategoryService,
    private notify: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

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
      error: () => {
        this.notify.error('Kategóriák betöltése sikertelen');
        this.loading = false;
      }
    });
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.products.length / this.pageSize));
  }

  get pageItems(): Product[] {
    const start = (this.page - 1) * this.pageSize;
    return this.products.slice(start, start + this.pageSize);
  }

  addProduct() {
    this.router.navigateByUrl('/product-edit/new');
  }

  goCategories() {
    this.router.navigateByUrl('/category');
  }

  editProduct(p: Product) {
    this.router.navigate(['/product-edit/' + p.id]);
  }

  goTo(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.page = page;
  }

  prev() { this.goTo(this.page - 1); }
  next() { this.goTo(this.page + 1); }

  catName(id?: number | null): string {
    if (id == null) return '—';
    return this.catNameById.get(id) ?? '—';
  }

  trackById(_i: number, p: Product) { return p.id; }
}
