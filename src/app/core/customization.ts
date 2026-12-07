import { ItemCustomization } from './models';

export function customizationDisplay(customization: ItemCustomization): string {
  const name = String(customization.name || '').trim();
  if (!name) return '';

  const group = String(customization.groupName || '').trim();
  const isRemoval = /quitar|ingrediente/i.test(group) || /^sin\b/i.test(name);

  if (isRemoval) {
    return name.charAt(0).toLowerCase() + name.slice(1);
  }

  return `+ ${name}`;
}

export function customizationSummary(customizations?: ItemCustomization[]): string {
  return (customizations ?? [])
    .map((customization) => customizationDisplay(customization))
    .filter(Boolean)
    .join(', ');
}
