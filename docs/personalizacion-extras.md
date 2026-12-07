# Personalización de productos y extras

## Estructura implementada

```text
ambrosia.BKND/
  src/
    models/
      Extra.js                       Biblioteca central de extras reutilizables
      Product.js                     Producto + grupos de personalización
    routes/
      extras.routes.js               CRUD de extras para administradores
      products.routes.js             Productos con extras cerrados por producto
      orders.routes.js               Validación y recálculo de precios en el servidor
    services/
      customizations.service.js      Hidratación, validación y enlace con la biblioteca
      whatsapp.service.js            Resumen del pedido para WhatsApp
    data/
      defaultCustomizations.js       Opciones recomendadas por categoría
      extras.js                      Datos iniciales de la biblioteca
      seed.js                        Migración de productos y carga inicial

ambrosia/
  src/app/
    core/
      extra.service.ts               Consumo de la API de extras
      customization.ts               Formato de modificaciones en el resumen
      models.ts                      Tipos de producto, extra y personalización
    components/
      product-card.component.ts      Modal de opciones del producto
      cart-drawer.component.ts       Resumen compacto del carrito
      checkout.component.ts          Resumen antes de enviar
    pages/admin/
      admin.ts/html/css              Biblioteca de extras + asignación por producto
```

## Cómo funciona la regla principal

1. Cada producto tiene su propio arreglo `customizationGroups`.
2. Cada grupo contiene una lista cerrada de `options`.
3. Una opción de tipo extra puede apuntar a la biblioteca con `extraId`.
4. Al consultar un producto, el servidor reemplaza nombre y precio con los datos vigentes de `Extra`.
5. Al crear un pedido, el servidor vuelve a consultar el producto y valida cada `groupId`/`optionId`.
6. Si el extra no pertenece al producto, está agotado o supera el máximo del grupo, el pedido se rechaza.
7. El precio unitario se recalcula en el servidor; nunca se confía en el precio enviado por el navegador.

## Ejemplo de datos

```json
{
  "extras": [
    { "name": "Queso extra", "price": 2000, "kind": "extra", "active": true, "soldOut": false },
    { "name": "Tocineta", "price": 3000, "kind": "extra", "active": true, "soldOut": false },
    { "name": "Huevo de codorniz", "price": 2000, "kind": "extra", "active": true, "soldOut": false },
    { "name": "Salsa rosada", "price": 1000, "kind": "sauce", "active": true, "soldOut": false },
    { "name": "Salsa de piña", "price": 1000, "kind": "sauce", "active": true, "soldOut": false }
  ],
  "products": [
    {
      "name": "Salchipapa Ambrosia",
      "category": "salchipapas",
      "price": 18000,
      "customizationGroups": [
        {
          "id": "ingredientes",
          "name": "Quitar ingredientes",
          "type": "multiple",
          "required": false,
          "maxSelections": 0,
          "options": [
            { "id": "sin-papa", "name": "Sin papa", "price": 0, "available": true },
            { "id": "sin-salchicha", "name": "Sin salchicha", "price": 0, "available": true },
            { "id": "sin-salsas", "name": "Sin salsas", "price": 0, "available": true }
          ]
        },
        {
          "id": "extras",
          "name": "Agregar extras",
          "type": "multiple",
          "required": false,
          "maxSelections": 5,
          "options": [
            { "id": "queso-extra", "name": "Queso extra", "price": 2000, "available": true },
            { "id": "huevo-codorniz", "name": "Huevo de codorniz", "price": 2000, "available": true },
            { "id": "chorizo", "name": "Chorizo", "price": 3000, "available": true }
          ]
        },
        {
          "id": "salsas",
          "name": "Salsas",
          "type": "multiple",
          "required": false,
          "maxSelections": 3,
          "options": [
            { "id": "salsa-rosada", "name": "Salsa rosada", "price": 1000, "available": true },
            { "id": "salsa-pina", "name": "Salsa de piña", "price": 1000, "available": true }
          ]
        }
      ]
    }
  ]
}
```

## Panel de administración

En `/admin`:

- Biblioteca de extras: crear, editar precio, cambiar tipo, activar/desactivar y marcar agotado.
- Producto: por cada grupo, elegir un extra de la biblioteca y agregarlo.
- El interruptor `Disponible` de cada opción controla ese producto.
- `Agotado` en la biblioteca oculta el extra en todos los productos.
- El máximo de selecciones se configura por grupo. Ejemplo: grupo `Salsas` con máximo 3.

## API

```text
GET    /api/extras              Extras disponibles para clientes
GET    /api/extras/admin        Todos los extras (admin)
POST   /api/extras              Crear extra (admin)
PUT    /api/extras/:id          Editar/desactivar/agotar extra (admin)

GET    /api/products            Productos con extras hidratados
GET    /api/products/:slug      Producto con extras hidratados
POST   /api/orders              Pedido validado y recalculado en servidor
```

## Lista de verificación

- [ ] Un producto de salchipapa no muestra lechuga, cebolla, pepino ni tomate.
- [ ] Una hamburguesa muestra carne adicional, queso extra, tocineta, huevo, piña, cebolla caramelizada, pepinillos y sus salsas.
- [ ] Un perro caliente muestra queso, tocineta, papa ripiada, huevo de codorniz, cebolla, maíz y salsas.
- [ ] Manipular la URL o el localStorage no permite enviar un extra ajeno al producto.
- [ ] Un extra inexistente o agotado es rechazado por `/api/orders`.
- [ ] El servidor recalcula el precio aunque el navegador envíe otro valor.
- [ ] No se pueden superar las 3 salsas cuando el grupo tiene `maxSelections: 3`.
- [ ] Un extra marcado como agotado desaparece de todos los productos.
- [ ] Desactivar una opción dentro de un producto la oculta solo en ese producto.
- [ ] Editar el precio de un extra de biblioteca actualiza los productos que lo referencian.
- [ ] El resumen muestra `+ queso, + huevo de codorniz, sin salsa de piña`.
- [ ] El pedido llega a WhatsApp con cantidades, modificaciones y total.

## Despliegue

1. Ejecutar `node --check` en los archivos backend modificados.
2. Ejecutar `npm run build` y `npm test -- --watch=false` en el frontend.
3. Hacer commit y push en ambos repositorios.
4. Vercel despliega el frontend y Render reinicia el backend.
5. En el primer arranque, `seedDatabase()` crea los extras base y migra los productos con personalización antigua a la versión nueva.
6. Verificar `/api/health`, `/api/products` y el panel `/admin`.
