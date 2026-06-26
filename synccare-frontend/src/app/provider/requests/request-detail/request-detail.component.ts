import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RequestService, AuthorizationRequest, AiSuggestion } from '../../../core/services/request.service';

@Component({
  selector: 'app-request-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    MatCardModule, MatButtonModule, MatIconModule, MatTabsModule,
    MatProgressBarModule, MatDividerModule, MatChipsModule,
    MatProgressSpinnerModule, MatExpansionModule
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-nav">
          <a mat-icon-button routerLink="/provider/requests" id="btn-back">
            <mat-icon>arrow_back</mat-icon>
          </a>
          <div>
            <h1>{{ request()?.requestNumber || 'Request Detail' }}</h1>
            <p>Authorization request details and AI review</p>
          </div>
        </div>

        @if (request()?.status === 'AI_REVIEWED' || request()?.status === 'DRAFT') {
          <button mat-raised-button class="submit-btn"
                  id="btn-submit-request"
                  [disabled]="submitting()"
                  (click)="submitRequest()">
            @if (submitting()) {
              <mat-spinner diameter="18"></mat-spinner>
            } @else {
              <mat-icon>send</mat-icon>
            }
            Submit to Payer
          </button>
        }
      </div>

      @if (loading()) {
        <div class="loading-center">
          <mat-spinner></mat-spinner>
        </div>
      } @else if (request()) {
        <!-- Status Banner -->
        <div class="status-banner glass"
             [class.banner-approved]="request()!.status === 'APPROVED'"
             [class.banner-rejected]="request()!.status === 'REJECTED'"
             [class.banner-pending]="request()!.status === 'SUBMITTED'">
          <mat-icon>{{ getStatusIcon(request()!.status) }}</mat-icon>
          <div>
            <strong>Status: {{ request()!.status | titlecase }}</strong>
            <span>{{ getStatusMessage(request()!.status) }}</span>
          </div>
          <span [class]="getStatusBadgeClass(request()!.status)">
            {{ request()!.status | titlecase }}
          </span>
        </div>

        <mat-tab-group class="detail-tabs" animationDuration="200ms">

          <!-- Tab 1: Request Info -->
          <mat-tab label="Request Info">
            <ng-template matTabContent>
              <div class="tab-content">
                <div class="info-grid">
                  <div class="info-card glass">
                    <h3>Patient Information</h3>
                    <div class="info-row">
                      <mat-icon>person</mat-icon>
                      <span>{{ request()!.patientName || 'Not provided' }}</span>
                    </div>
                    <div class="info-row">
                      <mat-icon>cake</mat-icon>
                      <span>{{ (request()!.patientDob | date:'MMM d, yyyy') || 'Not provided' }}</span>
                    </div>
                    <div class="info-row">
                      <mat-icon>badge</mat-icon>
                      <span>Member ID: {{ request()!.patientMemberId || '—' }}</span>
                    </div>
                  </div>

                  <div class="info-card glass">
                    <h3>Service Details</h3>
                    <div class="info-row">
                      <mat-icon>medical_services</mat-icon>
                      <span>{{ request()!.serviceType || 'Not specified' }}</span>
                    </div>
                    <div class="info-row">
                      <mat-icon>priority_high</mat-icon>
                      <span>Priority: {{ request()!.priority }}</span>
                    </div>
                    <div class="info-row">
                      <mat-icon>business</mat-icon>
                      <span>Payer: {{ request()!.payerOrgName || '—' }}</span>
                    </div>
                  </div>
                </div>

                <!-- Codes -->
                <div class="codes-section glass">
                  <h3>Diagnosis &amp; Service Codes</h3>
                  <div class="codes-row">
                    <div class="code-group">
                      <span class="code-label">ICD-10 Codes</span>
                      <div class="chips">
                        @for (code of request()!.icdCodes || []; track code) {
                          <mat-chip class="icd-chip">{{ code }}</mat-chip>
                        }
                        @if (!request()?.icdCodes?.length) {
                          <span class="empty-codes">None specified</span>
                        }
                      </div>
                    </div>
                    <div class="code-group">
                      <span class="code-label">CPT Codes</span>
                      <div class="chips">
                        @for (code of request()!.cptCodes || []; track code) {
                          <mat-chip class="cpt-chip">{{ code }}</mat-chip>
                        }
                        @if (!request()?.cptCodes?.length) {
                          <span class="empty-codes">None specified</span>
                        }
                      </div>
                    </div>
                  </div>
                </div>

                <!-- FHIR Resource -->
                <mat-expansion-panel class="fhir-panel glass">
                  <mat-expansion-panel-header>
                    <mat-panel-title>
                      <mat-icon>code</mat-icon> Raw FHIR Resource (CoverageEligibilityRequest)
                    </mat-panel-title>
                  </mat-expansion-panel-header>
                  <pre class="fhir-json">{{ formatJson(request()!.fhirResource) }}</pre>
                </mat-expansion-panel>
              </div>
            </ng-template>
          </mat-tab>

          <!-- Tab 2: AI Review -->
          <mat-tab label="AI Copilot Review">
            <ng-template matTabContent>
              <div class="tab-content">
                @if (request()!.aiReview) {
                  <div class="ai-review-panel ai-panel-enter">
                    <!-- Score Gauge -->
                    <div class="score-card glass">
                      <div class="score-header">
                        <div class="score-icon">
                          <mat-icon>psychology</mat-icon>
                        </div>
                        <div>
                          <h3>Compliance Score</h3>
                          <p>AI-powered FHIR R4 compliance assessment</p>
                        </div>
                      </div>
                      <div class="score-display">
                        <span class="score-value"
                              [class.score-high]="request()!.aiReview!.complianceScore >= 80"
                              [class.score-med]="request()!.aiReview!.complianceScore >= 50 && request()!.aiReview!.complianceScore < 80"
                              [class.score-low]="request()!.aiReview!.complianceScore < 50">
                          {{ request()!.aiReview!.complianceScore }}
                        </span>
                        <span class="score-max">/100</span>
                      </div>
                      <mat-progress-bar
                        [value]="request()!.aiReview!.complianceScore"
                        [color]="getScoreColor(request()!.aiReview!.complianceScore)"
                        class="score-bar">
                      </mat-progress-bar>
                      <p class="assessment-text">{{ request()!.aiReview!.overallAssessment }}</p>
                    </div>

                    <!-- Suggestions -->
                    @if (request()?.aiReview?.suggestions && request()!.aiReview!.suggestions.length > 0) {
                      <div class="suggestions-list">
                        <h3 class="suggestions-title">
                          <mat-icon>lightbulb</mat-icon>
                          AI Suggestions ({{ request()!.aiReview!.suggestions.length }})
                        </h3>
                        @for (suggestion of request()!.aiReview!.suggestions; track suggestion.code) {
                          <div class="suggestion-item glass"
                               [class.sug-error]="suggestion.severity === 'ERROR'"
                               [class.sug-warning]="suggestion.severity === 'WARNING'"
                               [class.sug-info]="suggestion.severity === 'INFO'">
                            <mat-icon class="sug-icon">{{ getSuggestionIcon(suggestion.severity) }}</mat-icon>
                            <div class="sug-content">
                              <div class="sug-header">
                                <span class="sug-field">{{ suggestion.field }}</span>
                                <span [class]="getSeverityBadgeClass(suggestion.severity)">
                                  {{ suggestion.severity }}
                                </span>
                              </div>
                              <p class="sug-message">{{ suggestion.message }}</p>
                            </div>
                          </div>
                        }
                      </div>
                    } @else {
                      <div class="no-suggestions glass">
                        <mat-icon>check_circle</mat-icon>
                        <p>No issues detected! Request looks good for submission.</p>
                      </div>
                    }
                  </div>
                } @else {
                  <div class="ai-pending glass">
                    <mat-spinner diameter="32"></mat-spinner>
                    <p>AI review in progress...</p>
                  </div>
                }
              </div>
            </ng-template>
          </mat-tab>

          <!-- Tab 3: Payer Response -->
          <mat-tab label="Payer Response">
            <ng-template matTabContent>
              <div class="tab-content">
                @if (request()!.payerResponse) {
                  <div class="payer-response glass">
                    <div class="response-header"
                         [class.response-approved]="request()!.payerResponse!.status === 'APPROVED'"
                         [class.response-rejected]="request()!.payerResponse!.status === 'REJECTED'">
                      <mat-icon>{{ request()!.payerResponse!.status === 'APPROVED' ? 'check_circle' : 'cancel' }}</mat-icon>
                      <h3>{{ request()!.payerResponse!.status | titlecase }}</h3>
                    </div>
                    @if (request()!.payerResponse!.authorizationNumber) {
                      <div class="auth-number">
                        <mat-icon>confirmation_number</mat-icon>
                        Auth #: <strong>{{ request()!.payerResponse!.authorizationNumber }}</strong>
                      </div>
                    }
                    @if (request()!.payerResponse!.rejectionReason) {
                      <div class="rejection-reason">
                        <mat-icon>warning</mat-icon>
                        <p>{{ request()!.payerResponse!.rejectionReason }}</p>
                      </div>
                    }
                    <div class="response-meta">
                      <span>Responded: {{ request()!.payerResponse!.createdAt | date:'medium' }}</span>
                      @if (request()!.payerResponse!.effectiveDate) {
                        <span>Valid: {{ request()!.payerResponse!.effectiveDate | date:'MMM d' }}
                          – {{ request()!.payerResponse!.expiryDate | date:'MMM d, yyyy' }}</span>
                      }
                    </div>
                  </div>
                } @else {
                  <div class="no-response glass">
                    <mat-icon>hourglass_empty</mat-icon>
                    <p>Awaiting payer response.</p>
                  </div>
                }
              </div>
            </ng-template>
          </mat-tab>
        </mat-tab-group>
      }
    </div>
  `,
  styles: [`
    .header-nav { display: flex; align-items: center; gap: 12px; }
    .submit-btn {
      background: var(--sc-gradient-primary) !important;
      color: white !important; border-radius: 10px !important;
      height: 44px; display: flex; align-items: center; gap: 8px;
    }
    .loading-center { display: flex; justify-content: center; padding: 80px; }

    .status-banner {
      display: flex; align-items: center; gap: 16px;
      padding: 16px 20px; margin-bottom: 24px;
      border-radius: 12px;
      strong { display: block; font-size: 15px; }
      span { font-size: 13px; color: var(--sc-text-secondary); }
      mat-icon { font-size: 28px; width: 28px; height: 28px; }
    }
    .banner-approved { border-left: 4px solid var(--sc-success); }
    .banner-rejected { border-left: 4px solid var(--sc-error); }
    .banner-pending  { border-left: 4px solid var(--sc-info); }

    .detail-tabs { margin-top: 8px; }
    .tab-content { padding: 24px 0; }

    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    .info-card { padding: 20px; h3 { font-size: 14px; font-weight: 600; margin-bottom: 12px; color: var(--sc-text-secondary); text-transform: uppercase; letter-spacing: 0.08em; } }
    .info-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 14px; mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--sc-primary-400); } }

    .codes-section { padding: 20px; margin-bottom: 16px; h3 { font-size: 14px; font-weight: 600; margin-bottom: 16px; } }
    .codes-row { display: flex; gap: 32px; flex-wrap: wrap; }
    .code-group { }
    .code-label { font-size: 12px; color: var(--sc-text-secondary); text-transform: uppercase; letter-spacing: 0.08em; display: block; margin-bottom: 8px; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .icd-chip { background: rgba(0,150,136,0.15) !important; color: var(--sc-primary-400) !important; }
    .cpt-chip { background: rgba(98,0,234,0.15) !important; color: #b388ff !important; }
    .empty-codes { color: var(--sc-text-disabled); font-size: 14px; }

    .fhir-panel { background: var(--sc-surface-1) !important; border: 1px solid var(--sc-border) !important; }
    .fhir-json { font-size: 12px; font-family: 'Courier New', monospace; overflow: auto; max-height: 400px; padding: 16px; color: var(--sc-primary-300); }

    .ai-review-panel { }
    .score-card { padding: 24px; margin-bottom: 20px; }
    .score-header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .score-icon { width: 48px; height: 48px; background: rgba(98,0,234,0.15); border-radius: 12px; display: flex; align-items: center; justify-content: center; mat-icon { color: #b388ff; } }
    .score-icon h3 { font-size: 16px; font-weight: 600; }
    .score-icon p { font-size: 13px; color: var(--sc-text-secondary); }
    .score-display { display: flex; align-items: baseline; gap: 4px; margin-bottom: 12px; }
    .score-value { font-size: 4rem; font-weight: 800; line-height: 1; }
    .score-high { color: var(--sc-success); }
    .score-med { color: var(--sc-warning); }
    .score-low { color: var(--sc-error); }
    .score-max { font-size: 1.5rem; color: var(--sc-text-secondary); }
    .score-bar { height: 6px !important; border-radius: 100px; margin-bottom: 16px; }
    .assessment-text { color: var(--sc-text-secondary); font-size: 14px; line-height: 1.6; }

    .suggestions-list { }
    .suggestions-title { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; mat-icon { color: var(--sc-warning); } }
    .suggestion-item { display: flex; gap: 16px; padding: 16px; margin-bottom: 10px; border-left: 4px solid transparent; }
    .sug-error   { border-left-color: var(--sc-error); }
    .sug-warning { border-left-color: var(--sc-warning); }
    .sug-info    { border-left-color: var(--sc-info); }
    .sug-icon { flex-shrink: 0; }
    .sug-header { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
    .sug-field { font-size: 12px; font-family: monospace; color: var(--sc-primary-400); }
    .sug-message { font-size: 14px; color: var(--sc-text-secondary); }
    .no-suggestions { padding: 40px; text-align: center; color: var(--sc-success); mat-icon { font-size: 40px; width: 40px; height: 40px; margin-bottom: 12px; } }

    .ai-pending { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 60px; }

    .payer-response { padding: 28px; }
    .response-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; h3 { font-size: 1.3rem; font-weight: 700; } mat-icon { font-size: 32px; width: 32px; height: 32px; } }
    .response-approved { color: var(--sc-success); }
    .response-rejected { color: var(--sc-error); }
    .auth-number { display: flex; align-items: center; gap: 8px; font-size: 15px; margin-bottom: 12px; strong { color: var(--sc-primary-400); font-family: monospace; } }
    .rejection-reason { background: rgba(255,23,68,0.08); border: 1px solid rgba(255,23,68,0.2); border-radius: 8px; padding: 12px; display: flex; gap: 8px; margin-bottom: 16px; mat-icon { color: var(--sc-error); } }
    .response-meta { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--sc-text-secondary); }
    .no-response { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px; color: var(--sc-text-secondary); mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; } }

    @media (max-width: 600px) {
      .info-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class RequestDetailComponent implements OnInit {
  request = signal<AuthorizationRequest | null>(null);
  loading = signal(true);
  submitting = signal(false);

  constructor(
    private route: ActivatedRoute,
    private requestService: RequestService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    this.requestService.getRequestDetail(id).subscribe({
      next: (res: any) => {
        this.request.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  submitRequest(): void {
    if (!this.request()) return;
    this.submitting.set(true);

    this.requestService.submitRequest(this.request()!.id).subscribe({
      next: (res: any) => {
        this.request.set(res.data);
        this.submitting.set(false);
        this.snackBar.open('Request submitted to payer successfully!', '', { duration: 4000 });
      },
      error: (err: any) => {
        this.submitting.set(false);
        this.snackBar.open(err.error?.message || 'Failed to submit request.', 'Close');
      }
    });
  }

  formatJson(json: string): string {
    try { return JSON.stringify(JSON.parse(json), null, 2); }
    catch { return json; }
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      'APPROVED': 'check_circle', 'REJECTED': 'cancel',
      'SUBMITTED': 'send', 'PENDING_AI_REVIEW': 'psychology',
      'NEEDS_INFO': 'help', 'DRAFT': 'edit'
    };
    return icons[status] || 'info';
  }

  getStatusMessage(status: string): string {
    const msgs: Record<string, string> = {
      'DRAFT': 'Request is saved as draft.',
      'PENDING_AI_REVIEW': 'AI Copilot is reviewing your request...',
      'AI_REVIEWED': 'Review complete. Ready to submit to payer.',
      'SUBMITTED': 'Submitted to payer. Awaiting response.',
      'APPROVED': 'Authorization approved by payer.',
      'REJECTED': 'Authorization rejected. See payer response for details.',
      'NEEDS_INFO': 'Payer requires additional information.'
    };
    return msgs[status] || status;
  }

  getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      'APPROVED': 'badge badge--approved', 'REJECTED': 'badge badge--rejected',
      'SUBMITTED': 'badge badge--submitted', 'DRAFT': 'badge badge--draft',
      'PENDING_AI_REVIEW': 'badge badge--ai', 'AI_REVIEWED': 'badge badge--ai',
      'NEEDS_INFO': 'badge badge--needsinfo'
    };
    return map[status] || 'badge badge--draft';
  }

  getSuggestionIcon(severity: string): string {
    return severity === 'ERROR' ? 'error' : severity === 'WARNING' ? 'warning' : 'info';
  }

  getSeverityBadgeClass(severity: string): string {
    return severity === 'ERROR' ? 'badge badge--rejected'
         : severity === 'WARNING' ? 'badge badge--needsinfo'
         : 'badge badge--submitted';
  }

  getScoreColor(score: number): 'primary' | 'accent' | 'warn' {
    return score >= 80 ? 'primary' : score >= 50 ? 'accent' : 'warn';
  }
}
