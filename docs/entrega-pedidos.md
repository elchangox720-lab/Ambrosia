# Módulo de entrega de pedidos

Este documento resume la implementación del módulo de domicilio y recogida de Ambrosia.

## Arquitectura

- `ambrosia.BKND/src/models/RestaurantSettings.js`: configuración única de mínimos, horarios, pausa, tiempos y parámetros de distancia.
- `ambrosia.BKND/src/models/DeliveryZone.js`: barrios con costo y tiempo de entrega.
- `ambrosia.BKND/src/services/delivery.service.js`: cálculo de cobertura, envío, mínimos, horario y tiempo estimado.
- `ambrosia.BKND/src/routes/delivery.routes.js`: API pública y administrativa de entrega.
- `ambrosia.BKND/src/routes/orders.routes.js`: validación final del pedido y recálculo de precios.
- `ambrosia/src/app/core/delivery.service.ts`: cliente Angular de configuración y administración.
- `ambrosia/src/app/components/checkout.component.ts`: selección domicilio/recoger, barrio, referencias, horario y resumen.
- `ambrosia/src/app/pages/admin/admin.ts` y `admin.html`: administración de barrios, horarios, pausa, demora y pedidos.
- `ambrosia/src/app/pages/receipt/receipt.html`: recibo con tipo de entrega, tiempo estimado y código QR de recogida.

## API

### Público

- `GET /api/delivery/config`: configuración pública, barrios activos, estado de apertura y datos del local.
- `POST /api/orders`: crea el pedido. El servidor recalcula productos, extras, envío, total y tiempo.

### Administración

- `GET /api/delivery/admin`: configuración completa y estado actual.
- `PUT /api/delivery/admin/settings`: guarda mínimos, tiempos, horario, fechas cerradas y modo de envío.
- `POST /api/delivery/admin/pause`: pausa o reactiva pedidos.
- `POST /api/delivery/admin/delay`: aumenta la demora en minutos.
- `GET /api/delivery/admin/zones`: lista barrios.
- `POST /api/delivery/admin/zones`: crea barrio.
- `PUT /api/delivery/admin/zones/:id`: edita barrio.
- `DELETE /api/delivery/admin/zones/:id`: desactiva barrio.
- `GET /api/delivery/admin/orders?deliveryType=&q=`: lista pedidos y busca por código, QR, cliente o teléfono.

## Ejemplo de configuración

```json
{
  "deliveryMode": "barrio",
  "minOrderDelivery": 25000,
  "minOrderPickup": 15000,
  "freeDeliveryFrom": 60000,
  "prepMinMinutes": 20,
  "prepMaxMinutes": 30,
  "extraDelayMinutes": 0,
  "ordersPaused": false,
  "pauseMessage": "",
  "timezone": "America/Bogota",
  "allowScheduledOrders": true,
  "schedule": [
    { "day": 1, "ranges": [{ "open": "11:00", "close": "15:00" }, { "open": "18:00", "close": "22:00" }] },
    { "day": 2, "ranges": [{ "open": "11:00", "close": "22:00" }] },
    { "day": 3, "ranges": [{ "open": "11:00", "close": "22:00" }] },
    { "day": 4, "ranges": [{ "open": "11:00", "close": "22:00" }] },
    { "day": 5, "ranges": [{ "open": "11:00", "close": "23:30" }] },
    { "day": 6, "ranges": [{ "open": "11:00", "close": "23:30" }] },
    { "day": 0, "ranges": [{ "open": "12:00", "close": "21:00" }] }
  ],
  "closedDates": ["2026-12-25", "2027-01-01"],
  "zones": [
    { "name": "Centro", "fee": 3000, "minMinutes": 8, "maxMinutes": 15, "active": true },
    { "name": "Tamasagra", "fee": 4000, "minMinutes": 12, "maxMinutes": 20, "active": true }
  ]
}
```

## Reglas de servidor

- El horario se valida con la zona horaria `America/Bogota`, no con la hora del dispositivo.
- El pedido mínimo se calcula sobre el subtotal de productos, sin envío.
- El costo de envío se toma del barrio activo y se vuelve cero si el subtotal alcanza el valor configurado.
- Un pedido a domicilio exige barrio, dirección y referencias.
- El teléfono se normaliza a celular colombiano de 10 dígitos que empiece por 3.
- Se permiten máximo 3 pedidos por teléfono en 10 minutos.
- Los textos se recortan, limpian y se eliminan etiquetas `<` y `>`.
- El pedido para recoger recibe un número de recibo único y un QR que abre ese recibo.

## Checklist de pruebas

1. Pedido a domicilio con barrio activo: debe mostrar costo de envío y tiempo estimado.
2. Pedido con barrio inactivo o sin barrio: debe bloquear el envío.
3. Pedido por debajo del mínimo: debe mostrar cuánto falta y bloquear el botón.
4. Pedido fuera de horario: debe mostrar “Estamos cerrados...” y bloquear, salvo pedido programado habilitado.
5. Pedido programado dentro del horario: debe aceptarse y guardar la fecha.
6. Pedido pausado: debe rechazarse con mensaje de pausa.
7. Teléfono inválido: debe rechazarse en pantalla y en servidor.
8. Precios alterados desde el navegador: el total debe recalcularse con precios reales.
9. Envío alterado desde el navegador: el servidor debe ignorarlo y usar el barrio.
10. Pedido para recoger: debe mostrar dirección del local, tiempo de preparación, código y QR.
11. Barrio con envío gratis por compra mínima: debe mostrar “Gratis”.
12. Panel: crear, editar y desactivar barrio; pausar pedidos; sumar demora; guardar horarios.
13. Panel: buscar pedido de recogida por código de recibo o código de recogida.
