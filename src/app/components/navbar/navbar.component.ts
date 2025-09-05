import { Component } from '@angular/core';
import { RouterLink, Router } from '@angular/router';

import { AsyncPipe, NgIf } from '@angular/common';
import { TokenService } from '../../service/auth/token.service';
import { NotificationService } from '../../service/notification.service';
import { CartService } from '../../service/cart.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, AsyncPipe, NgIf],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent {

  cartQty$: Observable<number>;

  constructor(
    public token: TokenService,
    private router: Router,
    private notify: NotificationService,
    private cart: CartService
  ) { 
    this.cartQty$ = this.cart.totalQty$;
  }


  logout() {
    this.token.clear();
    this.notify.info('Kijelentkeztél');
    this.router.navigateByUrl('/');
  }
}
