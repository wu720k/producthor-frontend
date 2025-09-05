import { Component } from '@angular/core';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  FormGroup,
  FormControl
} from '@angular/forms';
import { NgIf } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth/auth.service';
import { TokenService } from '../../service/auth/token.service';
import { finalize } from 'rxjs/operators';
import { NotificationService } from '../../service/notification.service';


type LoginForm = FormGroup<{
  username: FormControl<string>;
  password: FormControl<string>;
}>;

@Component({
  standalone: true,
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [ReactiveFormsModule, NgIf, RouterLink],
})
export class LoginComponent {
  loading = false;
  serverError: string | null = null;

  form!: LoginForm;



  get usernameCtrl() { return this.form.controls.username; }
  get passwordCtrl() { return this.form.controls.password; }

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private token: TokenService,
    private router: Router,
    private notify: NotificationService
  ) {
    this.form = this.fb.nonNullable.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(3)]],
    });
  }

  submit() {
    this.serverError = null;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, password } = this.form.getRawValue();
    this.loading = true;

    this.auth.login({ username, password })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          const code = res?.baseResponse?.code;
          if (code === 'OK' && res.token) {
            this.token.set(res.token, !!res.isAdmin);
            this.notify.success('Bejelentkezés sikeres');
            this.router.navigateByUrl(res.isAdmin ? '/admin' : '/profile');
          } else {
            const msg = res?.baseResponse?.message || 'Hibás bejelentkezési adatok';
            this.notify.error(msg);
            this.serverError = msg;
          }
        },
        error: (err) => {
          const msg = err?.error?.baseResponse?.message || 'Bejelentkezés sikertelen';
          this.notify.error(msg);
          this.serverError = msg;
        },
      });
  }
}
