import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { RequestService, AuthorizationRequest } from '../../../core/services/request.service';

@Component({
  selector: 'app-payer-request-review',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatTabsModule,
    MatProgressBarModule, MatChipsModule, MatProgressSpinnerModule,
    MatExpansionModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDatepickerModule, MatNativeDateModule
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-nav">
          <a mat-icon-button routerLink="/payer/requests" id="btn-back">
            <mat-icon>arrow_back</mat-icon>
          </a>
          <div>
            <h1>Review Request: {{ request()?.requestNumber || 'Loading...' }}</h1>
            <p>Evaluate clinical information and AI assessment to make an authorization decision.</p>
          </div>
        </div>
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
        </div>

        <div class="review-layout">
          <!-- Left Column: Details -->
          <div class="review-main">
            <mat-tab-group class="detail-tabs" animationDuration="200ms">
              
              <!-- Tab 1: Request Info -->
              <mat-tab label="Clinical Details">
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
                          <span>Priority: <span [class]="getPriorityClass(request()!.priority)">{{ request()!.priority }}</span></span>
                        </div>
                        <div class="info-row">
                          <mat-icon>business</mat-icon>
                          <span>Provider: {{ request()!.providerName || '—' }} ({{ request()!.providerOrgName }})</span>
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
                          <mat-icon>code</mat-icon> Raw FHIR Resource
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
                      <div class="ai-review-panel">
                        <!-- Score Gauge -->
                        <div class="score-card glass">
                          <div class="score-header">
                            <div class="score-icon">
                              <mat-icon>psychology</mat-icon>
                            </div>
                            <div>
                              <h3>Provider AI Compliance Score</h3>
                              <p>Pre-submission check performed by Provider's AI</p>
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
                              Flagged Issues ({{ request()!.aiReview!.suggestions.length }})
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
                        }
                      </div>
                    } @else {
                      <div class="no-suggestions glass">
                        <mat-icon>info</mat-icon>
                        <p>No AI Review data attached to this request.</p>
                      </div>
                    }
                  </div>
                </ng-template>
              </mat-tab>

            </mat-tab-group>
          </div>

          <!-- Right Column: Payer Action Form -->
          <div class="review-sidebar">
            <div class="decision-card glass">
              <h3><mat-icon>gavel</mat-icon> Adjudication Decision</h3>
              
              @if (request()!.status === 'SUBMITTED' || request()!.status === 'NEEDS_INFO') {
                <form [formGroup]="decisionForm" (ngSubmit)="submitDecision()">
                  <mat-form-field class="full-width">
                    <mat-label>Decision</mat-label>
                    <mat-select formControlName="status" (selectionChange)="onStatusChange()">
                      <mat-option value="APPROVED">Approve Authorization</mat-option>
                      <mat-option value="REJECTED">Reject Authorization</mat-option>
                      <mat-option value="NEEDS_INFO">Request More Information</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <!-- Approval Fields -->
                  @if (decisionForm.get('status')?.value === 'APPROVED') {
                    <div class="conditional-fields">
                      <mat-form-field class="full-width">
                        <mat-label>Authorization Number</mat-label>
                        <input matInput formControlName="authorizationNumber" placeholder="AUTH-XXXX">
                        <mat-icon matSuffix>confirmation_number</mat-icon>
                      </mat-form-field>

                      <div class="date-range">
                        <mat-form-field class="full-width">
                          <mat-label>Effective Date</mat-label>
                          <input matInput [matDatepicker]="effDate" formControlName="effectiveDate">
                          <mat-datepicker-toggle matSuffix [for]="effDate"></mat-datepicker-toggle>
                          <mat-datepicker #effDate></mat-datepicker>
                        </mat-form-field>

                        <mat-form-field class="full-width">
                          <mat-label>Expiry Date</mat-label>
                          <input matInput [matDatepicker]="expDate" formControlName="expiryDate">
                          <mat-datepicker-toggle matSuffix [for]="expDate"></mat-datepicker-toggle>
                          <mat-datepicker #expDate></mat-datepicker>
                        </mat-form-field>
                      </div>
                    </div>
                  }

                  <!-- Rejection Fields -->
                  @if (decisionForm.get('status')?.value === 'REJECTED') {
                    <div class="conditional-fields">
                      <mat-form-field class="full-width">
                        <mat-label>Rejection Reason</mat-label>
                        <textarea matInput formControlName="rejectionReason" rows="4" 
                                  placeholder="Provide clinical rationale for rejection..."></textarea>
                      </mat-form-field>
                    </div>
                  }

                  <!-- Needs Info Fields -->
                  @if (decisionForm.get('status')?.value === 'NEEDS_INFO') {
                    <div class="conditional-fields">
                      <mat-form-field class="full-width">
                        <mat-label>Information Needed</mat-label>
                        <textarea matInput formControlName="rejectionReason" rows="4" 
                                  placeholder="Specify what additional records or details are required..."></textarea>
                      </mat-form-field>
                    </div>
                  }

                  <button mat-raised-button class="submit-btn" type="submit"
                          [disabled]="decisionForm.invalid || submitting()">
                    @if (submitting()) {
                      <mat-spinner diameter="20"></mat-spinner> Processing...
                    } @else {
                      <mat-icon>send</mat-icon> Submit Decision
                    }
                  </button>
                </form>
              } @else {
                <!-- Already Adjudicated -->
                <div class="adjudicated-state">
                  <div class="response-header"
                       [class.response-approved]="request()!.payerResponse?.status === 'APPROVED'"
                       [class.response-rejected]="request()!.payerResponse?.status === 'REJECTED'">
                    <mat-icon>{{ request()!.payerResponse?.status === 'APPROVED' ? 'check_circle' : 'cancel' }}</mat-icon>
                    <h4>{{ request()!.payerResponse?.status | titlecase }}</h4>
                  </div>
                  
                  @if (request()!.payerResponse?.authorizationNumber) {
                    <div class="auth-number">
                      <mat-icon>confirmation_number</mat-icon>
                      Auth #: <strong>{{ request()!.payerResponse!.authorizationNumber }}</strong>
                    </div>
                  }
                  
                  @if (request()!.payerResponse?.rejectionReason) {
                    <div class="rejection-reason">
                      <mat-icon>chat</mat-icon>
                      <p>{{ request()!.payerResponse!.rejectionReason }}</p>
                    </div>
                  }
                  
                  <div class="response-meta">
                    <span>Processed: {{ request()!.payerResponse?.createdAt | date:'medium' }}</span>
                    @if (request()!.payerResponse?.effectiveDate) {
                      <span>Valid: {{ request()!.payerResponse!.effectiveDate | date:'MMM d' }}
                        – {{ request()!.payerResponse!.expiryDate | date:'MMM d, yyyy' }}</span>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

      }
    </div>
  `,
  styles: [`
    .header-nav { display: flex; align-items: center; gap: 12px; }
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

    .review-layout {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 24px;
    }

    .detail-tabs { margin-top: 8px; }
    .tab-content { padding: 24px 0; }

    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    .info-card { padding: 20px; h3 { font-size: 14px; font-weight: 600; margin-bottom: 12px; color: var(--sc-text-secondary); text-transform: uppercase; letter-spacing: 0.08em; } }
    .info-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 14px; mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--sc-primary-400); } }

    .codes-section { padding: 20px; margin-bottom: 16px; h3 { font-size: 14px; font-weight: 600; margin-bottom: 16px; } }
    .codes-row { display: flex; gap: 32px; flex-wrap: wrap; }
    .code-label { font-size: 12px; color: var(--sc-text-secondary); text-transform: uppercase; letter-spacing: 0.08em; display: block; margin-bottom: 8px; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .icd-chip { background: rgba(0,150,136,0.15) !important; color: var(--sc-primary-400) !important; }
    .cpt-chip { background: rgba(98,0,234,0.15) !important; color: #b388ff !important; }
    .empty-codes { color: var(--sc-text-disabled); font-size: 14px; }

    .fhir-panel { background: var(--sc-surface-1) !important; border: 1px solid var(--sc-border) !important; }
    .fhir-json { font-size: 12px; font-family: 'Courier New', monospace; overflow: auto; max-height: 400px; padding: 16px; color: var(--sc-primary-300); }

    /* Decision Card Sidebar */
    .decision-card {
      padding: 24px;
      position: sticky;
      top: 24px;
      h3 { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 600; margin-bottom: 20px; mat-icon { color: var(--sc-primary-500); } }
    }
    .full-width { width: 100%; }
    .date-range { display: flex; gap: 12px; }
    .conditional-fields { margin-top: 8px; animation: fadeIn 0.3s ease-out; }
    
    .submit-btn {
      width: 100%;
      background: var(--sc-gradient-primary) !important;
      color: white !important; border-radius: 10px !important;
      height: 48px; display: flex; align-items: center; justify-content: center; gap: 8px;
      font-size: 15px; margin-top: 16px;
    }

    /* AI Review Styles */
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

    .suggestions-title { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; mat-icon { color: var(--sc-warning); } }
    .suggestion-item { display: flex; gap: 16px; padding: 16px; margin-bottom: 10px; border-left: 4px solid transparent; }
    .sug-error   { border-left-color: var(--sc-error); }
    .sug-warning { border-left-color: var(--sc-warning); }
    .sug-info    { border-left-color: var(--sc-info); }
    .sug-icon { flex-shrink: 0; }
    .sug-header { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
    .sug-field { font-size: 12px; font-family: monospace; color: var(--sc-primary-400); }
    .sug-message { font-size: 14px; color: var(--sc-text-secondary); }

    /* Adjudicated State */
    .adjudicated-state { padding-top: 12px; }
    .response-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; h4 { font-size: 1.2rem; font-weight: 700; margin: 0; } mat-icon { font-size: 28px; width: 28px; height: 28px; } }
    .response-approved { color: var(--sc-success); }
    .response-rejected { color: var(--sc-error); }
    .auth-number { display: flex; align-items: center; gap: 8px; font-size: 15px; margin-bottom: 16px; strong { color: var(--sc-primary-400); font-family: monospace; } }
    .rejection-reason { background: var(--sc-surface-2); border: 1px solid var(--sc-border); border-radius: 8px; padding: 12px; display: flex; gap: 8px; margin-bottom: 16px; mat-icon { color: var(--sc-text-secondary); font-size: 20px; width: 20px; height: 20px; } p { margin: 0; font-size: 14px; } }
    .response-meta { display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: var(--sc-text-secondary); }

    @media (max-width: 900px) {
      .review-layout { grid-template-columns: 1fr; }
      .info-grid { grid-template-columns: 1fr; }
    }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class PayerRequestReviewComponent implements OnInit {
  request = signal<AuthorizationRequest | null>(null);
  loading = signal(true);
  submitting = signal(false);

  decisionForm: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private requestService: RequestService,
    private snackBar: MatSnackBar
  ) {
    this.decisionForm = this.fb.group({
      status: ['', Validators.required],
      authorizationNumber: [''],
      effectiveDate: [''],
      expiryDate: [''],
      rejectionReason: ['']
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    this.requestService.getPayerRequestDetail(id).subscribe({
      next: (res: any) => {
        this.request.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onStatusChange(): void {
    const status = this.decisionForm.get('status')?.value;
    
    // Reset validators
    this.decisionForm.get('authorizationNumber')?.clearValidators();
    this.decisionForm.get('effectiveDate')?.clearValidators();
    this.decisionForm.get('expiryDate')?.clearValidators();
    this.decisionForm.get('rejectionReason')?.clearValidators();

    if (status === 'APPROVED') {
      this.decisionForm.get('authorizationNumber')?.setValidators([Validators.required]);
      this.decisionForm.get('effectiveDate')?.setValidators([Validators.required]);
      this.decisionForm.get('expiryDate')?.setValidators([Validators.required]);
    } else if (status === 'REJECTED' || status === 'NEEDS_INFO') {
      this.decisionForm.get('rejectionReason')?.setValidators([Validators.required]);
    }

    // Update validity
    Object.keys(this.decisionForm.controls).forEach(key => {
      this.decisionForm.get(key)?.updateValueAndValidity();
    });
  }

  submitDecision(): void {
    if (this.decisionForm.invalid || !this.request()) return;
    
    this.submitting.set(true);
    const reqId = this.request()!.id;
    const formValue = this.decisionForm.value;
    const status = formValue.status;

    if (status === 'NEEDS_INFO') {
      // Just update status and reason, it doesn't create a PayerResponse record yet
      this.requestService.updateRequestStatus(reqId, { 
        status: 'NEEDS_INFO',
        message: formValue.rejectionReason 
      }).subscribe({
        next: (res: any) => this.handleSuccess(res),
        error: (err: any) => this.handleError(err)
      });
    } else {
      // Create actual PayerResponse (Approve/Reject)
      const payload = {
        status: status,
        authorizationNumber: formValue.authorizationNumber,
        effectiveDate: formValue.effectiveDate ? new Date(formValue.effectiveDate).toISOString().split('T')[0] : null,
        expiryDate: formValue.expiryDate ? new Date(formValue.expiryDate).toISOString().split('T')[0] : null,
        rejectionReason: formValue.rejectionReason
      };

      this.requestService.respondToRequest(reqId, payload).subscribe({
        next: (res: any) => this.handleSuccess(res),
        error: (err: any) => this.handleError(err)
      });
    }
  }

  private handleSuccess(res: any): void {
    this.request.set(res.data);
    this.submitting.set(false);
    this.snackBar.open('Decision submitted successfully!', '', { duration: 4000 });
    // Navigate back to queue after a brief delay
    setTimeout(() => {
      this.router.navigate(['/payer/dashboard']);
    }, 1500);
  }

  private handleError(err: any): void {
    this.submitting.set(false);
    this.snackBar.open(err.error?.message || 'Failed to submit decision.', 'Close');
  }

  formatJson(json: string): string {
    if (!json) return '';
    try { return JSON.stringify(JSON.parse(json), null, 2); }
    catch { return json; }
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      'APPROVED': 'check_circle', 'REJECTED': 'cancel',
      'SUBMITTED': 'assignment', 'PENDING_AI_REVIEW': 'psychology',
      'NEEDS_INFO': 'help', 'DRAFT': 'edit'
    };
    return icons[status] || 'info';
  }

  getStatusMessage(status: string): string {
    const msgs: Record<string, string> = {
      'SUBMITTED': 'Ready for your review.',
      'APPROVED': 'You have approved this authorization.',
      'REJECTED': 'You have rejected this authorization.',
      'NEEDS_INFO': 'Waiting on additional information from provider.'
    };
    return msgs[status] || status;
  }

  getPriorityClass(priority: string): string {
    return priority === 'STAT' ? 'badge badge--rejected'
         : priority === 'URGENT' ? 'badge badge--needsinfo'
         : 'badge badge--draft';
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
