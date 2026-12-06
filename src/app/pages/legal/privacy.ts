import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RESTAURANT } from '../../core/restaurant';

@Component({
  selector: 'app-privacy',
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
        <h1>Política de privacidad</h1>
        <p class="legal-updated">Última actualización: diciembre de 2026</p>

        <h2>Responsable del tratamiento</h2>
        <p>
          {{ restaurant.name }}, con domicilio en {{ restaurant.address }}, es responsable de los
          datos personales que recibe a través de esta página web, pedidos y reservas.
        </p>

        <h2>Datos que recopilamos</h2>
        <p>
          Podemos recibir tu nombre, teléfono, dirección de entrega, correo electrónico,
          identificación para el recibo y observaciones del pedido. También registramos datos
          técnicos de navegación si aceptas las cookies de analítica.
        </p>

        <h2>Finalidad</h2>
        <p>
          Usamos los datos para gestionar pedidos, reservas, entregas, comprobantes de compra,
          atención al cliente y mejora del servicio. No vendemos tus datos a terceros.
        </p>

        <h2>Derechos del titular</h2>
        <p>
          De acuerdo con la Ley 1581 de 2012 de Colombia, puedes conocer, actualizar, rectificar o
          solicitar la eliminación de tus datos escribiendo a
          <a [href]="'mailto:' + restaurant.privacyEmail">{{ restaurant.privacyEmail }}</a>.
        </p>

        <h2>Conservación y seguridad</h2>
        <p>
          Conservamos la información durante el tiempo necesario para cumplir obligaciones
          comerciales y legales. Aplicamos medidas técnicas y organizativas razonables para
          protegerla.
        </p>

        <h2>Cookies</h2>
        <p>
          Usamos cookies esenciales y, con tu consentimiento, cookies de analítica. Puedes ampliar
          la información en nuestra <a routerLink="/cookies">política de cookies</a>.
        </p>

        <h2>Contacto</h2>
        <p>
          Teléfono y WhatsApp: {{ restaurant.phoneDisplay }} · Correo:
          <a [href]="'mailto:' + restaurant.email">{{ restaurant.email }}</a>
        </p>
      </article>
    </main>
  `,
})
export class PrivacyPage {
  readonly restaurant = RESTAURANT;
}
