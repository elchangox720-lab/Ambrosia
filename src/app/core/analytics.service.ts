import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '../../environments/environment';

const CONSENT_KEY = 'ambrosia-cookie-consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private loaded = false;
  private clicksBound = false;

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.pageView(event.urlAfterRedirects));
  }

  init(): void {
    this.bindClickTracking();

    if (this.hasAnalyticsConsent()) {
      this.enable();
    }
  }

  hasAnalyticsConsent(): boolean {
    try {
      return localStorage.getItem(CONSENT_KEY) === 'all';
    } catch {
      return false;
    }
  }

  acceptAll(): void {
    this.writeConsent('all');
    this.enable();
  }

  acceptEssential(): void {
    this.writeConsent('essential');
  }

  track(eventName: string, params: Record<string, unknown> = {}): void {
    if (!this.loaded || !this.hasAnalyticsConsent()) return;

    window.gtag?.('event', eventName, params);
  }

  trackWhatsApp(source: string): void {
    this.track('whatsapp_click', { source, link_url: window.location.href });
  }

  trackCall(source: string): void {
    this.track('call_click', { source });
  }

  trackReservation(): void {
    this.track('reservation_submit', { method: 'whatsapp' });
  }

  private enable(): void {
    const measurementId = environment.gaMeasurementId;

    if (!measurementId || this.loaded) return;

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = (...args: unknown[]) => {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { send_page_view: false });
    this.loaded = true;
    this.pageView(window.location.pathname + window.location.search);
  }

  private pageView(path: string): void {
    if (!this.loaded || !this.hasAnalyticsConsent()) return;

    window.gtag?.('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
      page_title: document.title,
    });
  }

  private bindClickTracking(): void {
    if (this.clicksBound) return;
    this.clicksBound = true;

    document.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(
        'a, button, [data-track]',
      );

      if (!target) return;

      const trackName = target.dataset['track'];
      const href = target.getAttribute('href') || '';
      const label = target.getAttribute('aria-label') || target.textContent?.trim() || '';

      if (trackName) {
        this.track(trackName, { label, href });
        return;
      }

      if (href.includes('wa.me') || href.includes('api.whatsapp.com')) {
        this.trackWhatsApp(label);
        return;
      }

      if (href.startsWith('tel:')) {
        this.trackCall(label);
      }
    });
  }

  private writeConsent(value: 'all' | 'essential'): void {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      return;
    }
  }
}
