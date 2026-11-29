import { Component } from '@angular/core';
import { fallbackImage } from '../core/image.util';

@Component({
  selector: 'app-about',
  template: `
    <section class="section about" id="nosotros">
      <div class="container about-grid">
        <div class="about-media">
          <img class="about-img main" [src]="img1" alt="Interior del restaurante Ambrosia" loading="lazy" (error)="onImgError($event)" />
          <img class="about-img small" [src]="img2" alt="Preparación de comida en Ambrosia" loading="lazy" (error)="onImgError($event)" />
          <div class="about-badge">🔥 Hecho al momento</div>
        </div>

        <div class="about-copy">
          <span class="eyebrow">Nuestra historia</span>
          <h2 class="section-title">Más que comida rápida, una experiencia</h2>
          <p>
            Ambrosia nació de una idea sencilla: que comer rico no tiene que ser complicado. Desde
            nuestro primer día encendimos la parrilla con una promesa clara: ingredientes frescos,
            porciones generosas y ese sabor casero que se queda en la memoria.
          </p>
          <p>
            Hoy somos el punto de encuentro de quienes buscan rapidez sin renunciar a la calidad.
            Cada hamburguesa, cada perro y cada salchipapa se prepara al momento, con el cariño de
            siempre.
          </p>

          <div class="mv-grid">
            <div class="mv-card">
              <h3>🎯 Misión</h3>
              <p>
                Ofrecer comida rápida de alta calidad, con sabores auténticos y un servicio cercano
                que haga feliz a cada cliente.
              </p>
            </div>
            <div class="mv-card">
              <h3>🚀 Visión</h3>
              <p>
                Ser el restaurante de comida rápida favorito de la ciudad, reconocido por su sabor,
                su rapidez y su calidez humana.
              </p>
            </div>
          </div>

          <ul class="check-list">
            <li>Ingredientes frescos seleccionados cada día</li>
            <li>Preparación al momento, nunca antes</li>
            <li>Domicilios rápidos, seguros y bien empacados</li>
          </ul>
        </div>
      </div>
    </section>
  `,
})
export class AboutComponent {
  readonly img1 =
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80';
  readonly img2 =
    'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=700&q=80';

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = fallbackImage('🍽️');
  }
}
