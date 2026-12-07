import { customizationSummary } from './customization';
import { CustomerOrder } from './models';

export function formatCOP(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function buildWhatsAppMessage(order: CustomerOrder, restaurantName: string): string {
  const lines: string[] = [];

  lines.push(`*NUEVO PEDIDO - ${restaurantName.toUpperCase()}*`);
  lines.push('');
  lines.push(`*Cliente:* ${order.customerName}`);
  if (order.phone) lines.push(`*Teléfono:* ${order.phone}`);
  lines.push(
    `*Entrega:* ${order.deliveryType === 'domicilio' ? 'Domicilio' : 'Recoger en el establecimiento'}`,
  );
  if (order.deliveryType === 'domicilio') {
    if (order.neighborhood) lines.push(`*Barrio:* ${order.neighborhood}`);
    lines.push(`*Dirección:* ${order.address}`);
    if (order.references) lines.push(`*Referencias:* ${order.references}`);
  } else {
    lines.push('*Recoger en el establecimiento*');
  }
  lines.push('');
  lines.push('*Productos:*');
  for (const item of order.items) {
    lines.push(`• ${item.qty} x ${item.name} — ${formatCOP(item.price * item.qty)}`);
    const modifications = customizationSummary(item.customizations);
    if (modifications) lines.push(`   ${modifications}`);
    if (item.notes) lines.push(`   Nota: ${item.notes}`);
  }
  lines.push('');
  lines.push(`*Subtotal:* ${formatCOP(order.subtotal)}`);
  if (order.deliveryType === 'domicilio') {
    lines.push(
      order.deliveryFee > 0
        ? `*Domicilio:* ${formatCOP(order.deliveryFee)}`
        : '*Domicilio:* Gratis',
    );
  }
  lines.push(`*TOTAL:* ${formatCOP(order.total)}`);
  if (order.notes) {
    lines.push('');
    lines.push(`*Observaciones:* ${order.notes}`);
  }
  lines.push('');
  lines.push('_Pedido generado desde la página web._');

  return lines.join('\n');
}

export function buildWhatsAppLink(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
