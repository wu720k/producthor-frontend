import { Component, OnInit } from '@angular/core';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  FormGroup,
  FormControl
} from '@angular/forms';
import { NgIf, NgFor, DatePipe, DecimalPipe } from '@angular/common';
import { UserService } from '../../service/user.service';
import { NotificationService } from '../../service/notification.service';
import { Order, User } from '../../core/model';
import { ShippingDataDto, UserDto } from '../../core/dto';
import { CartService } from '../../service/cart.service';
import { Router } from '@angular/router';

type ShippingForm = FormGroup<{
  postalCode: FormControl<string>;
  city: FormControl<string>;
  street: FormControl<string>;
  houseNumber: FormControl<string>;
  additionalInfo: FormControl<string>;
}>;

type ProfileForm = FormGroup<{
  name: FormControl<string>;
  includeShipping: FormControl<boolean>;
  shippingData: ShippingForm;
}>;

@Component({
  standalone: true,
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  imports: [ReactiveFormsModule, NgIf, NgFor, DatePipe, DecimalPipe]
})
export class ProfileComponent implements OnInit {
  loading = false;
  saving = false;
  user: User | null = null;
  orders: Order[] = [];

  form!: ProfileForm;

  get nameCtrl() { return this.form.controls.name; }
  get includeShippingCtrl() { return this.form.controls.includeShipping; }
  get ship() { return this.form.controls.shippingData.controls; }

  constructor(
    private fb: FormBuilder,
    private api: UserService,
    private notify: NotificationService,
    private cart: CartService,
    private router: Router
  ) {
    this.form = this.fb.nonNullable.group({
      name: [''],
      includeShipping: this.fb.nonNullable.control(false),
      shippingData: this.fb.nonNullable.group({
        postalCode: [''],
        city: [''],
        street: [''],
        houseNumber: [''],
        additionalInfo: ['']
      })
    });

    this.includeShippingCtrl.valueChanges.subscribe(checked => {
      const req = [Validators.required, Validators.minLength(1)];
      if (checked) {
        this.ship.postalCode.addValidators(req);
        this.ship.city.addValidators(req);
        this.ship.street.addValidators(req);
        this.ship.houseNumber.addValidators(req);

        this.form.controls.shippingData.enable({ emitEvent: false });
      } else {
        this.ship.postalCode.clearValidators();
        this.ship.city.clearValidators();
        this.ship.street.clearValidators();
        this.ship.houseNumber.clearValidators();

        this.form.controls.shippingData.disable({ emitEvent: false });
      }
      Object.values(this.form.controls.shippingData.controls).forEach(c => c.updateValueAndValidity({ emitEvent: false }));
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.loading = true;
    this.api.getMe().subscribe({
      next: (res) => {
        if (res.baseResponse?.code === 'OK' && res.user) {
          this.user = res.user;

          const hasShip = !!res.user.shippingData;

          this.form.patchValue({
            name: res.user.name ?? '',
            includeShipping: hasShip,
            shippingData: {
              postalCode: res.user.shippingData?.postalCode ?? '',
              city: res.user.shippingData?.city ?? '',
              street: res.user.shippingData?.street ?? '',
              houseNumber: res.user.shippingData?.houseNumber ?? '',
              additionalInfo: res.user.shippingData?.additionalInfo ?? ''
            }
          });

          if (hasShip) {
            this.form.controls.shippingData.enable({ emitEvent: false });
          } else {
            this.form.controls.shippingData.disable({ emitEvent: false });
          }

          const history = res.user.orderHistory ?? [];
          this.orders = [...history].sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        } else {
          this.notify.error(res.baseResponse?.message || 'Profil betöltése sikertelen');
        }
      },
      error: () => this.notify.error('Profil betöltése sikertelen'),
      complete: () => (this.loading = false)
    });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();

    const dto: UserDto = {
      name: v.name,
      shippingData: v.includeShipping
        ? ({
          postalCode: this.form.controls.shippingData.controls.postalCode.value,
          city: this.form.controls.shippingData.controls.city.value,
          street: this.form.controls.shippingData.controls.street.value,
          houseNumber: this.form.controls.shippingData.controls.houseNumber.value,
          additionalInfo: this.form.controls.shippingData.controls.additionalInfo.value
        } as ShippingDataDto)
        : null as any
    };

    this.saving = true;
    this.api.update(dto).subscribe({
      next: (res) => {
        if (res.code === 'OK') {
          this.notify.success('Profil frissítve');
          this.load();
        } else {
          this.notify.error(res.message || 'Mentés sikertelen');
        }
      },
      error: () => this.notify.error('Mentés sikertelen'),
      complete: () => (this.saving = false)
    });
  }

  reorder(order: Order) {
    if (!order || !order.items?.length) {
      this.notify.info('Ez a rendelés üres.');
      return;
    }

    this.cart.clear();
    for (const it of order.items) {
      const pid = it.product?.id;
      const qty = it.quantity ?? 0;
      if (pid && qty > 0) this.cart.add(pid, qty);
    }

    const ship = order.shippingData ?? null;

    this.router.navigateByUrl('/order', {
      state: {
        reorder: {
          shippingData: ship,
          shippingDataId: ship?.id ?? null
        }
      }
    });
  }

  lineTotal(qty: number, unit: number): number {
    return qty * unit;
  }
}
