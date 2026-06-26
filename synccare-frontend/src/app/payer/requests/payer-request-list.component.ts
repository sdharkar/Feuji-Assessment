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
  selector: 'app-payer-request-list',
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
            <h1>Incoming Requests</h1>
            <p>Review and process authorization requests from providers.</p>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters glass">
        <mat-form-field class="filter-field">
          <mat-label>Status Filter</mat-label>
          <!-- Currently Payer API might not support filtering by status out of the box, 
               but we can wire the UI up so it's ready. -->
          <mat-select [(ngModel)]="selectedStatus" (ngModelChange)="onStatusFilter()">
            <mat-option value="">All Statuses</mat-option>
            <mat-option value="SUBMITTED">Needs Review (Submitted)</mat-option>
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
                <a [routerLink]="['/payer/requests', req.id]" class="req-link">
                  {{ req.requestNumber }}
                </a>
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

            <ng-container matColumnDef="service">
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
                <span [class]="getStatusBadgeClass(req.status)">{{ formatStatus(req.status) }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="aiScore">
              <th mat-header-cell *matHeaderCellDef>AI Score</th>
              <td mat-cell *matCellDef="let req">
                @if (req.aiReview) {
                  <span [style.color]="getScoreColor(req.aiReview.complianceScore)" style="font-weight: 500;">
                    {{ req.aiReview.complianceScore }}/100
                  </span>
                } @else { <span class="text-disabled">—</span> }
              </td>
            </ng-container>

            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Submitted</th>
              <td mat-cell *matCellDef="let req">{{ req.submittedAt | date:'MMM d, y' }}</td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let req">
                <a mat-icon-button [routerLink]="['/payer/requests', req.id]"
                   matTooltip="Review Request">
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
              <p>No requests found matching your criteria.</p>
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
    .filters { padding: 16px 20px; margin-bottom: 16px; display: flex; gap: 16px; flex-wrap: wrap; align-items: center; }
    .filter-field { width: min(100%, 220px); }
    .table-card { padding: 0; overflow-x: auto; }
    .full-table { width: 100%; background: transparent !important; }
    .req-link { color: var(--sc-primary-400); text-decoration: none; font-family: monospace; font-weight: 500; &:hover { text-decoration: underline; } }
    .sub-text { font-size: 11px; color: var(--sc-text-secondary); margin-top: 2px; }
    .loading-center { display: flex; justify-content: center; padding: 60px; }
    .empty-state { text-align: center; padding: 60px; color: var(--sc-text-secondary); mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; margin-bottom: 12px; display: block; margin: 0 auto; } p { margin-bottom: 16px; } }
  `]
})
export class PayerRequestListComponent implements OnInit {
  requests = signal<any[]>([]);
  loading = signal(true);
  totalElements = signal(0);
  pageSize = 10;
  currentPage = 0;
  selectedStatus = '';

  columns = ['requestNumber', 'provider', 'patient', 'service', 'priority', 'status', 'aiScore', 'date', 'actions'];

  constructor(private requestService: RequestService) {}

  ngOnInit(): void { this.loadRequests(); }

  loadRequests(): void {
    this.loading.set(true);
    // Passing pagination parameters to getPayerRequests
    this.requestService.getPayerRequests(this.currentPage, this.pageSize).subscribe({
      next: (res: any) => {
        let items = res.data?.content || [];
        // Note: the backend API currently doesn't natively support filtering by status on Payer requests,
        // so we filter locally for this iteration just to give a functional UI.
        if (this.selectedStatus) {
          items = items.filter((r: any) => r.status === this.selectedStatus);
        }
        this.requests.set(items);
        this.totalElements.set(res.data?.totalElements || 0); // Note: local filtering might make this inaccurate if backend paginates.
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
