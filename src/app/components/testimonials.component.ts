import { Component } from '@angular/core';
import { TESTIMONIALS } from '../core/catalog';

@Component({
  selector: 'app-testimonials',
  template: `
    <section class="section testimonials" id="opiniones">
      <div class="container">
        <div class="section-head center">
          <span class="eyebrow">Opiniones</span>
          <h2 class="section-title">Lo que dicen nuestros clientes</h2>
          <p class="section-sub">
            Miles de pedidos felices. Estas son algunas de sus historias.
          </p>
        </div>

        <div class="testi-grid">
          @for (testimonial of testimonials; track testimonial.name) {
            <article class="testi-card">
              <div class="stars">
                @for (star of stars; track star) {
                  <span [class.on]="star <= testimonial.rating">★</span>
                }
              </div>
              <p>"{{ testimonial.comment }}"</p>
              <div class="testi-author">
                <span class="avatar">{{ testimonial.name.charAt(0) }}</span>
                <div>
                  <strong>{{ testimonial.name }}</strong>
                  <small>{{ testimonial.role }}</small>
                </div>
              </div>
            </article>
          }
        </div>
      </div>
    </section>
  `,
})
export class TestimonialsComponent {
  readonly testimonials = TESTIMONIALS;
  readonly stars = [1, 2, 3, 4, 5];
}
