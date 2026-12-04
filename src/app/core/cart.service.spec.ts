import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { ItemCustomization, Product } from './models';

describe('CartService', () => {
  let cart: CartService;
  const burger: Product = {
    id: 'clasica-ambrosia',
    name: 'Clásica Ambrosia',
    category: 'hamburguesas',
    description: 'Hamburguesa de prueba',
    price: 18900,
    image: '',
    emoji: '🍔',
    rating: 5,
  };
  const soda: Product = {
    id: 'gaseosa',
    name: 'Gaseosa 400 ml',
    category: 'bebidas',
    description: 'Bebida de prueba',
    price: 4900,
    image: '',
    emoji: '🥤',
    rating: 4.6,
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    cart = TestBed.inject(CartService);
  });

  it('agrega productos y conserva cada línea con sus observaciones', () => {
    cart.add(burger);
    cart.add(burger, 'Sin cebolla');
    cart.add(soda);

    expect(cart.count()).toBe(3);
    expect(cart.items().length).toBe(3);
    expect(cart.items()[0].notes).toBe('');
    expect(cart.items()[1].notes).toBe('Sin cebolla');
    expect(cart.subtotal()).toBe(burger.price * 2 + soda.price);
  });

  it('suma las personalizaciones al precio unitario y conserva líneas distintas', () => {
    const customizations: ItemCustomization[] = [
      {
        groupId: 'ingredientes',
        groupName: 'Ingredientes',
        optionId: 'sin-tomate',
        name: 'Sin tomate',
        price: 0,
      },
      {
        groupId: 'adicionales',
        groupName: 'Adicionales',
        optionId: 'queso-extra',
        name: 'Queso extra',
        price: 2500,
      },
    ];

    cart.add(burger, '', customizations);
    cart.add(burger, 'Sin cebolla', []);

    expect(cart.items().length).toBe(2);
    expect(cart.items()[0].unitPrice).toBe(burger.price + 2500);
    expect(cart.items()[1].unitPrice).toBe(burger.price);
    expect(cart.subtotal()).toBe(burger.price * 2 + 2500);
  });

  it('aumenta, disminuye y elimina por id de línea', () => {
    cart.add(burger);
    const itemId = cart.items()[0].id;

    cart.increase(itemId);
    expect(cart.count()).toBe(2);

    cart.decrease(itemId);
    expect(cart.count()).toBe(1);

    cart.decrease(itemId);
    expect(cart.items().length).toBe(0);
  });

  it('elimina una línea y vacía el carrito', () => {
    cart.add(burger);
    cart.add(soda);

    cart.remove(cart.items()[0].id);
    expect(cart.items().length).toBe(1);
    expect(cart.items()[0].product.id).toBe(soda.id);

    cart.clear();
    expect(cart.items().length).toBe(0);
    expect(cart.subtotal()).toBe(0);
  });
});
