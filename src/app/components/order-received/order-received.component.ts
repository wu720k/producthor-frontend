import { Component } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Order } from '../../core/model';

@Component({
  standalone: true,
  selector: 'app-order-received',
  templateUrl: './order-received.component.html',
  styleUrls: ['./order-received.component.scss'],
  imports: [CommonModule, DatePipe, DecimalPipe]
})
export class OrderReceivedComponent {
  order?: Order;

  constructor(private router: Router) {
    const nav = this.router.getCurrentNavigation();
    this.order = nav?.extras?.state?.['order'];
    if (!this.order) {
      this.router.navigateByUrl('/store');
    }
  }
}
