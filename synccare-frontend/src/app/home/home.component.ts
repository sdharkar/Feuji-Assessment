import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, MatButtonModule, MatIconModule],
  template: `
    <div class="home-container">
      <section class="hero-section">
        <div class="hero-content">
          <div class="badge badge--ai mb-md">Introducing SyncCare AI</div>
          <h1 class="hero-title">The Future of <span class="gradient-text">Healthcare Authorization</span></h1>
          <p class="hero-subtitle">
            Experience seamless, AI-powered prior authorizations and real-time FHIR validation.
            Built for modern payers and providers.
          </p>
          <div class="hero-actions">
            <button mat-flat-button color="primary" class="btn-lg" (click)="getStarted()">
              Get Started
            </button>
            <a mat-stroked-button class="btn-lg ml-sm" href="#features">
              Learn More
            </a>
          </div>
        </div>
      </section>

      <section id="features" class="features-section">
        <div class="features-grid">
          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(0,200,83,0.1); color: var(--sc-success)">
              <mat-icon>fact_check</mat-icon>
            </div>
            <div class="stat-card__label">Real-time</div>
            <div class="stat-card__value" style="font-size: 1.5rem; margin-top: 8px;">FHIR Validation</div>
            <p class="feature-desc">Instantly validate clinical data against HL7 FHIR standards before submission.</p>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(98,0,234,0.1); color: var(--sc-accent-400)">
              <mat-icon>psychology</mat-icon>
            </div>
            <div class="stat-card__label">Automated</div>
            <div class="stat-card__value" style="font-size: 1.5rem; margin-top: 8px;">AI Reviews</div>
            <p class="feature-desc">Accelerate approvals with smart AI copilots reviewing prior authorization requests.</p>
          </div>

          <div class="stat-card">
            <div class="stat-card__icon" style="background: rgba(0,176,255,0.1); color: var(--sc-info)">
              <mat-icon>insights</mat-icon>
            </div>
            <div class="stat-card__label">Transparent</div>
            <div class="stat-card__value" style="font-size: 1.5rem; margin-top: 8px;">Live Tracking</div>
            <p class="feature-desc">Monitor the status of your requests and receive instant WebSocket notifications.</p>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .home-container {
      display: flex;
      flex-direction: column;
      gap: var(--sc-space-3xl);
      padding: var(--sc-space-xl) 0;
    }

    .hero-section {
      text-align: center;
      padding: var(--sc-space-3xl) 0;
      animation: fadeInUp 0.8s ease-out forwards;
    }

    .hero-content {
      max-width: 800px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .hero-title {
      font-size: clamp(2.5rem, 6vw, 4.5rem);
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: var(--sc-space-lg);
      letter-spacing: 0;
    }

    .hero-subtitle {
      font-size: clamp(1.1rem, 2vw, 1.3rem);
      color: var(--sc-text-secondary);
      margin-bottom: var(--sc-space-2xl);
      line-height: 1.6;
      max-width: 600px;
    }

    .hero-actions {
      display: flex;
      gap: var(--sc-space-md);
      justify-content: center;
      flex-wrap: wrap;
    }

    .btn-lg {
      padding: 8px 32px;
      font-size: 1.1rem;
      border-radius: 100px;
      height: 48px;
    }

    .mb-md { margin-bottom: var(--sc-space-md); }
    .ml-sm { margin-left: var(--sc-space-sm); }

    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: var(--sc-space-xl);
      margin-top: var(--sc-space-2xl);
    }

    .feature-desc {
      color: var(--sc-text-secondary);
      font-size: 0.95rem;
      margin-top: var(--sc-space-md);
      line-height: 1.6;
    }

    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(30px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `]
})
export class HomeComponent {
  constructor(private authService: AuthService, private router: Router) {}

  getStarted() {
    if (this.authService.isAuthenticated()) {
      this.router.navigate([this.authService.getDashboardRoute()]);
    } else {
      this.router.navigate(['/auth/login']);
    }
  }
}
