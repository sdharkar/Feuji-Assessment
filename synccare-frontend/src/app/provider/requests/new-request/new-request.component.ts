import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { MatChipInputEvent } from '@angular/material/chips';
import { HttpClient } from '@angular/common/http';
import { RequestService } from '../../../core/services/request.service';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-new-request',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatStepperModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatSelectModule,
    MatDatepickerModule, MatNativeDateModule, MatChipsModule,
    MatProgressSpinnerModule, MatProgressBarModule,
    MatCardModule, MatDividerModule
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-nav">
          <a mat-icon-button routerLink="/provider/requests" id="btn-back">
            <mat-icon>arrow_back</mat-icon>
          </a>
          <div>
            <h1>New Authorization Request</h1>
            <p>Submit a FHIR-compliant CoverageEligibilityRequest</p>
          </div>
        </div>
      </div>

      <mat-stepper [linear]="true" orientation="horizontal" #stepper>

        <!-- Step 1: Patient & Service -->
        <mat-step [stepControl]="patientForm" label="Patient & Service">
          <form [formGroup]="patientForm" class="step-content">
            <div class="form-grid-2">
              <mat-form-field>
                <mat-label>Patient Full Name</mat-label>
                <input matInput formControlName="patientName" placeholder="John Smith" id="patient-name">
                <mat-icon matSuffix>person</mat-icon>
              </mat-form-field>

              <mat-form-field>
                <mat-label>Date of Birth</mat-label>
                <input matInput [matDatepicker]="dob" formControlName="patientDob" id="patient-dob">
                <mat-datepicker-toggle matSuffix [for]="dob"></mat-datepicker-toggle>
                <mat-datepicker #dob></mat-datepicker>
              </mat-form-field>

              <mat-form-field>
                <mat-label>Member ID</mat-label>
                <input matInput formControlName="patientMemberId" placeholder="BCX123456789" id="member-id">
                <mat-icon matSuffix>badge</mat-icon>
              </mat-form-field>

              <mat-form-field>
                <mat-label>Priority</mat-label>
                <mat-select formControlName="priority" id="select-priority">
                  <mat-option value="ROUTINE">Routine</mat-option>
                  <mat-option value="URGENT">Urgent</mat-option>
                  <mat-option value="STAT">STAT</mat-option>
                </mat-select>
              </mat-form-field>
            </div>

            <mat-form-field class="full-width">
              <mat-label>Service Type</mat-label>
              <input matInput formControlName="serviceType" placeholder="e.g., MRI Lumbar Spine" id="service-type">
              <mat-icon matSuffix>medical_services</mat-icon>
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>Target Payer Organization</mat-label>
              <mat-select formControlName="payerOrgId" id="select-payer">
                @for (org of payers(); track org.id) {
                  <mat-option [value]="org.id">{{ org.name }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <!-- ICD-10 Codes -->
            <div class="code-input-group">
              <label class="code-label">ICD-10 Diagnosis Codes</label>
              <mat-chip-grid #icdGrid>
                @for (code of icdCodes(); track code) {
                  <mat-chip-row (removed)="removeCode('icd', code)">
                    {{ code }}
                    <button matChipRemove><mat-icon>cancel</mat-icon></button>
                  </mat-chip-row>
                }
                <input placeholder="Add ICD code (e.g., M54.5)" id="icd-input"
                       [matChipInputFor]="icdGrid"
                       [matChipInputSeparatorKeyCodes]="separatorKeyCodes"
                       (matChipInputTokenEnd)="addCode('icd', $event)" />
              </mat-chip-grid>
            </div>

            <!-- CPT Codes -->
            <div class="code-input-group">
              <label class="code-label">CPT Service Codes</label>
              <mat-chip-grid #cptGrid>
                @for (code of cptCodes(); track code) {
                  <mat-chip-row (removed)="removeCode('cpt', code)">
                    {{ code }}
                    <button matChipRemove><mat-icon>cancel</mat-icon></button>
                  </mat-chip-row>
                }
                <input placeholder="Add CPT code (e.g., 72148)" id="cpt-input"
                       [matChipInputFor]="cptGrid"
                       [matChipInputSeparatorKeyCodes]="separatorKeyCodes"
                       (matChipInputTokenEnd)="addCode('cpt', $event)" />
              </mat-chip-grid>
            </div>

            <div class="step-actions">
              <button mat-raised-button class="next-btn" matStepperNext
                      id="btn-step1-next"
                      [disabled]="patientForm.invalid">
                Next: FHIR Resource <mat-icon>arrow_forward</mat-icon>
              </button>
            </div>
          </form>
        </mat-step>

        <!-- Step 2: FHIR Resource -->
        <mat-step [stepControl]="fhirForm" label="FHIR Resource">
          <form [formGroup]="fhirForm" class="step-content">
            <div class="fhir-header">
              <div>
                <h3>CoverageEligibilityRequest (JSON)</h3>
                <p>Paste or edit the FHIR R4 resource. Use the template as a starting point.</p>
              </div>
              <button mat-stroked-button type="button" (click)="loadTemplate()" id="btn-load-template">
                <mat-icon>content_copy</mat-icon> Load Template
              </button>
            </div>

            <mat-form-field class="full-width fhir-editor">
              <mat-label>FHIR Resource JSON</mat-label>
              <textarea matInput formControlName="fhirResource" id="fhir-input"
                        rows="20" class="fhir-textarea"
                        placeholder="{ &quot;resourceType&quot;: &quot;CoverageEligibilityRequest&quot;, ... }">
              </textarea>
              @if (fhirForm.get('fhirResource')?.hasError('required')) {
                <mat-error>FHIR resource is required</mat-error>
              }
            </mat-form-field>

            <!-- Quick AI Review -->
            <div class="quick-review-section">
              <button mat-stroked-button type="button" (click)="runQuickReview()" id="btn-quick-review"
                      [disabled]="!fhirForm.get('fhirResource')?.value || reviewLoading()">
                @if (reviewLoading()) {
                  <mat-spinner diameter="16"></mat-spinner>
                } @else {
                  <mat-icon>psychology</mat-icon>
                }
                Quick AI Review
              </button>

              @if (quickReviewResult()) {
                <div class="quick-review-result glass">
                  <div class="review-score">
                    <mat-icon>psychology</mat-icon>
                    <span class="score" [class.score-good]="quickReviewResult().complianceScore >= 80"
                                       [class.score-bad]="quickReviewResult().complianceScore < 50">
                      Score: {{ quickReviewResult().complianceScore }}/100
                    </span>
                  </div>
                  <mat-progress-bar [value]="quickReviewResult().complianceScore"
                    [color]="quickReviewResult().complianceScore >= 80 ? 'primary' : 'warn'">
                  </mat-progress-bar>
                  @if (quickReviewResult().suggestions?.length > 0) {
                    <div class="quick-issues">
                      <strong>{{ quickReviewResult().suggestions.length }} issue(s) found:</strong>
                      @for (s of quickReviewResult().suggestions?.slice(0, 3); track s.code) {
                        <p class="quick-issue-item">⚠ {{ s.message }}</p>
                      }
                    </div>
                  } @else {
                    <p class="all-good">✓ No issues detected!</p>
                  }
                </div>
              }
            </div>

            <div class="step-actions">
              <button mat-stroked-button matStepperPrevious>
                <mat-icon>arrow_back</mat-icon> Back
              </button>
              <button mat-raised-button class="next-btn" matStepperNext
                      id="btn-step2-next"
                      [disabled]="fhirForm.invalid">
                Next: Review & Submit <mat-icon>arrow_forward</mat-icon>
              </button>
            </div>
          </form>
        </mat-step>

        <!-- Step 3: Review & Submit -->
        <mat-step label="Review & Submit">
          <div class="step-content review-step">
            <div class="review-summary glass">
              <h3><mat-icon>summarize</mat-icon> Request Summary</h3>
              <div class="summary-grid">
                <div class="summary-item">
                  <span class="s-label">Patient</span>
                  <span class="s-value">{{ patientForm.get('patientName')?.value || '—' }}</span>
                </div>
                <div class="summary-item">
                  <span class="s-label">Service</span>
                  <span class="s-value">{{ patientForm.get('serviceType')?.value || '—' }}</span>
                </div>
                <div class="summary-item">
                  <span class="s-label">Priority</span>
                  <span class="s-value">{{ patientForm.get('priority')?.value }}</span>
                </div>
                <div class="summary-item">
                  <span class="s-label">ICD-10 Codes</span>
                  <span class="s-value">{{ icdCodes().join(', ') || '—' }}</span>
                </div>
                <div class="summary-item">
                  <span class="s-label">CPT Codes</span>
                  <span class="s-value">{{ cptCodes().join(', ') || '—' }}</span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <mat-icon>info</mat-icon>
              <p>Submitting will trigger an AI Copilot review. You can review the AI suggestions before sending to the payer.</p>
            </div>

            <div class="step-actions">
              <button mat-stroked-button matStepperPrevious>
                <mat-icon>arrow_back</mat-icon> Back
              </button>
              <button mat-raised-button class="submit-btn" id="btn-final-submit"
                      [disabled]="submitting()"
                      (click)="submitRequest()">
                @if (submitting()) {
                  <mat-spinner diameter="20"></mat-spinner> Creating...
                } @else {
                  <mat-icon>send</mat-icon> Create Request & Start AI Review
                }
              </button>
            </div>
          </div>
        </mat-step>
      </mat-stepper>
    </div>
  `,
  styles: [`
    .header-nav { display: flex; align-items: center; gap: 12px; }

    mat-stepper { background: transparent !important; border-radius: 16px; }

    .step-content { padding: 28px 0; display: flex; flex-direction: column; gap: 16px; }

    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

    .full-width { width: 100%; }

    .code-input-group {
      border: 1px solid var(--sc-border);
      border-radius: 10px;
      padding: 12px 16px;
      transition: border-color 0.2s;
      &:focus-within { border-color: var(--sc-primary-500); }
    }
    .code-label { font-size: 12px; color: var(--sc-text-secondary); display: block; margin-bottom: 8px; }

    .fhir-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 8px; h3 { font-size: 16px; font-weight: 600; } p { font-size: 13px; color: var(--sc-text-secondary); } }

    .fhir-editor { width: 100%; }
    .fhir-textarea { font-family: 'Courier New', monospace; font-size: 13px; min-height: 300px; color: var(--sc-primary-300); }

    .quick-review-section { display: flex; flex-direction: column; gap: 12px; }
    .quick-review-result { padding: 16px; }
    .review-score { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; mat-icon { color: var(--sc-accent-500); } }
    .score { font-weight: 600; }
    .score-good { color: var(--sc-success); }
    .score-bad { color: var(--sc-error); }
    .quick-issues { margin-top: 8px; font-size: 13px; }
    .quick-issue-item { color: var(--sc-warning); margin-top: 4px; }
    .all-good { color: var(--sc-success); font-size: 13px; margin-top: 8px; }

    .review-step { }
    .review-summary { padding: 24px; h3 { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; } }
    .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .summary-item { }
    .s-label { display: block; font-size: 11px; color: var(--sc-text-secondary); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 4px; }
    .s-value { font-size: 15px; font-weight: 500; }

    .info-box { display: flex; gap: 12px; padding: 16px; background: rgba(0,176,255,0.08); border: 1px solid rgba(0,176,255,0.2); border-radius: 10px; mat-icon { color: var(--sc-info); flex-shrink: 0; } p { font-size: 14px; color: var(--sc-text-secondary); } }

    .step-actions { display: flex; gap: 12px; margin-top: 8px; }
    .next-btn, .submit-btn {
      background: var(--sc-gradient-primary) !important;
      color: white !important; border-radius: 10px !important;
      display: flex; align-items: center; gap: 6px;
    }

    @media (max-width: 600px) {
      .form-grid-2 { grid-template-columns: 1fr; }
      .summary-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class NewRequestComponent implements OnInit {
  patientForm: FormGroup;
  fhirForm: FormGroup;
  icdCodes = signal<string[]>([]);
  cptCodes = signal<string[]>([]);
  payers = signal<any[]>([]);
  submitting = signal(false);
  reviewLoading = signal(false);
  quickReviewResult = signal<any>(null);
  readonly separatorKeyCodes = [ENTER, COMMA];

  private fhirTemplate = '';

  constructor(
    private fb: FormBuilder,
    private requestService: RequestService,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar,
    private http: HttpClient
  ) {
    this.patientForm = this.fb.group({
      patientName: ['', Validators.required],
      patientDob: [''],
      patientMemberId: [''],
      priority: ['ROUTINE'],
      serviceType: [''],
      payerOrgId: ['', Validators.required]
    });

    this.fhirForm = this.fb.group({
      fhirResource: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    // Load available payer organizations
    this.http.get<any>(`${environment.apiUrl}/api/auth/organizations?type=PAYER`).subscribe({
      next: (res) => this.payers.set(res.data || []),
      error: () => this.payers.set([])
    });

    // Load FHIR template
    this.http.get('/assets/fhir-template.json', { responseType: 'text' }).subscribe({
      next: (tpl) => this.fhirTemplate = tpl,
      error: () => {} // Template not required
    });
  }

  addCode(type: 'icd' | 'cpt', event: MatChipInputEvent): void {
    const value = (event.value || '').trim().toUpperCase();
    if (value) {
      if (type === 'icd') this.icdCodes.update(c => [...c, value]);
      else this.cptCodes.update(c => [...c, value]);
    }
    event.chipInput!.clear();
  }

  removeCode(type: 'icd' | 'cpt', code: string): void {
    if (type === 'icd') this.icdCodes.update(c => c.filter(x => x !== code));
    else this.cptCodes.update(c => c.filter(x => x !== code));
  }

  loadTemplate(): void {
    if (this.fhirTemplate) {
      this.fhirForm.patchValue({ fhirResource: this.fhirTemplate });
    } else {
      // Default minimal template
      const template = {
        resourceType: 'CoverageEligibilityRequest',
        status: 'active',
        purpose: ['auth-requirements'],
        patient: { reference: 'Patient/pat-001', display: this.patientForm.get('patientName')?.value || 'Patient Name' },
        created: new Date().toISOString().split('T')[0],
        insurer: { reference: 'Organization/payer-001' },
        insurance: [{ focal: true, coverage: { reference: 'Coverage/cov-001' } }]
      };
      this.fhirForm.patchValue({ fhirResource: JSON.stringify(template, null, 2) });
    }
  }

  runQuickReview(): void {
    const fhirJson = this.fhirForm.get('fhirResource')?.value;
    if (!fhirJson) return;

    this.reviewLoading.set(true);
    this.requestService.quickReview(fhirJson).subscribe({
      next: (res: any) => {
        this.quickReviewResult.set(res.data);
        this.reviewLoading.set(false);
      },
      error: () => this.reviewLoading.set(false)
    });
  }

  submitRequest(): void {
    this.submitting.set(true);

    const payload = {
      ...this.patientForm.value,
      fhirResource: this.fhirForm.get('fhirResource')?.value,
      icdCodes: this.icdCodes(),
      cptCodes: this.cptCodes()
    };

    this.requestService.createRequest(payload).subscribe({
      next: (res: any) => {
        this.snackBar.open('Request created! AI review is in progress.', '', { duration: 4000 });
        this.router.navigate(['/provider/requests', res.data.id]);
      },
      error: (err: any) => {
        this.submitting.set(false);
        this.snackBar.open(err.error?.message || 'Failed to create request.', 'Close');
      }
    });
  }
}
