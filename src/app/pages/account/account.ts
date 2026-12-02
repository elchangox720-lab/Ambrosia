import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-account',
  imports: [RouterLink],
  templateUrl: './account.html',
  styleUrl: './account.css',
})
export class Account {
  protected readonly auth = inject(AuthService);
  protected readonly initial = computed(() => {
    const name = this.auth.user()?.name?.trim();
    return (name?.charAt(0) || 'A').toUpperCase();
  });

  protected logout() {
    this.auth.logout('/');
  }
}
