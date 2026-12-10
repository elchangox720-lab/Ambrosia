import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { getApiError } from '../../core/error.util';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly year = new Date().getFullYear();

  protected emailError() {
    const control = this.form.controls.email;

    if (!control.touched || control.valid) return '';

    if (control.hasError('required')) return 'El correo es obligatorio';
    if (control.hasError('email')) return 'Escribe un correo válido';

    return '';
  }

  protected passwordError() {
    const control = this.form.controls.password;

    if (!control.touched || control.valid) return '';

    if (control.hasError('required')) return 'La contraseña es obligatoria';
    if (control.hasError('minlength')) {
      return 'La contraseña debe tener al menos 8 caracteres';
    }

    return '';
  }

  protected submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();

    this.auth
      .login(email, password)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          if (this.auth.isAdmin()) {
            this.router.navigateByUrl('/admin');
            return;
          }

          const requested = this.route.snapshot.queryParamMap.get('returnUrl');
          const target =
            requested && requested.startsWith('/') && !requested.startsWith('/admin')
              ? requested
              : '/cuenta';

          this.router.navigateByUrl(target);
        },
        error: (error) => this.error.set(getApiError(error)),
      });
  }
}
