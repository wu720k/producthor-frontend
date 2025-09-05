import { Component } from '@angular/core';
import {
    ReactiveFormsModule,
    FormBuilder,
    Validators,
    FormGroup,
    FormControl,
    ValidationErrors,
    AbstractControl
} from '@angular/forms';
import { NgIf } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth/auth.service';
import { finalize } from 'rxjs/operators';
import { NotificationService } from '../../service/notification.service';

type RegisterForm = FormGroup<{
    username: FormControl<string>;
    password: FormControl<string>;
    confirmPassword: FormControl<string>;
}>;


function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    if (!password || !confirm) return null;
    return password === confirm ? null : { passwordMismatch: true };
}

@Component({
    standalone: true,
    selector: 'app-register',
    templateUrl: './register.component.html',
    styleUrls: ['./register.component.scss'],
    imports: [ReactiveFormsModule, NgIf, RouterLink]
})
export class RegisterComponent {
    loading = false;
    serverError: string | null = null;

    form!: RegisterForm;

    get usernameCtrl() { return this.form.controls.username; }
    get passwordCtrl() { return this.form.controls.password; }
    get confirmPasswordCtrl() { return this.form.controls.confirmPassword; }

    get passwordMismatch(): boolean {
        return !!this.form.errors?.['passwordMismatch'] &&
            (this.passwordCtrl.touched || this.confirmPasswordCtrl.touched);
    }

    constructor(
        private fb: FormBuilder,
        private auth: AuthService,
        private router: Router,
        private notify: NotificationService
    ) {
        this.form = this.fb.nonNullable.group(
            {
                username: ['', [Validators.required, Validators.minLength(3)]],
                password: ['', [Validators.required, Validators.minLength(6)]],
                confirmPassword: ['', [Validators.required, Validators.minLength(6)]],
            },
            { validators: passwordMatchValidator }
        );
    }

    submit() {
        this.serverError = null;

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const { username, password } = this.form.getRawValue();
        this.loading = true;

        this.auth.register({ username, password })
            .pipe(finalize(() => (this.loading = false)))
            .subscribe({
                next: (res) => {
                    if (res?.code === 'OK') {
                        this.notify.success('Regisztráció sikeres. Jelentkezz be!');
                        this.router.navigateByUrl('/login');
                    } else {
                        const msg = res?.message || 'Regisztráció sikertelen';
                        this.notify.error(msg);
                        this.serverError = msg;
                    }
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Regisztráció sikertelen';
                    this.notify.error(msg);
                    this.serverError = msg;
                },
                complete: () => (this.loading = false)
            });
    }
}
