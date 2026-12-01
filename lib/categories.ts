import type { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

export type ExpenseCategoryKey =
  | 'mercado'
  | 'comida'
  | 'transporte'
  | 'hogar'
  | 'salud'
  | 'ocio'
  | 'compras'
  | 'otros';

export type ExpenseCategory = { key: ExpenseCategoryKey; label: string; icon: SymbolName };

/** Categorías de gasto variable. Para agregar una, súmala aquí: la base de datos guarda la clave como texto. */
export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { key: 'mercado', label: 'Mercado', icon: { ios: 'cart.fill', android: 'shopping_cart', web: 'shopping_cart' } },
  { key: 'comida', label: 'Comida fuera', icon: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' } },
  {
    key: 'transporte',
    label: 'Transporte',
    icon: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' },
  },
  { key: 'hogar', label: 'Hogar', icon: { ios: 'house.fill', android: 'home', web: 'home' } },
  { key: 'salud', label: 'Salud', icon: { ios: 'cross.case.fill', android: 'medical_services', web: 'medical_services' } },
  { key: 'ocio', label: 'Ocio', icon: { ios: 'gamecontroller.fill', android: 'sports_esports', web: 'sports_esports' } },
  { key: 'compras', label: 'Compras', icon: { ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' } },
  { key: 'otros', label: 'Otros', icon: { ios: 'ellipsis.circle.fill', android: 'more_horiz', web: 'more_horiz' } },
];

export const DEFAULT_CATEGORY: ExpenseCategoryKey = 'otros';

const CATEGORIES_BY_KEY = new Map(EXPENSE_CATEGORIES.map((category) => [category.key, category]));

/** Devuelve la categoría; si la clave no existe (p. ej. una categoría eliminada), cae en "Otros". */
export function getCategory(key: string): ExpenseCategory {
  return CATEGORIES_BY_KEY.get(key as ExpenseCategoryKey) ?? CATEGORIES_BY_KEY.get(DEFAULT_CATEGORY)!;
}

export function isCategoryKey(key: string): key is ExpenseCategoryKey {
  return CATEGORIES_BY_KEY.has(key as ExpenseCategoryKey);
}
