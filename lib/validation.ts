import { type ExpenseCategoryKey, isCategoryKey } from '@/lib/categories';
import type { ISODate } from '@/lib/dates';
import {
  type DailyExpenseInput,
  NAME_MAX_LENGTH,
  type RecurringItemInput,
  type RecurringKind,
  type SavingsFundInput,
} from '@/lib/finance';
import { parseCOP } from '@/lib/money';

type ValidationResult<TValue, TField extends string> =
  | { ok: true; value: TValue }
  | { ok: false; errors: Partial<Record<TField, string>> };

function validateName(name: string): string | undefined {
  const trimmed = name.trim();
  if (trimmed === '') return 'Escribe un nombre.';
  if (trimmed.length > NAME_MAX_LENGTH) return `Máximo ${NAME_MAX_LENGTH} caracteres.`;
  return undefined;
}

export type RecurringItemForm = { kind: RecurringKind; name: string; amount: string; day: string };
type RecurringItemField = 'name' | 'amount' | 'day';

export function validateRecurringItem(
  form: RecurringItemForm
): ValidationResult<RecurringItemInput, RecurringItemField> {
  const errors: Partial<Record<RecurringItemField, string>> = {};
  const amount = parseCOP(form.amount);
  const day = form.day.trim() === '' ? null : Number(form.day);

  const nameError = validateName(form.name);
  if (nameError) errors.name = nameError;
  if (amount === null || amount <= 0) errors.amount = 'El monto debe ser mayor que cero.';
  if (day !== null && (!Number.isInteger(day) || day < 1 || day > 31)) {
    errors.day = 'Usa un día entre 1 y 31, o déjalo vacío.';
  }

  if (Object.keys(errors).length > 0 || amount === null) return { ok: false, errors };
  return { ok: true, value: { kind: form.kind, name: form.name.trim(), amount, dayOfMonth: day } };
}

export type DailyExpenseForm = {
  category: ExpenseCategoryKey | null;
  description: string;
  amount: string;
  spentOn: ISODate;
};
type DailyExpenseField = 'category' | 'description' | 'amount' | 'spentOn';

export function validateDailyExpense(
  form: DailyExpenseForm,
  today: ISODate
): ValidationResult<DailyExpenseInput, DailyExpenseField> {
  const errors: Partial<Record<DailyExpenseField, string>> = {};
  const amount = parseCOP(form.amount);
  const description = form.description.trim();

  if (form.category === null || !isCategoryKey(form.category)) errors.category = 'Elige una categoría.';
  if (description.length > NAME_MAX_LENGTH) errors.description = `Máximo ${NAME_MAX_LENGTH} caracteres.`;
  if (amount === null || amount <= 0) errors.amount = 'El monto debe ser mayor que cero.';
  if (form.spentOn > today) errors.spentOn = 'La fecha no puede ser futura.';

  if (Object.keys(errors).length > 0 || amount === null || form.category === null) return { ok: false, errors };
  return { ok: true, value: { category: form.category, description, amount, spentOn: form.spentOn } };
}

export type SavingsFundForm = { name: string; target: string; contribution: string; saved: string };
type SavingsFundField = 'name' | 'target' | 'contribution' | 'saved';

export function validateSavingsFund(
  form: SavingsFundForm
): ValidationResult<SavingsFundInput, SavingsFundField> {
  const errors: Partial<Record<SavingsFundField, string>> = {};
  const target = parseCOP(form.target);
  const contribution = parseCOP(form.contribution) ?? 0;
  const saved = parseCOP(form.saved) ?? 0;

  const nameError = validateName(form.name);
  if (nameError) errors.name = nameError;
  if (target !== null && target <= 0) errors.target = 'La meta debe ser mayor que cero, o déjala vacía.';
  if (target !== null && target > 0 && saved > target) {
    errors.saved = 'Lo ahorrado no puede superar la meta.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { name: form.name.trim(), targetAmount: target, monthlyContribution: contribution, savedAmount: saved },
  };
}
