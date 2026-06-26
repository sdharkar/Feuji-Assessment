import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatStepperModule } from '@angular/material/stepper';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatSelectModule, MatProgressSpinnerModule,
    MatIconModule, MatStepperModule
  ],
  template: `
    <div class="register-page">
      <div class="animated-bg"></div>

      <div class="register-container">
        <div class="brand">
          <div class="brand-icon">
            <mat-icon class="brand-mat-icon">medical_services</mat-icon>
          </div>
          <h1 class="brand-name">SyncCare</h1>
        </div>

        <div class="register-card glass-elevated">
          <h2 class="card-title">Create your account</h2>
          <p class="card-subtitle">Join the Smart Healthcare Connector Platform</p>

          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="register-form">

            <div class="form-grid">
              <mat-form-field>
                <mat-label>First Name</mat-label>
                <input matInput formControlName="firstName" placeholder="John" id="reg-firstname">
                @if (registerForm.get('firstName')?.hasError('required') && registerForm.get('firstName')?.touched) {
                  <mat-error>First name is required</mat-error>
                }
              </mat-form-field>

              <mat-form-field>
                <mat-label>Last Name</mat-label>
                <input matInput formControlName="lastName" placeholder="Smith" id="reg-lastname">
                @if (registerForm.get('lastName')?.hasError('required') && registerForm.get('lastName')?.touched) {
                  <mat-error>Last name is required</mat-error>
                }
              </mat-form-field>
            </div>

            <mat-form-field class="full-width">
              <mat-label>Email Address</mat-label>
              <input matInput type="email" formControlName="email"
                     placeholder="you@organization.com" id="reg-email">
              <mat-icon matSuffix>email</mat-icon>
              @if (registerForm.get('email')?.hasError('email')) {
                <mat-error>Please enter a valid email</mat-error>
              }
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>Password</mat-label>
              <input matInput [type]="showPassword() ? 'text' : 'password'"
                     formControlName="password" placeholder="Min. 8 characters" id="reg-password">
              <button mat-icon-button matSuffix type="button"
                      (click)="showPassword.set(!showPassword())">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (registerForm.get('password')?.hasError('minlength')) {
                <mat-error>Password must be at least 8 characters</mat-error>
              }
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>Account Type</mat-label>
              <mat-select formControlName="role" id="reg-role">
                <mat-option value="PROVIDER">
                  <mat-icon>local_hospital</mat-icon> Healthcare Provider
                </mat-option>
                <mat-option value="PAYER">
                  <mat-icon>business</mat-icon> Insurance Payer
                </mat-option>
              </mat-select>
              @if (registerForm.get('role')?.hasError('required') && registerForm.get('role')?.touched) {
                <mat-error>Please select an account type</mat-error>
              }
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>NPI Number (Optional)</mat-label>
              <input matInput formControlName="npi" placeholder="10-digit NPI" id="reg-npi"
                     maxlength="10">
              <mat-hint>National Provider Identifier (10 digits)</mat-hint>
            </mat-form-field>

            @if (errorMessage()) {
              <div class="error-alert">
                <mat-icon>error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <button mat-raised-button class="submit-btn" type="submit"
                    id="register-submit-btn"
                    [disabled]="registerForm.invalid || isLoading()">
              @if (isLoading()) {
                <mat-spinner diameter="20"></mat-spinner>
                <span>Creating account...</span>
              } @else {
                <mat-icon>person_add</mat-icon>
                <span>Create Account</span>
              }
            </button>
          </form>

          <div class="card-footer">
            <p>Already have an account?
              <a routerLink="/auth/login" class="link">Sign in</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .register-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow-y: auto;
      padding: 32px 16px;
    }

    .register-container { position: relative; z-index: 1; width: 100%; max-width: 520px; }

    .brand { text-align: center; margin-bottom: 24px; }
    .brand-icon {
      width: 56px; height: 56px;
      background: var(--sc-gradient-primary);
      border-radius: 16px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 12px;
    }
    .brand-mat-icon { font-size: 28px !important; width: 28px !important; height: 28px !important; color: white; }
    .brand-name {
      font-size: 1.5rem; font-weight: 800;
      background: var(--sc-gradient-primary);
      -webkit-background-clip: text; background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .register-card { padding: 36px 32px; }

    .card-title { font-size: 1.4rem; font-weight: 700; margin-bottom: 6px; }
    .card-subtitle { color: var(--sc-text-secondary); font-size: 14px; margin-bottom: 28px; }

    .register-form { display: flex; flex-direction: column; gap: 12px; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

    .full-width { width: 100%; }

    .error-alert {
      display: flex; align-items: center; gap: 8px; padding: 12px 16px;
      background: rgba(255, 23, 68, 0.1);
      border: 1px solid rgba(255, 23, 68, 0.3);
      border-radius: 8px; color: var(--sc-error); font-size: 14px;
    }

    .submit-btn {
      width: 100%; height: 48px;
      background: var(--sc-gradient-primary) !important;
      border-radius: 10px !important;
      font-size: 15px; font-weight: 600;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      margin-top: 8px; color: white !important;
      transition: all 0.3s ease !important;
      &:hover:not([disabled]) { transform: translateY(-2px); box-shadow: var(--sc-shadow-glow) !important; }
    }

    .card-footer { text-align: center; margin-top: 20px; color: var(--sc-text-secondary); font-size: 14px; }
    .link { color: var(--sc-primary-400); text-decoration: none; font-weight: 600; &:hover { text-decoration: underline; } }

    @media (max-width: 560px) {
      .register-card {
        padding: 28px 20px;
      }

      .form-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class RegisterComponent {
  registerForm: FormGroup;
  isLoading = signal(false);
  showPassword = signal(false);
  errorMessage = signal('');

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.registerForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      role: ['', Validators.required],
      npi: ['']
    });
  }

  onSubmit(): void {
    if (this.registerForm.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.register(this.registerForm.value).subscribe({
      next: () => {
        this.snackBar.open('Account created successfully! Please sign in.', '', { duration: 5000 });
        this.router.navigate(['/auth/login']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'Registration failed. Please try again.');
      },
      complete: () => this.isLoading.set(false)
    });
  }
}
