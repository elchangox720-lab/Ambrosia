import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { PRODUCTS } from './catalog';

describe('CartService', () => {
  let cart: CartService;
  const burger = PRODUCTS.find((product) => product.id === 'clasica-ambrosia')!;
  const soda = PRODUCTS.find((product) => product.id === 'gaseosa')!;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    cart = TestBed.inject(CartService);
  });

  it('agrega productos y calcula cantidad y subtotal', () => {
    cart.add(burger);
    cart.add(burger);
    cart.add(soda);

    expect(cart.count()).toBe(3);
    expect(cart.subtotal()).toBe(burger.price * 2 + soda.price);
  });

  it('aumenta, disminuye y elimina al llegar a cero', () => {
    cart.add(burger);
    cart.increase(burger.id);
    expect(cart.count()).toBe(2);

    cart.decrease(burger.id);
    expect(cart.count()).toBe(1);

    cart.decrease(burger.id);
    expect(cart.items().length).toBe(0);
  });

  it('elimina un producto y vacia el carrito', () => {
    cart.add(burger);
    cart.add(soda);

    cart.remove(burger.id);
    expect(cart.items().length).toBe(1);
    expect(cart.items()[0].product.id).toBe(soda.id);

    cart.clear();
    expect(cart.items().length).toBe(0);
    expect(cart.subtotal()).toBe(0);
  });
});
