import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AuthorizationRequest {
  id: string;
  requestNumber: string;
  status: string;
  priority: string;
  serviceType: string;
  patientName: string;
  patientDob: string;
  patientMemberId: string;
  icdCodes: string[];
  cptCodes: string[];
  fhirResource: string;
  notes: string;
  providerId: string;
  providerName: string;
  providerOrgId: string;
  providerOrgName: string;
  payerOrgId: string;
  payerOrgName: string;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
  aiReview?: AiReview;
  payerResponse?: PayerResponse;
}

export interface AiReview {
  id: string;
  complianceScore: number;
  overallAssessment: string;
  suggestions: AiSuggestion[];
  status: string;
  createdAt: string;
}

export interface AiSuggestion {
  field: string;
  message: string;
  severity: 'ERROR' | 'WARNING' | 'INFO';
  code: string;
  source?: string;
}

export interface PayerResponse {
  id: string;
  status: string;
  authorizationNumber: string;
  effectiveDate: string;
  expiryDate: string;
  rejectionReason: string;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class RequestService {
  private readonly PROVIDER_API = `${environment.apiUrl}/api/provider`;
  private readonly PAYER_API = `${environment.apiUrl}/api/payer`;

  constructor(private http: HttpClient) {}

  // ─── Provider APIs ───────────────────────────────────────

  createRequest(data: any): Observable<any> {
    return this.http.post(`${this.PROVIDER_API}/requests`, data);
  }

  submitRequest(id: string): Observable<any> {
    return this.http.post(`${this.PROVIDER_API}/requests/${id}/submit`, {});
  }

  getProviderRequests(page = 0, size = 10, status?: string): Observable<any> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    return this.http.get(`${this.PROVIDER_API}/requests`, { params });
  }

  getRequestDetail(id: string): Observable<any> {
    return this.http.get(`${this.PROVIDER_API}/requests/${id}`);
  }

  quickReview(fhirResource: string): Observable<any> {
    return this.http.post(`${this.PROVIDER_API}/requests/quick-review`, { fhirResource });
  }

  getProviderDashboardStats(): Observable<any> {
    return this.http.get(`${this.PROVIDER_API}/dashboard/stats`);
  }

  // ─── Payer APIs ──────────────────────────────────────────

  getPayerRequests(page = 0, size = 10): Observable<any> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get(`${this.PAYER_API}/requests`, { params });
  }

  getPayerRequestDetail(id: string): Observable<any> {
    return this.http.get(`${this.PAYER_API}/requests/${id}`);
  }

  respondToRequest(id: string, data: any): Observable<any> {
    return this.http.post(`${this.PAYER_API}/requests/${id}/respond`, data);
  }

  updateRequestStatus(id: string, data: any): Observable<any> {
    return this.http.put(`${this.PAYER_API}/requests/${id}/status`, data);
  }

  getPayerDashboardStats(): Observable<any> {
    return this.http.get(`${this.PAYER_API}/dashboard/stats`);
  }
}
