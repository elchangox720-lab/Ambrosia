export interface ProductAttribute {
  id: string;
  label: string;
}

export const ALLERGENS: ProductAttribute[] = [
  { id: 'gluten', label: 'Gluten' },
  { id: 'lacteos', label: 'Lácteos' },
  { id: 'huevo', label: 'Huevo' },
  { id: 'soya', label: 'Soya' },
  { id: 'mani', label: 'Maní' },
  { id: 'frutos_secos', label: 'Frutos secos' },
  { id: 'pescado', label: 'Pescado' },
  { id: 'mariscos', label: 'Mariscos' },
  { id: 'ajonjoli', label: 'Ajonjolí' },
  { id: 'mostaza', label: 'Mostaza' },
  { id: 'sulfitos', label: 'Sulfitos' },
  { id: 'apio', label: 'Apio' },
];

export const DIETARY: ProductAttribute[] = [
  { id: 'vegetariano', label: 'Vegetariano' },
  { id: 'vegano', label: 'Vegano' },
  { id: 'sin_gluten', label: 'Sin gluten' },
  { id: 'sin_lacteos', label: 'Sin lácteos' },
  { id: 'picante', label: 'Picante' },
  { id: 'sin_azucar', label: 'Sin azúcar' },
];

export function attributeLabel(attributes: ProductAttribute[], id: string): string {
  return attributes.find((item) => item.id === id)?.label ?? id;
}
