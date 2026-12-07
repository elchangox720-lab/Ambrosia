import { CustomerOrder } from './models';
import { buildWhatsAppLink, buildWhatsAppMessage } from './whatsapp';

describe('whatsapp', () => {
  const order: CustomerOrder = {
    customerName: 'Ana',
    identification: '1020304050',
    phone: '3001234567',
    address: 'Calle 1 #2-3',
    neighborhood: 'Centro',
    references: 'Portón negro',
    deliveryType: 'domicilio',
    notes: 'Sin cebolla',
    paymentMethod: 'Efectivo',
    privacyAccepted: true,
    items: [
      {
        productId: 'clasica-ambrosia',
        name: 'Clásica Ambrosia',
        description: 'Hamburguesa de prueba',
        price: 20900,
        qty: 2,
        notes: 'Sin cebolla',
        customizations: [
          {
            groupId: 'ingredientes',
            groupName: 'Ingredientes',
            optionId: 'sin-cebolla',
            name: 'Sin cebolla',
            price: 0,
          },
          {
            groupId: 'adicionales',
            groupName: 'Adicionales',
            optionId: 'queso-extra',
            name: 'Queso extra',
            price: 2000,
          },
        ],
      },
      {
        productId: 'gaseosa',
        name: 'Gaseosa',
        description: 'Bebida de prueba',
        price: 4900,
        qty: 1,
        notes: '',
      },
    ],
    subtotal: 46700,
    deliveryFee: 5000,
    total: 51700,
  };

  it('genera un mensaje con productos, totales y datos del cliente', () => {
    const message = buildWhatsAppMessage(order, 'Ambrosia');

    expect(message).toContain('NUEVO PEDIDO - AMBROSIA');
    expect(message).toContain('Ana');
    expect(message).toContain('2 x Clásica Ambrosia');
    expect(message).toContain('sin cebolla, + Queso extra');
    expect(message).toContain('Nota: Sin cebolla');
    expect(message).toContain('1 x Gaseosa');
    expect(message).toContain('Calle 1 #2-3');
    expect(message).toContain('Sin cebolla');
    expect(message).toContain('TOTAL');
  });

  it('construye un enlace de WhatsApp codificado', () => {
    const link = buildWhatsAppLink('573001234567', 'Hola mundo');

    expect(link.startsWith('https://wa.me/573001234567?text=')).toBe(true);
    expect(link).toContain(encodeURIComponent('Hola mundo'));
  });
});
