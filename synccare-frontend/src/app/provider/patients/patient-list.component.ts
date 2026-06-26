import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatPaginatorModule,
    MatTooltipModule
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-flex">
          <div>
            <h1>My Patients</h1>
            <p>Manage and view your patient records</p>
          </div>
          <button mat-raised-button class="new-btn" (click)="newPatient()">
            <mat-icon>person_add</mat-icon> New Patient
          </button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters glass">
        <mat-form-field class="search-field" appearance="outline">
          <mat-label>Search Patients</mat-label>
          <input matInput [(ngModel)]="searchQuery" (keyup)="onSearch()" placeholder="Name or MRN...">
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>
      </div>

      <!-- Table -->
      <div class="table-card glass">
        <table mat-table [dataSource]="filteredPatients()" class="full-table">

          <ng-container matColumnDef="mrn">
            <th mat-header-cell *matHeaderCellDef>MRN</th>
            <td mat-cell *matCellDef="let patient">
              <span class="mrn-link">{{ patient.mrn }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let patient">
              <div class="patient-name-cell">
                <div class="avatar">{{ patient.firstName.charAt(0) }}{{ patient.lastName.charAt(0) }}</div>
                <span>{{ patient.firstName }} {{ patient.lastName }}</span>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="dob">
            <th mat-header-cell *matHeaderCellDef>Date of Birth</th>
            <td mat-cell *matCellDef="let patient">{{ patient.dob | date:'mediumDate' }}</td>
          </ng-container>

          <ng-container matColumnDef="gender">
            <th mat-header-cell *matHeaderCellDef>Gender</th>
            <td mat-cell *matCellDef="let patient">{{ patient.gender }}</td>
          </ng-container>

          <ng-container matColumnDef="lastVisit">
            <th mat-header-cell *matHeaderCellDef>Last Visit</th>
            <td mat-cell *matCellDef="let patient">
              @if (patient.lastVisit) {
                {{ patient.lastVisit | date:'mediumDate' }}
              } @else {
                <span class="text-disabled">—</span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let patient">
              <button mat-icon-button matTooltip="View Profile" color="primary">
                <mat-icon>chevron_right</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let r; columns: columns;"></tr>
        </table>

        @if (filteredPatients().length === 0) {
          <div class="empty-state">
            <mat-icon>group_off</mat-icon>
            <p>No patients found.</p>
          </div>
        }

        <mat-paginator [length]="filteredPatients().length" [pageSize]="10" [pageSizeOptions]="[10, 25, 50]">
        </mat-paginator>
      </div>
    </div>
  `,
  styles: [`
    .header-flex { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .new-btn { background: var(--sc-gradient-primary) !important; color: white !important; border-radius: 10px !important; }
    .filters { padding: 16px 20px 0 20px; margin-bottom: 16px; display: flex; gap: 16px; flex-wrap: wrap; align-items: center; }
    .search-field { width: min(100%, 320px); }
    .table-card { padding: 0; overflow-x: auto; }
    .full-table { width: 100%; background: transparent !important; }
    
    .mrn-link { color: var(--sc-text-secondary); font-family: monospace; font-size: 0.9em; }
    .patient-name-cell { display: flex; align-items: center; gap: 12px; font-weight: 500; }
    .avatar { 
      width: 32px; height: 32px; border-radius: 50%; 
      background: rgba(0, 150, 136, 0.1); color: var(--sc-primary); 
      display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;
    }
    
    .text-disabled { color: var(--sc-text-disabled); }
    .empty-state { text-align: center; padding: 60px; color: var(--sc-text-secondary); mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; margin-bottom: 12px; display: block; margin-left: auto; margin-right: auto; } p { margin-bottom: 16px; } }
  `]
})
export class PatientListComponent implements OnInit {
  // Mock data for demonstration
  allPatients = [
    { id: 1, mrn: 'MRN-92847', firstName: 'John', lastName: 'Doe', dob: '1980-05-12', gender: 'Male', lastVisit: '2026-05-20' },
    { id: 2, mrn: 'MRN-11029', firstName: 'Jane', lastName: 'Smith', dob: '1992-11-23', gender: 'Female', lastVisit: '2026-06-15' },
    { id: 3, mrn: 'MRN-55931', firstName: 'Robert', lastName: 'Johnson', dob: '1975-02-08', gender: 'Male', lastVisit: null },
    { id: 4, mrn: 'MRN-88402', firstName: 'Emily', lastName: 'Davis', dob: '2001-08-30', gender: 'Female', lastVisit: '2026-06-01' },
    { id: 5, mrn: 'MRN-33019', firstName: 'Michael', lastName: 'Brown', dob: '1965-12-14', gender: 'Male', lastVisit: '2026-04-10' }
  ];

  filteredPatients = signal<any[]>([]);
  searchQuery = '';
  columns = ['mrn', 'name', 'dob', 'gender', 'lastVisit', 'actions'];

  ngOnInit(): void {
    this.filteredPatients.set(this.allPatients);
  }

  onSearch(): void {
    const q = this.searchQuery.toLowerCase();
    const filtered = this.allPatients.filter(p => 
      p.firstName.toLowerCase().includes(q) || 
      p.lastName.toLowerCase().includes(q) || 
      p.mrn.toLowerCase().includes(q)
    );
    this.filteredPatients.set(filtered);
  }

  newPatient(): void {
    alert('Create Patient modal/form would open here.');
  }
}
