import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Category } from '../../core/model';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { CategoryDto } from '../../core/dto';


type CategoryForm = FormGroup<{
  name: FormControl<string>;
  description: FormControl<string>;
}>;

@Component({
  selector: 'app-category',
  standalone: true,
  templateUrl: './category.component.html',
  styleUrls: ['./category.component.scss'],
  imports: [CommonModule, ReactiveFormsModule]
})
export class CategoryComponent implements OnInit {

  categories: Category[] = [];
  loading = false;

  form!: CategoryForm;

  constructor(
    private fb: NonNullableFormBuilder,
    private categoryService: CategoryService,
    private notify: NotificationService
  ) {
    this.form = this.fb.group({
      name: this.fb.control('', { validators: [Validators.required] }),
      description: this.fb.control('')
    });
  }

  ngOnInit(): void {
    this.load();
  }

  get nameCtrl() { return this.form.controls.name; }
  get descCtrl() { return this.form.controls.description; }

  private load(): void {
    this.loading = true;
    this.categoryService.getAllPublic().subscribe({
      next: (res) => {
        if (res.baseResponse?.code === 'OK') {
          this.categories = [...(res.categories ?? [])]
            .sort((a, b) => a.name.localeCompare(b.name));
        } else {
          this.notify.error(res.baseResponse?.message || 'Betöltés sikertelen');
        }
      },
      error: () => this.notify.error('Betöltés sikertelen'),
      complete: () => (this.loading = false)
    });
  }

  create(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const dto: CategoryDto = this.form.getRawValue();

    this.categoryService.create(dto).subscribe({
      next: (res) => {
        if (res.code === 'OK') {
          this.notify.success('Kategória létrehozva');
          this.form.reset({ name: '', description: '' });
          this.load();
        } else {
          this.notify.error(res.message || 'Létrehozás sikertelen');
        }
      },
      error: () => this.notify.error('Létrehozás sikertelen')
    });
  }

  delete(id: number): void {
    if (!confirm('Biztosan törlöd a kategóriát?')) return;

    this.categoryService.delete(id).subscribe({
      next: (res) => {
        if (res.code === 'OK') {
          this.notify.success('Kategória törölve');
          this.load();
        } else {
          this.notify.error(res.message || 'Törlés sikertelen');
        }
      },
      error: () => this.notify.error('Törlés sikertelen')
    });
  }

  trackById(_i: number, c: Category) { return c.id; }
}
