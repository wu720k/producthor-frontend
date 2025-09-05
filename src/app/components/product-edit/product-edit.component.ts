import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
  FormArray
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Category, Product } from '../../core/model';
import { ProductService } from '../../service/product.service';
import { CategoryService } from '../../service/category.service';
import { FileService } from '../../service/file.service';
import { NotificationService } from '../../service/notification.service';
import { ProductDto } from '../../core/dto';


type SpecRow = FormGroup<{
  key: FormControl<string>;
  value: FormControl<string>;
}>;

type ProductForm = FormGroup<{
  name: FormControl<string>;
  description: FormControl<string>;
  price: FormControl<number | null>;
  imageUrl: FormControl<string | null>;
  categoryId: FormControl<number | null>;
  available: FormControl<boolean>;
  specs: FormArray<SpecRow>;
  specKey: FormControl<string>;
  specValue: FormControl<string>;
}>;

@Component({
  selector: 'app-product-edit',
  standalone: true,
  templateUrl: './product-edit.component.html',
  styleUrls: ['./product-edit.component.scss'],
  imports: [CommonModule, ReactiveFormsModule]
})
export class ProductEditComponent implements OnInit {

  form!: ProductForm;
  id: number | null = null;
  loading = false;
  saving = false;

  categories: Category[] = [];
  imagePreview: string | null = null;
  pendingFile: File | null = null;

  constructor(
    private fb: NonNullableFormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private products: ProductService,
    private cats: CategoryService,
    private files: FileService,
    private notify: NotificationService
  ) {
    this.form = this.fb.group({
      name: this.fb.control('', { validators: [Validators.required, Validators.minLength(2)] }),
      description: this.fb.control('', { validators: [Validators.required, Validators.minLength(2)] }),
      price: this.fb.control<number | null>(null, { validators: [Validators.required, Validators.min(0)] }),
      imageUrl: this.fb.control<string | null>(null),
      categoryId: this.fb.control<number | null>(null),
      available: this.fb.control(true),
      specs: this.fb.array<SpecRow>([]),
      specKey: this.fb.control(''),
      specValue: this.fb.control(''),
    });
  }

  get specsArr() { return this.form.controls.specs; }

  ngOnInit(): void {
    this.cats.getAllPublic().subscribe({
      next: (res) => { this.categories = res.categories ?? []; },
      error: () => this.notify.error('Kategóriák betöltése sikertelen')
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    this.id = idParam ? +idParam : null;

    if (this.id) {
      this.loading = true;
      this.products.getById(this.id).subscribe({
        next: (res) => {
          if (res.baseResponse?.code === 'OK' && res.product) {
            this.patchForm(res.product);
          } else {
            this.notify.error(res.baseResponse?.message || 'Termék nem található');
          }
        },
        error: () => this.notify.error('Betöltés sikertelen'),
        complete: () => (this.loading = false)
      });
    }
  }

  private patchForm(p: Product) {
    this.form.patchValue({
      name: p.name ?? '',
      description: p.description ?? '',
      price: p.price ?? null,
      imageUrl: p.imageUrl ?? null,
      categoryId: p.categoryId ?? null,
      available: p.available ?? true
    });

    this.imagePreview = p.imageUrl ?? null;

    this.specsArr.clear();
    const entries = Object.entries(p.specifications || {});
    for (const [k, v] of entries) {
      this.specsArr.push(this.newSpecRow(k, v));
    }
  }

  private newSpecRow(k: string = '', v: string = ''): SpecRow {
    return this.fb.group({
      key: this.fb.control(k),
      value: this.fb.control(v)
    });
  }

  addSpecFromInputs() {
    const k = this.form.controls.specKey.value?.trim();
    const v = this.form.controls.specValue.value?.trim();
    if (!k) return;
    this.specsArr.push(this.newSpecRow(k, v ?? ''));
    this.form.patchValue({ specKey: '', specValue: '' });
  }

  removeSpec(idx: number) {
    this.specsArr.removeAt(idx);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    this.pendingFile = file;

    const reader = new FileReader();
    reader.onload = e => (this.imagePreview = String(e.target?.result || ''));
    reader.readAsDataURL(file);
  }

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving = true;

    const proceed = (imageUrl: string | null) => {
      const dto: ProductDto = {
        name: this.form.controls.name.value,
        description: this.form.controls.description.value,
        price: Number(this.form.controls.price.value),
        imageUrl: imageUrl ?? this.form.controls.imageUrl.value ?? null,
        categoryId: this.form.controls.categoryId.value ?? null,
        available: this.form.controls.available.value ?? true,
        specifications: this.specRowsToMap()
      };

      const call$ = this.id ? this.products.update(this.id, dto) : this.products.create(dto);
      call$.subscribe({
        next: (res) => {
          if (res.code === 'OK') {
            this.notify.success(this.id ? 'Termék frissítve' : 'Termék létrehozva');
            this.router.navigateByUrl('/admin');
          } else {
            this.notify.error(res.message || 'Mentés sikertelen');
          }
        },
        error: () => this.notify.error('Mentés sikertelen'),
        complete: () => (this.saving = false)
      });
    };

    if (this.pendingFile) {
      this.files.upload(this.pendingFile).subscribe({
        next: (r) => proceed(r.url || null),
        error: () => { this.notify.error('Fájl feltöltés sikertelen'); this.saving = false; }
      });
    } else {
      proceed(null);
    }
  }

  private specRowsToMap(): Record<string,string> {
    const out: Record<string,string> = {};
    for (const row of this.specsArr.controls) {
      const k = row.controls.key.value?.trim();
      const v = row.controls.value.value ?? '';
      if (k) out[k] = v;
    }
    return out;
  }
}
