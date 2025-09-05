import { Injectable } from '@angular/core';

const TOKEN_KEY = 'auth_token';
const ADMIN_KEY = 'auth_is_admin'; 

@Injectable({ providedIn: 'root' })
export class TokenService {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  set(token: string, isAdmin: boolean) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ADMIN_KEY, String(!!isAdmin));
  }

  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.get();
  }

  isAdmin(): boolean {
    return localStorage.getItem(ADMIN_KEY) === 'true';
  }
}
