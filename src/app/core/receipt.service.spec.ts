import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Receipt, ReceiptSummary } from './models';
import { ReceiptService } from './receipt.service';

describe('ReceiptService', () => {
  let service: ReceiptService;
  let httpMock: HttpTestingController;

  const receipt: Receipt = {
    _id: 'r1',
    number: 'AMB-2026-000001',
    accessToken: 'a'.repeat(48),
    orderId: 'o1',
    issuedAt: '2026-12-02T12:00:00.000Z',
    business: {
      name: 'Ambrosia Club Coffee',
      nit: '901.234.567-8',
      address: 'Bogota',
      phone: '+57 318 762 6046',
      email: 'hola@ambrosia.com',
      website: 'ambrosia-livid-three.vercel.app',
    },
    customer: {
      name: 'Ana',
      identification: '1020304050',
      phone: '3001234567',
      address: 'Calle 1 #2-3',
    },
    deliveryType: 'domicilio',
    notes: '',
    items: [],
    subtotal: 25000,
    discount: 0,
    deliveryFee: 5000,
    additionalFees: 0,
    total: 30000,
    payment: {
      method: 'Nequi',
      status: 'PENDIENTE',
      amountReceived: 0,
      balanceDue: 30000,
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReceiptService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('consulta un recibo publico por su token', () => {
    let result: Receipt | undefined;
    service.getByToken(receipt.accessToken).subscribe((value) => (result = value));

    const request = httpMock.expectOne(`${environment.apiUrl}/receipts/${receipt.accessToken}`);
    expect(request.request.method).toBe('GET');
    request.flush({ receipt });

    expect(result?.number).toBe(receipt.number);
  });

  it('lista los recibos del cliente autenticado', () => {
    const summaries: ReceiptSummary[] = [
      {
        _id: receipt._id,
        number: receipt.number,
        accessToken: receipt.accessToken,
        issuedAt: receipt.issuedAt,
        total: receipt.total,
        paymentStatus: receipt.payment.status,
      },
    ];
    let result: ReceiptSummary[] | undefined;
    service.mine().subscribe((value) => (result = value));

    const request = httpMock.expectOne(`${environment.apiUrl}/receipts`);
    expect(request.request.method).toBe('GET');
    request.flush({ receipts: summaries });

    expect(result).toEqual(summaries);
  });
});
