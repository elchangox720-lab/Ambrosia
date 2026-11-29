import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast',
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <button class="toast" [class]="'toast ' + toast.type" type="button" (click)="toastService.dismiss(toast.id)">
          <span class="toast-dot"></span>
          <span>{{ toast.message }}</span>
        </button>
      }
    </div>
  `,
})
export class ToastComponent {
  readonly toastService = inject(ToastService);
}
