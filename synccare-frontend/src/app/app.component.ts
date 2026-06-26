import { Component, computed, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  template: `
    <div class="app-layout" [class.app-layout--fullscreen]="isFullscreenRoute()">
      @if (!isAuthRoute()) {
        <div class="animated-bg"></div>
      }
      @if (!isFullscreenRoute()) {
        <app-header></app-header>
      }
      <main class="main-content" [class.main-content--fullscreen]="isFullscreenRoute()">
        <router-outlet />
      </main>
      @if (!isFullscreenRoute()) {
        <app-footer></app-footer>
      }
    </div>
  `,
  styles: [`
    .app-layout {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      position: relative;
    }

    .app-layout--fullscreen {
      display: block;
      height: 100vh;
      overflow: hidden;
    }

    .main-content {
      flex: 1;
      width: 100%;
      max-width: 1400px;
      margin: 0 auto;
      padding: 0 var(--sc-space-lg) var(--sc-space-2xl);
    }

    .main-content--fullscreen {
      max-width: none;
      height: 100vh;
      padding: 0;
      overflow: hidden;
    }

    @media (max-width: 768px) {
      .main-content {
        padding: 0 var(--sc-space-md) var(--sc-space-xl);
      }

      .main-content--fullscreen {
        padding: 0;
      }
    }
  `]
})
export class AppComponent {
  title = 'SyncCare';
  private currentUrl = signal('');

  isFullscreenRoute = computed(() => {
    const url = this.currentUrl().split('?')[0].split('#')[0];
    return url.startsWith('/auth') || url.startsWith('/provider') || url.startsWith('/payer');
  });

  isAuthRoute = computed(() => {
    const url = this.currentUrl().split('?')[0].split('#')[0];
    return url.startsWith('/auth');
  });

  constructor(private router: Router) {
    this.currentUrl.set(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => this.currentUrl.set(event.urlAfterRedirects));
  }
}
