import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Cart } from '../core/model';

const CART_KEY = 'cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private totalQtySubject = new BehaviorSubject<number>(0);
  totalQty$ = this.totalQtySubject.asObservable();

  constructor() {
    this.recalcTotal();
  }

  private read(): Cart {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return { items: [] };
    try { return JSON.parse(raw) as Cart; } catch { return { items: [] }; }
  }

  private write(cart: Cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    this.recalcTotal();
  }

  private recalcTotal() {
    const cart = this.read();
    const total = cart.items.reduce((s, it) => s + (it.quantity || 0), 0);
    this.totalQtySubject.next(total);
  }


  getCart(): Cart { return this.read(); }
  getSnapshot(): Cart { return this.read(); }


  add(productId: number, qty = 1) {
    const cart = this.read();
    const found = cart.items.find(i => i.productId === productId);
    if (found) found.quantity += qty;
    else cart.items.push({ productId, quantity: qty });
    this.write(cart);
  }


  setQty(productId: number, qty: number) {
    const q = Math.max(0, Math.floor(qty || 0));
    const cart = this.read();
    const idx = cart.items.findIndex(i => i.productId === productId);
    if (idx === -1 && q > 0) {
      cart.items.push({ productId, quantity: q });
    } else if (idx !== -1) {
      if (q <= 0) cart.items.splice(idx, 1);
      else cart.items[idx].quantity = q;
    }
    this.write(cart);
  }


  remove(productId: number) {
    const cart = this.read();
    const next = { items: cart.items.filter(i => i.productId !== productId) };
    this.write(next);
  }


  clear() { this.write({ items: [] }); }
}
