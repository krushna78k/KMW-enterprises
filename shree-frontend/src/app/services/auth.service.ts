import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export type LoginRole = 'Admin' | 'Manager';

export interface AuthUser {
  role: LoginRole;
  username: string;
  displayName: string;
  loggedInAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiUrl = 'http://localhost:5239/api/auth/login';
  private readonly storageKey = 'shree_auth_user';

  readonly currentUser = signal<AuthUser | null>(this.loadStoredUser());

  login(role: LoginRole, username: string, password: string): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(this.apiUrl, { role, username, password })
      .pipe(
        tap((user) => {
          this.currentUser.set(user);
          if (isPlatformBrowser(this.platformId)) {
            localStorage.setItem(this.storageKey, JSON.stringify(user));
          }
        })
      );
  }

  logout(): void {
    this.currentUser.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.storageKey);
    }
  }

  private loadStoredUser(): AuthUser | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}
