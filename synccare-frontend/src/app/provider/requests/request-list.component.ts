import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RequestService } from '../../core/services/request.service';

@Component({
  selector: 'app-request-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatPaginatorModule,
    MatProgressSpinnerModule, MatTooltipModule
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-flex">
          <div>
            <h1>Authorization Requests</h1>
            <p>Manage and track all your authorization requests</p>
          </div>
          <a mat-raised-button class="new-btn" routerLink="/provider/requests/new" id="btn-new">
            <mat-icon>add</mat-icon> New Request
          </a>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters glass">
        <mat-form-field class="filter-field">
          <mat-label>Status Filter</mat-label>
          <mat-select [(ngModel)]="selectedStatus" (ngModelChange)="onStatusFilter()">
            <mat-option value="">All Statuses</mat-option>
            <mat-option value="DRAFT">Draft</mat-option>
            <mat-option value="PENDING_AI_REVIEW">AI Reviewing</mat-option>
            <mat-option value="AI_REVIEWED">AI Reviewed</mat-option>
            <mat-option value="SUBMITTED">Submitted</mat-option>
            <mat-option value="APPROVED">Approved</mat-option>
            <mat-option value="REJECTED">Rejected</mat-option>
            <mat-option value="NEEDS_INFO">Needs Info</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <!-- Table -->
      <div class="table-card glass">
        @if (loading()) {
          <div class="loading-center"><mat-spinner></mat-spinner></div>
        } @else {
          <table mat-table [dataSource]="requests()" class="full-table">

            <ng-container matColumnDef="requestNumber">
              <th mat-header-cell *matHeaderCellDef>Request #</th>
              <td mat-cell *matCellDef="let req">
                <a [routerLink]="['/provider/requests', req.id]" class="req-link">
                  {{ req.requestNumber }}
                </a>
              </td>
            </ng-container>

            <ng-container matColumnDef="patient">
              <th mat-header-cell *matHeaderCellDef>Patient</th>
              <td mat-cell *matCellDef="let req">{{ req.patientName || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="service">
              <th mat-header-cell *matHeaderCellDef>Service</th>
              <td mat-cell *matCellDef="let req">{{ req.serviceType || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="payer">
              <th mat-header-cell *matHeaderCellDef>Payer</th>
              <td mat-cell *matCellDef="let req">{{ req.payerOrgName || '—' }}</td>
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
                <span [class]="getStatusBadgeClass(req.status)">{{ formatStatus(req.status) }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="aiScore">
              <th mat-header-cell *matHeaderCellDef>AI Score</th>
              <td mat-cell *matCellDef="let req">
                @if (req.aiReview) {
                  <span [style.color]="getScoreColor(req.aiReview.complianceScore)">
                    {{ req.aiReview.complianceScore }}/100
                  </span>
                } @else { <span class="text-disabled">—</span> }
              </td>
            </ng-container>

            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let req">{{ req.createdAt | date:'MMM d, y' }}</td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let req">
                <a mat-icon-button [routerLink]="['/provider/requests', req.id]"
                   matTooltip="View details" [attr.id]="'btn-view-' + req.id">
                  <mat-icon>open_in_new</mat-icon>
                </a>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let r; columns: columns;"></tr>
          </table>

          @if (requests().length === 0) {
            <div class="empty-state">
              <mat-icon>inbox</mat-icon>
              <p>No requests found.</p>
              <a mat-raised-button routerLink="/provider/requests/new" class="new-btn">
                Create First Request
              </a>
            </div>
          }

          <mat-paginator [length]="totalElements()" [pageSize]="pageSize"
                         [pageSizeOptions]="[10, 25, 50]"
                         (page)="onPage($event)">
          </mat-paginator>
        }
      </div>
    </div>
  `,
  styles: [`
    .header-flex { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .new-btn { background: var(--sc-gradient-primary) !important; color: white !important; border-radius: 10px !important; }
    .filters { padding: 16px 20px; margin-bottom: 16px; display: flex; gap: 16px; flex-wrap: wrap; align-items: center; }
    .filter-field { width: min(100%, 220px); }
    .table-card { padding: 0; overflow-x: auto; }
    .full-table { width: 100%; background: transparent !important; }
    .req-link { color: var(--sc-primary-400); text-decoration: none; font-family: monospace; font-weight: 500; &:hover { text-decoration: underline; } }
    .loading-center { display: flex; justify-content: center; padding: 60px; }
    .empty-state { text-align: center; padding: 60px; color: var(--sc-text-secondary); mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; margin-bottom: 12px; display: block; } p { margin-bottom: 16px; } }
  `]
})
export class RequestListComponent implements OnInit {
  requests = signal<any[]>([]);
  loading = signal(true);
  totalElements = signal(0);
  pageSize = 10;
  currentPage = 0;
  selectedStatus = '';

  columns = ['requestNumber', 'patient', 'service', 'payer', 'priority', 'status', 'aiScore', 'date', 'actions'];

  constructor(private requestService: RequestService) {}

  ngOnInit(): void { this.loadRequests(); }

  loadRequests(): void {
    this.loading.set(true);
    this.requestService.getProviderRequests(this.currentPage, this.pageSize, this.selectedStatus || undefined).subscribe({
      next: (res: any) => {
        this.requests.set(res.data?.content || []);
        this.totalElements.set(res.data?.totalElements || 0);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onPage(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadRequests();
  }

  onStatusFilter(): void { this.currentPage = 0; this.loadRequests(); }

  getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      'APPROVED': 'badge badge--approved', 'REJECTED': 'badge badge--rejected',
      'SUBMITTED': 'badge badge--submitted', 'DRAFT': 'badge badge--draft',
      'PENDING_AI_REVIEW': 'badge badge--ai', 'AI_REVIEWED': 'badge badge--ai',
      'NEEDS_INFO': 'badge badge--needsinfo'
    };
    return map[status] || 'badge badge--draft';
  }

  formatStatus(status: string): string {
    return status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  }

  getPriorityClass(priority: string): string {
    return priority === 'STAT' ? 'badge badge--rejected'
         : priority === 'URGENT' ? 'badge badge--needsinfo'
         : 'badge badge--draft';
  }

  getScoreColor(score: number): string {
    return score >= 80 ? '#00c853' : score >= 50 ? '#ffab00' : '#ff1744';
  }
}
