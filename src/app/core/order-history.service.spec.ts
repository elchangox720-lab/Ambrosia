import { TestBed } from '@angular/core/testing';
import { ReceiptSummary } from './models';
import { OrderHistoryService } from './order-history.service';

describe('OrderHistoryService', () => {
  let service: OrderHistoryService;

  const summary: ReceiptSummary = {
    _id: 'r1',
    number: 'AMB-2026-000001',
    accessToken: 'a'.repeat(48),
    issuedAt: '2026-12-02T12:00:00.000Z',
    total: 30000,
    paymentStatus: 'PENDIENTE',
    orderStatus: 'nuevo',
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(OrderHistoryService);
  });

  afterEach(() => localStorage.clear());

  it('guarda los recibos en el historial local sin duplicarlos', () => {
    service.remember(summary);
    service.remember({ ...summary, number: 'AMB-2026-000001', paymentStatus: 'PAGADO' });

    expect(service.count()).toBe(1);
    expect(service.items()[0].paymentStatus).toBe('PAGADO');

    const stored = JSON.parse(localStorage.getItem('ambrosia-order-history') || '[]');
    expect(stored.length).toBe(1);
    expect(stored[0].accessToken).toBe(summary.accessToken);
  });

  it('actualiza el estado del pedido sin duplicar el recibo', () => {
    service.remember(summary);
    service.syncReceipt({
      _id: 'r1',
      orderId: 'o1',
      number: summary.number,
      accessToken: summary.accessToken,
      issuedAt: summary.issuedAt,
      business: {
        name: 'Ambrosia',
        nit: '',
        address: '',
        phone: '',
        email: '',
        website: '',
      },
      customer: { name: 'Cliente', identification: '', phone: '', address: '' },
      deliveryType: 'recoger',
      notes: '',
      items: [],
      subtotal: summary.total,
      discount: 0,
      deliveryFee: 0,
      additionalFees: 0,
      total: summary.total,
      payment: {
        method: 'Efectivo',
        status: 'PAGADO',
        amountReceived: summary.total,
        balanceDue: 0,
      },
      order: { status: 'listo', paymentStatus: 'PAGADO' },
    });

    expect(service.count()).toBe(1);
    expect(service.items()[0].orderStatus).toBe('listo');
    expect(service.items()[0].paymentStatus).toBe('PAGADO');
  });

  it('borra el historial del dispositivo', () => {
    service.remember(summary);
    service.clear();

    expect(service.items()).toEqual([]);
    expect(localStorage.getItem('ambrosia-order-history')).toBe('[]');
  });
});
