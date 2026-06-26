import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RequestService } from '../../core/services/request.service';
import { WebSocketService } from '../../core/services/websocket.service';

@Component({
  selector: 'app-payer-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatProgressBarModule, MatTooltipModule
  ],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <div>
            <h1>Payer Dashboard</h1>
            <p>Monitor incoming authorization requests and prioritize your review queue.</p>
          </div>
        </div>
      </div>

      <!-- Stats Grid -->
      @if (!loading()) {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(98,0,234,0.15); color: #b388ff">
              <mat-icon>psychology</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.pendingAi || 0 }}</div>
            <div class="stat-card__label">AI Reviewing</div>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(0,176,255,0.15); color: var(--sc-info)">
              <mat-icon>assignment</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.submitted || 0 }}</div>
            <div class="stat-card__label">Needs Review</div>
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
              <mat-icon>help_outline</mat-icon>
            </div>
            <div class="stat-card__value">{{ stats()?.needsInfo || 0 }}</div>
            <div class="stat-card__label">Needs Info</div>
          </div>
        </div>
      } @else {
        <div class="stats-grid">
          @for (i of [1,2,3,4,5]; track i) {
            <div class="skeleton" style="height: 140px; border-radius: 16px;"></div>
          }
        </div>
      }

      <!-- Recent Requests Table -->
      <div class="section glass">
        <div class="section-header">
          <h2>Pending Review Queue</h2>
          <a mat-stroked-button routerLink="/payer/requests" id="btn-view-all">
            View all <mat-icon>arrow_forward</mat-icon>
          </a>
        </div>

        @if (!loading()) {
          <table mat-table [dataSource]="recentRequests()" class="requests-table">

            <ng-container matColumnDef="requestNumber">
              <th mat-header-cell *matHeaderCellDef>Request #</th>
              <td mat-cell *matCellDef="let req">
                <a [routerLink]="['/payer/requests', req.id]" class="req-link">{{ req.requestNumber }}</a>
              </td>
            </ng-container>

            <ng-container matColumnDef="provider">
              <th mat-header-cell *matHeaderCellDef>Provider</th>
              <td mat-cell *matCellDef="let req">
                {{ req.providerName || '—' }}
                <div class="sub-text">{{ req.providerOrgName }}</div>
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

            <ng-container matColumnDef="priority">
              <th mat-header-cell *matHeaderCellDef>Priority</th>
              <td mat-cell *matCellDef="let req">
                <span [class]="getPriorityClass(req.priority)">{{ req.priority }}</span>
              </td>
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
              <th mat-header-cell *matHeaderCellDef>Submitted</th>
              <td mat-cell *matCellDef="let req">
                {{ req.submittedAt | date:'MMM d, y' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let req">
                <a mat-icon-button [routerLink]="['/payer/requests', req.id]"
                   matTooltip="Review Request">
                  <mat-icon>chevron_right</mat-icon>
                </a>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;" class="table-row"></tr>
          </table>

          @if (recentRequests().length === 0) {
            <div class="empty-state">
              <mat-icon>done_all</mat-icon>
              <p>Your queue is empty. All caught up!</p>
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

    .sub-text {
      font-size: 11px;
      color: var(--sc-text-secondary);
      margin-top: 2px;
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
      color: var(--sc-success);
      mat-icon { font-size: 48px; width: 48px; height: 48px; margin-bottom: 16px; opacity: 0.7; }
      p { margin-bottom: 16px; font-weight: 500;}
    }
  `]
})
export class PayerDashboardComponent implements OnInit {
  stats = signal<any>(null);
  recentRequests = signal<any[]>([]);
  loading = signal(true);

  displayedColumns = ['requestNumber', 'provider', 'patient', 'serviceType', 'priority', 'status', 'aiScore', 'date', 'actions'];

  constructor(
    private requestService: RequestService,
    private wsService: WebSocketService
  ) {}

  ngOnInit(): void {
    this.loadDashboard();

    // Listen for new requests targeted at this payer via WebSocket
    this.wsService.messages$.subscribe(msg => {
      if (msg.event === 'NEW_REQUEST' || msg.event === 'AI_REVIEW_COMPLETE') {
        this.loadDashboard(); // Refresh stats and queue
      }
    });
  }

  loadDashboard(): void {
    this.loading.set(true);

    this.requestService.getPayerDashboardStats().subscribe({
      next: (res: any) => this.stats.set(res.data),
      error: () => this.stats.set({})
    });

    // Load only requests that need review or are in progress (e.g. SUBMITTED)
    // Here we'll just fetch the most recent generally, the API could be filtered if desired.
    this.requestService.getPayerRequests(0, 8).subscribe({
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

  getPriorityClass(priority: string): string {
    return priority === 'STAT' ? 'badge badge--rejected'
         : priority === 'URGENT' ? 'badge badge--needsinfo'
         : 'badge badge--draft';
  }

  getScoreColor(score: number): 'primary' | 'accent' | 'warn' {
    if (score >= 80) return 'primary';
    if (score >= 50) return 'accent';
    return 'warn';
  }
}
