import { Component, OnInit, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { AnalyticsService } from './core/analytics.service';
import { SeoService } from './core/seo.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly analytics = inject(AnalyticsService);
  private readonly seo = inject(SeoService);
  private readonly meta = inject(Meta);

  ngOnInit(): void {
    if (environment.googleSiteVerification) {
      this.meta.updateTag({
        name: 'google-site-verification',
        content: environment.googleSiteVerification,
      });
    }

    this.analytics.init();
    this.seo.init();
  }
}
