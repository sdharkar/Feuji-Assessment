import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../core/services/auth.service';
import { WebSocketService } from '../../core/services/websocket.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-provider-shell',
  standalone: true,
  imports: [
    CommonModule, RouterOutlet, RouterLink, RouterLinkActive,
    MatSidenavModule, MatToolbarModule, MatListModule,
    MatIconModule, MatButtonModule, MatBadgeModule,
    MatMenuModule, MatDividerModule, MatTooltipModule
  ],
  template: `
    <div class="shell-wrapper">
      <mat-sidenav-container class="shell-container">

        <!-- ─── Sidebar ─────────────────────────────────────── -->
        <mat-sidenav #sidenav mode="side" [opened]="!isMobile()"
                     class="sidebar glass">
          <!-- Logo -->
          <div class="sidebar-logo">
            <div class="logo-icon">
              <mat-icon>medical_services</mat-icon>
            </div>
            <div>
              <span class="logo-name">SyncCare</span>
              <span class="logo-role">Provider Portal</span>
            </div>
          </div>

          <!-- Live indicator -->
          <div class="live-indicator">
            <div class="live-dot"></div>
            <span>Real-time Connected</span>
          </div>

          <!-- Nav items -->
          <mat-nav-list class="nav-list">
            <a mat-list-item routerLink="/provider/dashboard" routerLinkActive="active-link"
               id="nav-dashboard">
              <mat-icon matListItemIcon>dashboard</mat-icon>
              <span matListItemTitle>Dashboard</span>
            </a>
            <a mat-list-item routerLink="/provider/patients" routerLinkActive="active-link"
               id="nav-patients">
              <mat-icon matListItemIcon>people</mat-icon>
              <span matListItemTitle>My Patients</span>
            </a>
            <a mat-list-item routerLink="/provider/requests" routerLinkActive="active-link"
               id="nav-requests" [routerLinkActiveOptions]="{exact: true}">
              <mat-icon matListItemIcon>description</mat-icon>
              <span matListItemTitle>My Requests</span>
              @if (pendingCount() > 0) {
                <span matListItemMeta class="badge badge--ai">{{ pendingCount() }}</span>
              }
            </a>
            <a mat-list-item routerLink="/provider/requests/new" routerLinkActive="active-link"
               id="nav-new-request">
              <mat-icon matListItemIcon>add_circle</mat-icon>
              <span matListItemTitle>New Request</span>
            </a>
          </mat-nav-list>

          <div class="sidebar-footer">
            <!-- User info -->
            <div class="user-info">
              <div class="user-avatar">
                {{ user()?.firstName?.charAt(0) }}{{ user()?.lastName?.charAt(0) }}
              </div>
              <div class="user-details">
                <span class="user-name">{{ user()?.fullName }}</span>
                <span class="user-org">{{ user()?.organizationName }}</span>
              </div>
              <button mat-icon-button [matMenuTriggerFor]="userMenu">
                <mat-icon>more_vert</mat-icon>
              </button>
            </div>
          </div>
        </mat-sidenav>

        <!-- ─── Main Content ──────────────────────────────────── -->
        <mat-sidenav-content class="main-content">
          <!-- Topbar -->
          <div class="topbar glass">
            <button mat-icon-button (click)="sidenav.toggle()" class="menu-btn">
              <mat-icon>menu</mat-icon>
            </button>
            <div class="topbar-actions">
              <!-- Notifications -->
              <button mat-icon-button routerLink="/provider/notifications"
                      id="topbar-notifications"
                      [matBadge]="notificationCount() > 0 ? notificationCount() : null"
                      matBadgeColor="warn">
                <mat-icon>notifications</mat-icon>
              </button>
              <!-- User menu -->
              <button mat-icon-button [matMenuTriggerFor]="userMenu" id="topbar-user-menu">
                <div class="topbar-avatar">
                  {{ user()?.firstName?.charAt(0) }}
                </div>
              </button>
            </div>
          </div>

          <!-- Router outlet -->
          <div class="content-area">
            <router-outlet />
          </div>
        </mat-sidenav-content>
      </mat-sidenav-container>
    </div>

    <!-- User Menu -->
    <mat-menu #userMenu="matMenu">
      <button mat-menu-item id="menu-profile">
        <mat-icon>person</mat-icon> Profile
      </button>
      <mat-divider></mat-divider>
      <button mat-menu-item (click)="logout()" id="menu-logout">
        <mat-icon>logout</mat-icon> Sign out
      </button>
    </mat-menu>
  `,
  styles: [`
    .shell-wrapper { height: 100vh; overflow: hidden; }

    .shell-container { height: 100vh; }

    .sidebar {
      width: 260px;
      border-right: 1px solid var(--sc-border) !important;
      background: rgba(10, 14, 26, 0.95) !important;
      display: flex;
      flex-direction: column;
    }

    .sidebar-logo {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 24px 20px;
      border-bottom: 1px solid var(--sc-border);
    }

    .logo-icon {
      width: 40px; height: 40px;
      background: var(--sc-gradient-primary);
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      mat-icon { color: white; }
    }

    .logo-name { display: block; font-weight: 700; font-size: 16px; }
    .logo-role { display: block; font-size: 11px; color: var(--sc-text-secondary); text-transform: uppercase; letter-spacing: 0.08em; }

    .live-indicator {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      font-size: 12px;
      color: var(--sc-success);
      background: rgba(0, 200, 83, 0.05);
      border-bottom: 1px solid var(--sc-border);
    }

    .nav-list { padding: 12px 8px; flex: 1; }

    .active-link {
      background: rgba(0, 150, 136, 0.15) !important;
      border-radius: 10px;
      color: var(--sc-primary-400) !important;
      mat-icon { color: var(--sc-primary-400) !important; }
    }

    ::ng-deep .mat-mdc-list-item {
      border-radius: 10px !important;
      margin-bottom: 4px !important;
      transition: background 0.2s ease !important;
    }

    .sidebar-footer {
      margin-top: auto;
      padding: 16px;
      border-top: 1px solid var(--sc-border);
    }

    .user-info {
      display: flex; align-items: center; gap: 10px;
    }

    .user-avatar {
      width: 36px; height: 36px;
      background: var(--sc-gradient-primary);
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 14px; color: white;
      flex-shrink: 0;
    }

    .user-details { flex: 1; min-width: 0; }
    .user-name { display: block; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-org { display: block; font-size: 11px; color: var(--sc-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .main-content { display: flex; flex-direction: column; height: 100vh; overflow: hidden; }

    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      height: 64px;
      border-radius: 0 !important;
      border-bottom: 1px solid var(--sc-border) !important;
      flex-shrink: 0;
    }

    .topbar-actions { display: flex; align-items: center; gap: 4px; }

    .topbar-avatar {
      width: 32px; height: 32px;
      background: var(--sc-gradient-primary);
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 13px; color: white;
    }

    .content-area { flex: 1; overflow-y: auto; padding: 0; }

    .menu-btn { display: none; }

    @media (max-width: 768px) {
      .menu-btn { display: flex; }
    }
  `]
})
export class ProviderShellComponent implements OnInit, OnDestroy {
  user = signal(this.authService.currentUser());
  isMobile = signal(window.innerWidth <= 768);
  pendingCount = signal(0);
  notificationCount = signal(0);
  private wsSub?: Subscription;

  constructor(
    private authService: AuthService,
    private wsService: WebSocketService
  ) {}

  ngOnInit(): void {
    // Listen for real-time status updates
    this.wsSub = this.wsService.messages$.subscribe((msg: any) => {
      if (msg.event === 'STATUS_CHANGE' || msg.event === 'AI_REVIEW_COMPLETE') {
        this.notificationCount.update(n => n + 1);
      }
    });
  }

  ngOnDestroy(): void {
    this.wsSub?.unsubscribe();
  }

  logout(): void {
    this.wsService.disconnect();
    this.authService.logout();
  }
}
