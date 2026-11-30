import { Category, Product, Testimonial } from './models';

export const CATEGORIES: { id: Category | 'todos'; label: string; emoji: string }[] = [
  { id: 'todos', label: 'Todos', emoji: '🍽️' },
  { id: 'hamburguesas', label: 'Hamburguesas', emoji: '🍔' },
  { id: 'perros', label: 'Perros calientes', emoji: '🌭' },
  { id: 'salchipapas', label: 'Salchipapas', emoji: '🍟' },
  { id: 'papas', label: 'Papas francesas', emoji: '🥔' },
  { id: 'alitas', label: 'Alitas de pollo', emoji: '🍗' },
  { id: 'combos', label: 'Combos', emoji: '🎉' },
  { id: 'bebidas', label: 'Bebidas', emoji: '🥤' },
];

export const PRODUCTS: Product[] = [];

export const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Camila Rodríguez',
    role: 'Cliente frecuente',
    rating: 5,
    comment:
      'La mejor hamburguesa que he probado en la ciudad. El combo Ambrosia es mi favorito, súper completo y delicioso.',
  },
  {
    name: 'Andrés Gómez',
    role: 'Amante del picante',
    rating: 5,
    comment:
      'Pedí a domicilio y llegó rápido, caliente y bien empacado. El perro mexicano es una locura.',
  },
  {
    name: 'Valentina Torres',
    role: 'Cliente',
    rating: 4,
    comment:
      'Las salchipapas especiales son enormes y deliciosas. Excelente relación calidad-precio.',
  },
  {
    name: 'Sebastián Pérez',
    role: 'Foodie',
    rating: 5,
    comment: 'Atención impecable y sabor inigualable. Las alitas BBQ son obligatorias.',
  },
  {
    name: 'Laura Martínez',
    role: 'Cliente',
    rating: 5,
    comment:
      'El lugar es súper bonito y la comida espectacular. Ya quiero volver por la malteada.',
  },
  {
    name: 'Diego Ramírez',
    role: 'Cliente',
    rating: 5,
    comment: 'Pedí por WhatsApp en dos minutos y todo perfecto. La salsa de la casa es el secreto.',
  },
];
