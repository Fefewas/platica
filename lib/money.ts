/** Montos en pesos colombianos (COP), siempre enteros: sin centavos. */

const MAX_AMOUNT_DIGITS = 13;

export function formatCOP(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const digits = Math.abs(Math.round(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}$ ${digits}`;
}

/** Convierte lo que escribe el usuario ("1.250.000", "$ 80000") a entero. Devuelve null si no hay dígitos. */
export function parseCOP(input: string): number | null {
  const digits = input.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS);
  return digits === '' ? null : Number(digits);
}

/** Formatea mientras se escribe en un campo de monto. */
export function formatAmountInput(input: string): string {
  const amount = parseCOP(input);
  return amount === null ? '' : formatCOP(amount).replace('$ ', '');
}
