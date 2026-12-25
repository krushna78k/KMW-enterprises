import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService, LoginRole } from './services/auth.service';
import { Sidebar } from './sidebar/sidebar';

@Component({
  imports: [RouterOutlet, Sidebar, FormsModule],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly title = signal('KAMBLE MENS WEAR');
  protected readonly currentUser = this.authService.currentUser;
  protected readonly isUserMenuOpen = signal<boolean>(false);
  protected readonly loginRole = signal<LoginRole>('Admin');
  protected readonly isLoggingIn = signal<boolean>(false);
  protected readonly loginError = signal<string | null>(null);
  protected loginUsername = 'admin';
  protected loginPassword = '';

  protected toggleUserMenu(): void {
    this.isUserMenuOpen.update((open) => !open);
  }

  protected onLoginRoleChange(role: LoginRole): void {
    this.loginRole.set(role);
    this.loginUsername = role === 'Admin' ? 'admin' : 'manager';
    this.loginPassword = '';
    this.loginError.set(null);
  }

  protected submitLogin(): void {
    const username = this.loginUsername.trim();
    const password = this.loginPassword;
    const role = this.loginRole();

    if (!username || !password) {
      this.loginError.set('कृपया युजरनेम आणि पासवर्ड भरा.');
      return;
    }

    this.isLoggingIn.set(true);
    this.loginError.set(null);

    this.authService.login(role, username, password).subscribe({
      next: () => {
        this.isLoggingIn.set(false);
        this.isUserMenuOpen.set(false);
        this.router.navigate(['/']);
      },
      error: (err) => {
        console.error('Login error:', err);
        if (err?.status === 0) {
          this.loginError.set('बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239).');
        } else if (typeof err?.error === 'string' && err.error.trim()) {
          this.loginError.set(err.error);
        } else {
          this.loginError.set('अवैध युजरनेम किंवा पासवर्ड.');
        }
        this.isLoggingIn.set(false);
      },
    });
  }

  protected logout(): void {
    this.authService.logout();
    this.isUserMenuOpen.set(false);
    this.loginPassword = '';
    this.loginError.set(null);
    this.router.navigate(['/']);
  }
}
