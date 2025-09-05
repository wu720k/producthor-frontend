import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe, NgIf, NgFor } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap, finalize } from 'rxjs/operators';
import { FormsModule } from '@angular/forms';
import { Product, Category } from '../../core/model';
import { ProductService } from '../../service/product.service';
import { CategoryService } from '../../service/category.service';
import { CartService } from '../../service/cart.service';
import { NotificationService } from '../../service/notification.service';

@Component({
  standalone: true,
  selector: 'app-product',
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.scss'],
  imports: [CommonModule, NgIf, NgFor, DecimalPipe, FormsModule, RouterLink]
})
export class ProductComponent implements OnInit {
  loading = false;
  product: Product | null = null;
  categoryName = '—';
  specs: Array<{ key: string; value: string }> = [];
  qty = 1;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: ProductService,
    private cats: CategoryService,
    private cart: CartService,
    private notify: NotificationService
  ) {}

  ngOnInit(): void {
    this.loading = true;

    const idStr = this.route.snapshot.paramMap.get('id');
    const id = Number(idStr);
    if (!id || Number.isNaN(id)) {
      this.notify.error('Hibás termék azonosító');
      this.loading = false;
      return;
    }

    this.api.getById(id)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          if (res.baseResponse?.code !== 'OK' || !res.product) {
            this.notify.error(res.baseResponse?.message || 'Termék nem található');
            return;
          }

          this.product = res.product;

          const catId = this.product.categoryId ?? null;
          this.cats.getAllPublic().subscribe({
            next: (cres) => {
              if (cres.baseResponse?.code === 'OK') {
                const found = (cres.categories ?? []).find((c: Category) => c.id === catId);
                this.categoryName = found?.name ?? '—';
              }
            }
          });

          const map = this.product.specifications || {};
          this.specs = Object.entries(map).map(([key, value]) => ({ key, value }));
        },
        error: () => {
          this.notify.error('Termék betöltése sikertelen');
        }
      });
  }

  addToCart(): void {
    if (!this.product) return;
    const n = Math.max(1, Math.floor(this.qty || 1));
    this.cart.add(this.product.id, n);
    this.notify.success('Hozzáadva a kosárhoz');
  }

  get isAvailable(): boolean {
    return !!this.product?.available;
  }
}
