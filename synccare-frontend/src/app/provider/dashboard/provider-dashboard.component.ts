import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RequestService } from '../../core/services/request.service';
import { AuthService } from '../../core/services/auth.service';
import { WebSocketService } from '../../core/services/websocket.service';

@Component({
  selector: 'app-provider-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatChipsModule, MatProgressBarModule, MatTooltipModule
  ],
  template: `
    <div class="page-container">

      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <div>
            <h1>Provider Dashboard</h1>
            <p>Manage your authorization requests and track their status in real-time.</p>
          </div>
          <a mat-raised-button class="new-request-btn" routerLink="/provider/requests/new"
             id="btn-new-request">
            <mat-icon>add</mat-icon>
            New Request
          </a>
        </div>
      </div>

      <!-- Stats Grid -->
      @if (!loading()) {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(0,150,136,0.15); color: var(--sc-primary-400)">
              <mat-icon>pending_actions</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.draft || 0 }}</div>
            <div class="stat-card__label">Drafts</div>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(98,0,234,0.15); color: #b388ff">
              <mat-icon>psychology</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.pendingAi || 0 }}</div>
            <div class="stat-card__label">AI Reviewing</div>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(0,176,255,0.15); color: var(--sc-info)">
              <mat-icon>send</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.submitted || 0 }}</div>
            <div class="stat-card__label">Submitted</div>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(0,200,83,0.15); color: var(--sc-success)">
              <mat-icon>check_circle</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.approved || 0 }}</div>
            <div class="stat-card__label">Approved</div>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(255,23,68,0.15); color: var(--sc-error)">
              <mat-icon>cancel</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.rejected || 0 }}</div>
            <div class="stat-card__label">Rejected</div>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(255,171,0,0.15); color: var(--sc-warning)">
              <mat-icon>info</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.needsInfo || 0 }}</div>
            <div class="stat-card__label">Needs Info</div>
          </div>
        </div>
      } @else {
        <div class="stats-grid">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="skeleton" style="height: 140px; border-radius: 16px;"></div>
          }
        </div>
      }

      <!-- Recent Requests Table -->
      <div class="section glass">
        <div class="section-header">
          <h2>Recent Requests</h2>
          <a mat-stroked-button routerLink="/provider/requests" id="btn-view-all">
            View all <mat-icon>arrow_forward</mat-icon>
          </a>
        </div>

        @if (!loading()) {
          <table mat-table [dataSource]="recentRequests()" class="requests-table">

            <ng-container matColumnDef="requestNumber">
              <th mat-header-cell *matHeaderCellDef>Request #</th>
              <td mat-cell *matCellDef="let req">
                <a [routerLink]="['/provider/requests', req.id]"
                   class="req-link">{{ req.requestNumber }}</a>
              </td>
            </ng-container>

            <ng-container matColumnDef="patient">
              <th mat-header-cell *matHeaderCellDef>Patient</th>
              <td mat-cell *matCellDef="let req">{{ req.patientName || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="serviceType">
              <th mat-header-cell *matHeaderCellDef>Service</th>
              <td mat-cell *matCellDef="let req">{{ req.serviceType || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let req">
                <span [class]="getStatusBadgeClass(req.status)">
                  {{ req.status | titlecase }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="aiScore">
              <th mat-header-cell *matHeaderCellDef>AI Score</th>
              <td mat-cell *matCellDef="let req">
                @if (req.aiReview) {
                  <div class="ai-score-cell">
                    <mat-progress-bar
                      [value]="req.aiReview.complianceScore"
                      [color]="getScoreColor(req.aiReview.complianceScore)">
                    </mat-progress-bar>
                    <span>{{ req.aiReview.complianceScore }}/100</span>
                  </div>
                } @else {
                  <span class="badge badge--ai">Pending</span>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let req">
                {{ req.createdAt | date:'MMM d, y' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let req">
                <a mat-icon-button [routerLink]="['/provider/requests', req.id]"
                   matTooltip="View details">
                  <mat-icon>chevron_right</mat-icon>
                </a>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"
                class="table-row"></tr>
          </table>

          @if (recentRequests().length === 0) {
            <div class="empty-state">
              <mat-icon>inbox</mat-icon>
              <p>No requests yet.</p>
              <a mat-raised-button routerLink="/provider/requests/new" class="new-request-btn">
                <mat-icon>add</mat-icon> Create your first request
              </a>
            </div>
          }
        } @else {
          @for (i of [1,2,3,4,5]; track i) {
            <div class="skeleton" style="height: 52px; margin-bottom: 8px; border-radius: 8px;"></div>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .header-content {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
      flex-wrap: wrap;
    }

    .new-request-btn {
      background: var(--sc-gradient-primary) !important;
      color: white !important;
      border-radius: 10px !important;
      padding: 0 20px;
      height: 44px;
      display: flex; align-items: center; gap: 6px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 16px;
      margin-bottom: 32px;
    }

    .section {
      padding: 24px;
      margin-bottom: 24px;
    }

    .section-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 20px;
      h2 { font-size: 1.1rem; font-weight: 600; }
    }

    .requests-table { width: 100%; background: transparent !important; }

    .req-link {
      color: var(--sc-primary-400);
      text-decoration: none;
      font-weight: 500;
      font-family: monospace;
      &:hover { text-decoration: underline; }
    }

    .ai-score-cell {
      display: flex; align-items: center; gap: 8px;
      mat-progress-bar { flex: 1; }
      span { font-size: 12px; white-space: nowrap; color: var(--sc-text-secondary); }
    }

    .table-row { border-bottom: 1px solid var(--sc-border) !important; }

    .empty-state {
      padding: 48px;
      text-align: center;
      color: var(--sc-text-secondary);
      mat-icon { font-size: 48px; width: 48px; height: 48px; margin-bottom: 16px; opacity: 0.4; }
      p { margin-bottom: 16px; }
    }
  `]
})
export class ProviderDashboardComponent implements OnInit {
  stats = signal<any>(null);
  recentRequests = signal<any[]>([]);
  loading = signal(true);

  displayedColumns = ['requestNumber', 'patient', 'serviceType', 'status', 'aiScore', 'date', 'actions'];

  constructor(
    private requestService: RequestService,
    private authService: AuthService,
    private wsService: WebSocketService
  ) {}

  ngOnInit(): void {
    this.loadDashboard();

    // Real-time updates via WebSocket
    this.wsService.messages$.subscribe(msg => {
      if (msg.event === 'STATUS_CHANGE' || msg.event === 'AI_REVIEW_COMPLETE') {
        this.loadDashboard(); // Refresh stats
      }
    });
  }

  loadDashboard(): void {
    this.loading.set(true);

    this.requestService.getProviderDashboardStats().subscribe({
      next: (res: any) => this.stats.set(res.data),
      error: () => this.stats.set({})
    });

    this.requestService.getProviderRequests(0, 8).subscribe({
      next: (res: any) => {
        this.recentRequests.set(res.data?.content || []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      'DRAFT': 'badge badge--draft',
      'PENDING_AI_REVIEW': 'badge badge--ai',
      'AI_REVIEWED': 'badge badge--ai',
      'SUBMITTED': 'badge badge--submitted',
      'APPROVED': 'badge badge--approved',
      'REJECTED': 'badge badge--rejected',
      'NEEDS_INFO': 'badge badge--needsinfo',
      'CANCELLED': 'badge badge--draft'
    };
    return map[status] || 'badge badge--draft';
  }

  getScoreColor(score: number): 'primary' | 'accent' | 'warn' {
    if (score >= 80) return 'primary';
    if (score >= 50) return 'accent';
    return 'warn';
  }
}
