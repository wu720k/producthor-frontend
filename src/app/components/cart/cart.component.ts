import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe, NgIf, NgFor } from '@angular/common';
import { Router } from '@angular/router';
import { forkJoin, map, of } from 'rxjs';
import { CartService } from '../../service/cart.service';
import { ProductService } from '../../service/product.service';
import { NotificationService } from '../../service/notification.service';
import { Product } from '../../core/model';
import { FormsModule } from '@angular/forms';

type CartViewItem = {
  product: Product;
  quantity: number;
  lineTotal: number;
};

@Component({
  standalone: true,
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.scss'],
  imports: [CommonModule, NgIf, NgFor, DecimalPipe, FormsModule]
})
export class CartComponent implements OnInit {
  loading = false;
  items: CartViewItem[] = [];

  constructor(
    private cart: CartService,
    private products: ProductService,
    private notify: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.buildView();
  }

  private buildView() {
    this.loading = true;
    const snapshot = this.cart.getSnapshot();

    if (!snapshot.items.length) {
      this.items = [];
      this.loading = false;
      return;
    }

    const calls = snapshot.items.map(ci =>
      this.products.getById(ci.productId).pipe(
        map(res => {
          if (res.baseResponse?.code !== 'OK' || !res.product) return null;
          const p = res.product;
          const price = Number(p.price as any) || 0;
          return <CartViewItem>{
            product: p,
            quantity: ci.quantity,
            lineTotal: price * ci.quantity
          };
        })
      )
    );

    forkJoin(calls).subscribe({
      next: (arr) => {
        this.items = (arr.filter(Boolean) as CartViewItem[]);
      },
      error: () => this.notify.error('Kosár betöltése sikertelen'),
      complete: () => (this.loading = false)
    });
  }

  changeQty(item: CartViewItem) {
    const q = Math.max(1, Math.floor(item.quantity || 1));
    this.cart.setQty(item.product.id, q);
    const price = Number(item.product.price as any) || 0;
    item.lineTotal = price * q;
    this.notify.info('Mennyiség frissítve');
  }

  remove(item: CartViewItem) {
    this.cart.remove(item.product.id);
    this.items = this.items.filter(i => i.product.id !== item.product.id);
    this.notify.info('Tétel eltávolítva a kosárból');
  }

  get isEmpty(): boolean {
    return this.items.length === 0;
  }

  get grandTotal(): number {
    return this.items.reduce((s, i) => s + i.lineTotal, 0);
  }

  continueShopping() { this.router.navigateByUrl('/store'); }
  goOrder() { this.router.navigateByUrl('/order'); }

  trackByProductId(_index: number, row: CartViewItem): number {
    return row.product?.id ?? _index;
  }
}
