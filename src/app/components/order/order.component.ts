import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService } from '../../service/cart.service';
import { ProductService } from '../../service/product.service';
import { UserService } from '../../service/user.service';
import { NotificationService } from '../../service/notification.service';
import { TokenService } from '../../service/auth/token.service';
import { OrderService } from '../../service/order.service';
import { Cart, Product, ShippingData, OrderItem, Order, Category } from '../../core/model';
import { OrderDto, OrderItemDto, ShippingDataDto } from '../../core/dto';
import { CategoryService } from '../../service/category.service';

type ShippingForm = FormGroup<{
    postalCode: FormControl<string>;
    city: FormControl<string>;
    street: FormControl<string>;
    houseNumber: FormControl<string>;
    additionalInfo: FormControl<string>;
}>;

type OrderForm = FormGroup<{
    useMyShipping: FormControl<boolean>;
    shippingData: ShippingForm;
}>;

type Row = { product: Product; quantity: number; lineTotal: number };

@Component({
    standalone: true,
    selector: 'app-order',
    templateUrl: './order.component.html',
    styleUrls: ['./order.component.scss'],
    imports: [CommonModule, ReactiveFormsModule, DecimalPipe]
})
export class OrderComponent implements OnInit {

    loading = false;
    placing = false;

    rows: Row[] = [];
    total = 0;

    categories: Category[] = [];
    catNameById = new Map<number, string>();

    meShipping?: ShippingData | null;
    meShippingId?: number | null;

    form!: OrderForm;

    get includeMyCtrl() { return this.form.controls.useMyShipping; }
    get ship() { return this.form.controls.shippingData.controls; }

    constructor(
        private fb: FormBuilder,
        private cart: CartService,
        private products: ProductService,
        private users: UserService,
        private token: TokenService,
        private orderApi: OrderService,
        private notify: NotificationService,
        private router: Router,
        private cats: CategoryService
    ) {
        this.form = this.fb.nonNullable.group({
            useMyShipping: this.fb.nonNullable.control(false),
            shippingData: this.fb.nonNullable.group({
                postalCode: ['', Validators.required],
                city: ['', Validators.required],
                street: ['', Validators.required],
                houseNumber: ['', Validators.required],
                additionalInfo: ['']
            })
        });

        this.includeMyCtrl.valueChanges.subscribe(checked => {
            if (checked) {
                if (this.meShipping) {
                    this.form.controls.shippingData.patchValue({
                        postalCode: this.meShipping.postalCode ?? '',
                        city: this.meShipping.city ?? '',
                        street: this.meShipping.street ?? '',
                        houseNumber: this.meShipping.houseNumber ?? '',
                        additionalInfo: this.meShipping.additionalInfo ?? ''
                    }, { emitEvent: false });
                }
                this.form.controls.shippingData.disable({ emitEvent: false });
            } else {
                this.form.controls.shippingData.patchValue({
                    postalCode: '',
                    city: '',
                    street: '',
                    houseNumber: '',
                    additionalInfo: ''
                }, { emitEvent: false });
                this.form.controls.shippingData.enable({ emitEvent: false });
            }
        });
    }

    ngOnInit(): void {
        const state = (this.router.getCurrentNavigation()?.extras?.state ?? history.state) as any | undefined;
        const reorderShip = state?.reorder?.shippingData as
            | { id?: number; postalCode?: string; city?: string; street?: string; houseNumber?: string; additionalInfo?: string }
            | undefined;

        if (reorderShip) {
            this.includeMyCtrl.setValue(false, { emitEvent: false });
            this.form.controls.shippingData.enable({ emitEvent: false });

            this.form.controls.shippingData.patchValue({
                postalCode: reorderShip.postalCode ?? '',
                city: reorderShip.city ?? '',
                street: reorderShip.street ?? '',
                houseNumber: reorderShip.houseNumber ?? '',
                additionalInfo: reorderShip.additionalInfo ?? ''
            }, { emitEvent: false });

            Object.values(this.form.controls.shippingData.controls)
                .forEach(c => c.updateValueAndValidity({ emitEvent: false }));
        }

        this.loadCategories();
        this.load();
    }

    private loadCategories() {
        this.cats.getAllPublic().subscribe({
            next: (res) => {
                if (res.baseResponse?.code === 'OK') {
                    this.categories = res.categories ?? [];
                    this.catNameById = new Map(this.categories.map(c => [c.id, c.name]));
                }
            }
        });
    }

    catName(id?: number | null): string {
        if (!id) return '—';
        return this.catNameById.get(id) ?? '—';
    }

    private load() {
        this.loading = true;

        const cart = this.cart.getCart();
        const ids = [...new Set(cart.items.map(i => i.productId))];

        const rowsTmp: Row[] = [];
        let fetched = 0;

        if (ids.length === 0) {
            this.rows = [];
            this.total = 0;
            this.loading = false;
        } else {
            ids.forEach(id => {
                this.products.getById(id).subscribe({
                    next: (resp) => {
                        const prod = resp.product!;
                        const qty = cart.items.find(i => i.productId === id)?.quantity ?? 0;
                        const line = Number(prod.price) * qty;
                        rowsTmp.push({ product: prod, quantity: qty, lineTotal: line });
                    },
                    error: () => {

                    },
                    complete: () => {
                        fetched++;
                        if (fetched === ids.length) {
                            this.rows = cart.items
                                .map(ci => rowsTmp.find(r => r.product.id === ci.productId))
                                .filter((x): x is Row => !!x);

                            this.total = this.rows.reduce((s, r) => s + r.lineTotal, 0);

                            if (this.token.isLoggedIn()) {
                                this.users.getMe().subscribe({
                                    next: (meResp) => {
                                        const u = meResp.user;
                                        if (u?.shippingData?.id) {
                                            this.meShipping = u.shippingData;
                                            this.meShippingId = u.shippingData.id;
                                        } else {
                                            this.meShipping = null;
                                            this.meShippingId = null;
                                        }
                                    },
                                    complete: () => (this.loading = false),
                                    error: () => (this.loading = false)
                                });
                            } else {
                                this.loading = false;
                            }
                        }
                    }
                });
            });
        }
    }

    placeOrder() {
        if (this.rows.length === 0) {
            this.notify.info('A kosarad üres.');
            return;
        }

        if (!this.includeMyCtrl.value) {
            this.form.markAllAsTouched();
            if (this.form.invalid) return;
        }

        const items: OrderItemDto[] = this.rows.map(r => ({
            productId: r.product.id,
            quantity: r.quantity
        }));

        const dto: OrderDto = { items, shippingDataId: undefined, shippingData: undefined };

        if (this.includeMyCtrl.value && this.meShippingId) {
            dto.shippingDataId = this.meShippingId;
            dto.shippingData = null as any;
        } else {
            const v = this.form.controls.shippingData.getRawValue();
            const ship: ShippingDataDto = {
                postalCode: v.postalCode,
                city: v.city,
                street: v.street,
                houseNumber: v.houseNumber,
                additionalInfo: v.additionalInfo
            };
            dto.shippingData = ship;
            dto.shippingDataId = null as any;
        }

        this.placing = true;
        this.orderApi.create(dto).subscribe({
            next: (res) => {
                if (res.baseResponse?.code === 'OK' && res.order) {
                    this.cart.clear();
                    this.notify.success('Rendelés leadva');

                    this.router.navigateByUrl('/order-received', { state: { order: res.order } });
                } else {
                    this.notify.error(res.baseResponse?.message || 'Rendelés sikertelen');
                }
            },
            error: () => this.notify.error('Rendelés sikertelen'),
            complete: () => (this.placing = false)
        });
    }
}
