import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { getApiError } from '../../core/error.util';

@Component({
  selector: 'app-customer-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './customer-login.html',
  styleUrl: '../login/login.css',
})
export class CustomerLogin {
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

  protected fieldError(control: 'email' | 'password') {
    const field = this.form.controls[control];

    if (!field.touched || field.valid) return '';

    if (field.hasError('required')) {
      return control === 'email'
        ? 'El correo es obligatorio'
        : 'La contraseña es obligatoria';
    }

    if (control === 'email' && field.hasError('email')) {
      return 'Escribe un correo válido';
    }

    if (control === 'password' && field.hasError('minlength')) {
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
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/cuenta';

    this.auth
      .login(email, password, 'customer')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.router.navigateByUrl(returnUrl),
        error: (error) => this.error.set(getApiError(error)),
      });
  }
}
