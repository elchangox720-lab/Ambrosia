import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RESTAURANT } from '../../core/restaurant';

@Component({
  selector: 'app-cookies',
  imports: [RouterLink],
  template: `
    <main class="legal-page">
      <a class="legal-brand" routerLink="/">
        <img src="ambrosia-logo.jpg" alt="Ambrosia Club Coffee" width="48" height="48" />
        <span
          ><strong>{{ restaurant.shortName }}</strong
          ><small>Volver al inicio</small></span
        >
      </a>

      <article class="legal-card">
        <p class="eyebrow">Información legal</p>
        <h1>Política de cookies</h1>
        <p class="legal-updated">Última actualización: diciembre de 2026</p>

        <h2>¿Qué son las cookies?</h2>
        <p>
          Son pequeños archivos que se guardan en tu navegador para recordar información entre
          visitas. También usamos almacenamiento local para conservar el carrito y tus preferencias.
        </p>

        <h2>Cookies esenciales</h2>
        <p>
          Permiten el funcionamiento del carrito, la sesión de usuario, la seguridad y la
          finalización de pedidos. No requieren consentimiento porque son necesarias para el
          servicio.
        </p>

        <h2>Cookies de analítica</h2>
        <p>
          Si las aceptas, usamos Google Analytics 4 para medir visitas, clics en WhatsApp, llamadas
          y reservas. Esta información se usa de forma agregada para mejorar la experiencia.
        </p>

        <h2>Cómo cambiar tu decisión</h2>
        <p>
          Puedes borrar las cookies y el almacenamiento local desde la configuración de tu
          navegador. Al volver a entrar, la web te preguntará nuevamente.
        </p>

        <h2>Más información</h2>
        <p>
          Consulta nuestra <a routerLink="/privacidad">política de privacidad</a> o escríbenos a
          <a [href]="'mailto:' + restaurant.privacyEmail">{{ restaurant.privacyEmail }}</a>.
        </p>
      </article>
    </main>
  `,
})
export class CookiesPage {
  readonly restaurant = RESTAURANT;
}
