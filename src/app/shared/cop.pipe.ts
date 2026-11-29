import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'cop' })
export class CopPipe implements PipeTransform {
  private readonly formatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  transform(value: number | null | undefined): string {
    return this.formatter.format(Number(value) || 0);
  }
}
