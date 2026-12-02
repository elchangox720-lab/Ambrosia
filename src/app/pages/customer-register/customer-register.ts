import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { getApiError } from '../../core/error.util';

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmation = control.get('confirmPassword')?.value;

  return password === confirmation ? null : { mismatch: true };
}

@Component({
  selector: 'app-customer-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './customer-register.html',
  styleUrl: '../login/login.css',
})
export class CustomerRegister {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.maxLength(40)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatch },
  );
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly year = new Date().getFullYear();

  protected fieldError(
    control: 'name' | 'email' | 'phone' | 'password' | 'confirmPassword',
  ) {
    const field = this.form.controls[control];

    if (
      control === 'confirmPassword' &&
      field.touched &&
      this.form.hasError('mismatch')
    ) {
      return 'Las contraseñas no coinciden';
    }

    if (!field.touched || field.valid) return '';

    if (field.hasError('required')) return 'Este campo es obligatorio';

    if (control === 'name' && field.hasError('minlength')) {
      return 'El nombre debe tener al menos 2 caracteres';
    }

    if (control === 'name' && field.hasError('maxlength')) {
      return 'El nombre no puede superar los 80 caracteres';
    }

    if (control === 'email' && field.hasError('email')) {
      return 'Escribe un correo válido';
    }

    if (control === 'phone' && field.hasError('maxlength')) {
      return 'El teléfono no puede superar los 40 caracteres';
    }

    if (control === 'password' && field.hasError('minlength')) {
      return 'La contraseña debe tener al menos 8 caracteres';
    }

    if (control === 'password' && field.hasError('maxlength')) {
      return 'La contraseña no puede superar los 128 caracteres';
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
    const { name, email, phone, password } = this.form.getRawValue();

    this.auth
      .registerCustomer({ name, email, phone, password })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.router.navigateByUrl('/cuenta'),
        error: (error) => this.error.set(getApiError(error)),
      });
  }
}
