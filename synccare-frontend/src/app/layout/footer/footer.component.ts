import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="sc-footer glass">
      <div class="sc-footer__content">
        <p>&copy; 2026 SyncCare. All rights reserved.</p>
        <div class="sc-footer__links">
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Service</a>
          <a href="#">Help Center</a>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .sc-footer {
      margin-top: auto;
      padding: var(--sc-space-lg);
      border-radius: var(--sc-radius-lg) var(--sc-radius-lg) 0 0;
      border-bottom: none;
    }

    .sc-footer__content {
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 1400px;
      margin: 0 auto;
      color: var(--sc-text-disabled);
      font-size: 0.875rem;
    }

    .sc-footer__links {
      display: flex;
      gap: var(--sc-space-lg);

      a {
        color: var(--sc-text-disabled);
        text-decoration: none;
        transition: color 0.2s ease;

        &:hover {
          color: var(--sc-text-primary);
        }
      }
    }

    @media (max-width: 720px) {
      .sc-footer__content {
        align-items: flex-start;
        flex-direction: column;
        gap: var(--sc-space-md);
      }

      .sc-footer__links {
        flex-wrap: wrap;
        gap: var(--sc-space-sm) var(--sc-space-lg);
      }
    }
  `]
})
export class FooterComponent {}
