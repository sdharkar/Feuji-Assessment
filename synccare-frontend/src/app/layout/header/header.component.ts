import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, MatToolbarModule, MatButtonModule, MatIconModule],
  template: `
    <header class="sc-header glass">
      <div class="sc-header__brand" routerLink="/">
        <mat-icon class="brand-icon">health_and_safety</mat-icon>
        <span class="brand-name">SyncCare</span>
      </div>
      <nav class="sc-header__nav">
        <a mat-button routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}">Home</a>
        <a mat-button routerLink="/provider/dashboard" routerLinkActive="active">Provider Portal</a>
        <a mat-button routerLink="/payer/dashboard" routerLinkActive="active">Payer Portal</a>
      </nav>
      <div class="sc-header__actions">
        <a mat-button routerLink="/auth/register">Register</a>
        <a mat-stroked-button color="primary" routerLink="/auth/login">Login</a>
      </div>
    </header>
  `,
  styles: [`
    .sc-header {
      position: sticky;
      top: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 var(--sc-space-lg);
      min-height: 72px;
      margin-bottom: var(--sc-space-xl);
      border-radius: 0 0 var(--sc-radius-lg) var(--sc-radius-lg);
      border-top: none;
      gap: var(--sc-space-md);
    }

    .sc-header__brand {
      display: flex;
      align-items: center;
      gap: var(--sc-space-sm);
      cursor: pointer;
      color: var(--sc-primary-400);

      .brand-icon {
        font-size: 32px;
        width: 32px;
        height: 32px;
      }

      .brand-name {
        font-size: 1.5rem;
        font-weight: 800;
        letter-spacing: 0;
        background: var(--sc-gradient-primary);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
    }

    .sc-header__nav {
      display: flex;
      gap: var(--sc-space-sm);
      justify-content: center;
      flex: 1;

      a {
        color: var(--sc-text-secondary);
        font-weight: 500;
        border-radius: var(--sc-radius-md);
        transition: all 0.2s ease;

        &:hover, &.active {
          color: var(--sc-text-primary);
          background: var(--sc-surface-2);
        }
      }
    }

    .sc-header__actions {
      display: flex;
      gap: var(--sc-space-xs);
      color: var(--sc-text-secondary);
      align-items: center;

      a:hover {
        color: var(--sc-text-primary);
        background: var(--sc-surface-2);
      }
    }

    @media (max-width: 900px) {
      .sc-header {
        align-items: flex-start;
        flex-wrap: wrap;
        height: auto;
        padding: var(--sc-space-md);
      }

      .sc-header__nav {
        order: 3;
        width: 100%;
        justify-content: flex-start;
        overflow-x: auto;
        padding-bottom: 2px;
      }
    }

    @media (max-width: 560px) {
      .sc-header__brand .brand-name {
        font-size: 1.25rem;
      }

      .sc-header__actions {
        margin-left: auto;
      }
    }
  `]
})
export class HeaderComponent {}
