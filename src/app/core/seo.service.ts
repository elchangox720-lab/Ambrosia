import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

const BASE_URL = 'https://ambrosia-livid-three.vercel.app';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  init(): void {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.updateCanonical(event.urlAfterRedirects));

    this.updateCanonical(this.router.url);
  }

  private updateCanonical(path: string): void {
    const cleanPath = path.split('?')[0].split('#')[0] || '/';
    const url = `${BASE_URL}${cleanPath === '/' ? '/' : cleanPath}`;
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }

    link.href = url;
    this.meta.updateTag({ property: 'og:url', content: url });
  }
}
