import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: 'PROVIDER' | 'PAYER' | 'ADMIN';
  organizationId: string;
  organizationName: string;
  npi: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'PROVIDER' | 'PAYER';
  organizationId?: string;
  npi?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = `${environment.apiUrl}/api/auth`;
  private readonly TOKEN_KEY = 'sc_access_token';
  private readonly REFRESH_KEY = 'sc_refresh_token';
  private readonly USER_KEY = 'sc_user';

  // Angular 17 signals for reactive state
  currentUser = signal<User | null>(this.loadStoredUser());
  isAuthenticated = signal<boolean>(!!this.getToken());

  constructor(private http: HttpClient, private router: Router) {}

  // ─── Login ───────────────────────────────────────────────

  login(credentials: LoginRequest): Observable<{ data: TokenResponse }> {
    return this.http.post<{ data: TokenResponse }>(`${this.API}/login`, credentials).pipe(
      tap(response => this.storeTokens(response.data))
    );
  }

  // ─── Register ────────────────────────────────────────────

  register(data: RegisterRequest): Observable<any> {
    return this.http.post(`${this.API}/register`, data);
  }

  // ─── Logout ──────────────────────────────────────────────

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
    this.router.navigate(['/auth/login']);
  }

  // ─── Token management ────────────────────────────────────

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_KEY);
  }

  refreshToken(): Observable<{ data: TokenResponse }> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.logout();
      return throwError(() => new Error('No refresh token'));
    }
    return this.http.post<{ data: TokenResponse }>(`${this.API}/refresh`, { refreshToken }).pipe(
      tap(response => this.storeTokens(response.data))
    );
  }

  private storeTokens(data: TokenResponse): void {
    localStorage.setItem(this.TOKEN_KEY, data.accessToken);
    localStorage.setItem(this.REFRESH_KEY, data.refreshToken);
    localStorage.setItem(this.USER_KEY, JSON.stringify(data.user));
    this.currentUser.set(data.user);
    this.isAuthenticated.set(true);
  }

  private loadStoredUser(): User | null {
    const stored = localStorage.getItem(this.USER_KEY);
    return stored ? JSON.parse(stored) : null;
  }

  // ─── Role checks ─────────────────────────────────────────

  isProvider(): boolean {
    return this.currentUser()?.role === 'PROVIDER';
  }

  isPayer(): boolean {
    return this.currentUser()?.role === 'PAYER';
  }

  isAdmin(): boolean {
    return this.currentUser()?.role === 'ADMIN';
  }

  getDashboardRoute(): string {
    const role = this.currentUser()?.role;
    if (role === 'PROVIDER') return '/provider/dashboard';
    if (role === 'PAYER') return '/payer/dashboard';
    if (role === 'ADMIN') return '/provider/dashboard';
    return '/auth/login';
  }
}
