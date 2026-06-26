import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';
import { WebSocketService } from '../../core/services/websocket.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatProgressSpinnerModule, MatIconModule
  ],
  template: `
    <div class="login-page">
      <div class="animated-bg"></div>

      <div class="login-container">
        <div class="brand">
          <div class="brand-icon">
            <mat-icon class="brand-mat-icon">medical_services</mat-icon>
          </div>
          <h1 class="brand-name">SyncCare</h1>
          <p class="brand-tagline">Smart Healthcare Connector Platform</p>
        </div>

        <div class="login-card glass-elevated">
          <h2 class="card-title">Welcome back</h2>
          <p class="card-subtitle">Sign in to your account to continue</p>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="login-form">
            <mat-form-field class="full-width">
              <mat-label>Email Address</mat-label>
              <input matInput type="email" formControlName="email"
                     placeholder="you@organization.com" id="login-email">
              <mat-icon matSuffix>email</mat-icon>
              @if (loginForm.get('email')?.hasError('required') && loginForm.get('email')?.touched) {
                <mat-error>Email is required</mat-error>
              }
              @if (loginForm.get('email')?.hasError('email')) {
                <mat-error>Please enter a valid email</mat-error>
              }
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>Password</mat-label>
              <input matInput [type]="showPassword() ? 'text' : 'password'"
                     formControlName="password" placeholder="••••••••" id="login-password">
              <button mat-icon-button matSuffix type="button"
                      (click)="showPassword.set(!showPassword())">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (loginForm.get('password')?.hasError('required') && loginForm.get('password')?.touched) {
                <mat-error>Password is required</mat-error>
              }
            </mat-form-field>

            @if (errorMessage()) {
              <div class="error-alert">
                <mat-icon>error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <button mat-raised-button class="submit-btn" type="submit"
                    id="login-submit-btn"
                    [disabled]="loginForm.invalid || isLoading()">
              @if (isLoading()) {
                <mat-spinner diameter="20" class="btn-spinner"></mat-spinner>
                <span>Signing in...</span>
              } @else {
                <mat-icon>login</mat-icon>
                <span>Sign In</span>
              }
            </button>
          </form>

          <div class="card-footer">
            <p>Don't have an account?
              <a routerLink="/auth/register" class="link">Create account</a>
            </p>
          </div>
          <div class="demo-creds">
            <p class="demo-title">Demo Logins</p>
            <div class="demo-list">
              @for (account of demoAccounts; track account.type) {
                <div class="demo-account">
                  <div class="demo-account__icon">
                    <mat-icon>{{ account.icon }}</mat-icon>
                  </div>
                  <div class="demo-account__details">
                    <span class="demo-account__role">{{ account.label }}</span>
                    <span class="demo-account__email">{{ account.email }}</span>
                    <span class="demo-account__password">{{ account.password }}</span>
                  </div>
                  <div class="demo-account__actions">
                    <button type="button" class="demo-icon-btn" (click)="fillDemo(account.type)" [attr.aria-label]="'Use ' + account.label + ' credentials'">
                      <mat-icon>content_paste</mat-icon>
                    </button>
                    <button type="button" class="demo-icon-btn demo-icon-btn--primary" (click)="loginAsDemo(account.type)" [attr.aria-label]="'Sign in as ' + account.label">
                      <mat-icon>login</mat-icon>
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow-y: auto;
      padding: 32px 16px;
    }

    .login-container {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 460px;
      padding: 24px 16px;
    }

    .brand {
      text-align: center;
      margin-bottom: 32px;
    }

    .brand-icon {
      width: 72px; height: 72px;
      background: var(--sc-gradient-primary);
      border-radius: 20px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 16px;
      box-shadow: var(--sc-shadow-glow);
    }

    .brand-mat-icon {
      font-size: 36px !important;
      width: 36px !important;
      height: 36px !important;
      color: white;
    }

    .brand-name {
      font-size: 2rem;
      font-weight: 800;
      background: var(--sc-gradient-primary);
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 4px;
    }

    .brand-tagline {
      color: var(--sc-text-secondary);
      font-size: 14px;
    }

    .login-card {
      padding: 40px 36px;
    }

    .card-title {
      font-size: 1.5rem;
      font-weight: 700;
      margin-bottom: 8px;
    }

    .card-subtitle {
      color: var(--sc-text-secondary);
      font-size: 14px;
      margin-bottom: 32px;
    }

    .login-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .full-width { width: 100%; }

    .error-alert {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      background: rgba(255, 23, 68, 0.1);
      border: 1px solid rgba(255, 23, 68, 0.3);
      border-radius: 8px;
      color: var(--sc-error);
      font-size: 14px;
    }

    .submit-btn {
      width: 100%;
      height: 48px;
      background: var(--sc-gradient-primary) !important;
      border-radius: 10px !important;
      font-size: 15px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 8px;
      color: white !important;
      transition: all 0.3s ease !important;

      &:hover:not([disabled]) {
        transform: translateY(-2px);
        box-shadow: var(--sc-shadow-glow) !important;
      }
    }

    .btn-spinner { display: inline-block; }

    .card-footer {
      text-align: center;
      margin-top: 24px;
      color: var(--sc-text-secondary);
      font-size: 14px;
    }

    .link {
      color: var(--sc-primary-400);
      text-decoration: none;
      font-weight: 600;
      &:hover { text-decoration: underline; }
    }

    .demo-creds {
      margin-top: 24px;
      padding-top: 20px;
      border-top: 1px solid var(--sc-border);
    }

    .demo-title {
      font-size: 12px;
      color: var(--sc-text-disabled);
      text-align: center;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-bottom: 12px;
    }

    .demo-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .demo-account {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      padding: 10px;
      background: var(--sc-surface-2);
      border: 1px solid var(--sc-border);
      border-radius: 8px;
    }

    .demo-account__icon {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: rgba(0, 150, 136, 0.14);
      color: var(--sc-primary-400);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
    }

    .demo-account__details {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
      line-height: 1.35;
    }

    .demo-account__role {
      font-size: 13px;
      font-weight: 700;
      color: var(--sc-text-primary);
    }

    .demo-account__email,
    .demo-account__password {
      color: var(--sc-text-secondary);
      font-family: monospace;
      font-size: 12px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .demo-account__actions {
      display: flex;
      gap: 6px;
      flex-shrink: 0;
    }

    .demo-icon-btn {
      width: 34px;
      height: 34px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--sc-text-secondary);
      background: transparent;
      border: 1px solid var(--sc-border);
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s ease;

      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }

      &:hover {
        background: var(--sc-surface-3);
        border-color: var(--sc-border-hover);
        color: var(--sc-text-primary);
      }
    }

    .demo-icon-btn--primary {
      background: rgba(0, 150, 136, 0.18);
      border-color: rgba(0, 150, 136, 0.35);
      color: var(--sc-primary-300);
    }

    @media (max-width: 520px) {
      .login-card {
        padding: 28px 20px;
      }

      .brand {
        margin-bottom: 24px;
      }

      .demo-account {
        align-items: flex-start;
      }

      .demo-account__actions {
        flex-direction: column;
      }
    }
  `]
})
export class LoginComponent {
  loginForm: FormGroup;
  isLoading = signal(false);
  showPassword = signal(false);
  errorMessage = signal('');
  demoAccounts = [
    {
      type: 'provider' as const,
      label: 'Provider',
      icon: 'local_hospital',
      email: 'provider@citygeneral.com',
      password: 'Admin@123'
    },
    {
      type: 'payer' as const,
      label: 'Payer',
      icon: 'business',
      email: 'payer@bluecross.com',
      password: 'Admin@123'
    },
    {
      type: 'admin' as const,
      label: 'Admin',
      icon: 'admin_panel_settings',
      email: 'admin@synccare.com',
      password: 'Admin@123'
    }
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private wsService: WebSocketService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });

    // Redirect if already logged in
    if (authService.isAuthenticated()) {
      router.navigate([authService.getDashboardRoute()]);
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.login(this.loginForm.value).subscribe({
      next: (response) => {
        const user = response.data.user;
        // Connect WebSocket
        this.wsService.connect(user.email);
        this.snackBar.open(`Welcome back, ${user.firstName}!`, '', { duration: 3000 });
        this.router.navigate([this.authService.getDashboardRoute()]);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.message || 'Invalid email or password. Please try again.'
        );
      },
      complete: () => this.isLoading.set(false)
    });
  }

  fillDemo(type: 'provider' | 'payer' | 'admin'): void {
    const account = this.demoAccounts.find(demo => demo.type === type);
    if (!account) return;

    this.loginForm.patchValue({
      email: account.email,
      password: account.password
    });
  }

  loginAsDemo(type: 'provider' | 'payer' | 'admin'): void {
    this.fillDemo(type);
    this.onSubmit();
  }
}
