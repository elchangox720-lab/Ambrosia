import { Component } from '@angular/core';
import { AboutComponent } from '../../components/about.component';
import { CartDrawerComponent } from '../../components/cart-drawer.component';
import { CheckoutComponent } from '../../components/checkout.component';
import { ContactComponent } from '../../components/contact.component';
import { CookieBannerComponent } from '../../components/cookie-banner.component';
import { FloatingWhatsappComponent } from '../../components/floating-whatsapp.component';
import { FooterComponent } from '../../components/footer.component';
import { HeaderComponent } from '../../components/header.component';
import { HeroComponent } from '../../components/hero.component';
import { MenuComponent } from '../../components/menu.component';
import { ReservationComponent } from '../../components/reservation.component';
import { TestimonialsComponent } from '../../components/testimonials.component';
import { ToastComponent } from '../../components/toast.component';

@Component({
  selector: 'app-home',
  imports: [
    HeaderComponent,
    HeroComponent,
    MenuComponent,
    AboutComponent,
    TestimonialsComponent,
    ContactComponent,
    FooterComponent,
    CartDrawerComponent,
    CheckoutComponent,
    ReservationComponent,
    CookieBannerComponent,
    FloatingWhatsappComponent,
    ToastComponent,
  ],
  templateUrl: './home.html',
})
export class Home {}
