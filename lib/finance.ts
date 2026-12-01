import type { SQLiteDatabase } from 'expo-sqlite';

import { type ExpenseCategoryKey, getCategory } from '@/lib/categories';
import { daysInMonth, type ISODate, type Month, monthRange, toISODate } from '@/lib/dates';

export type RecurringKind = 'income' | 'expense';

export type RecurringItem = {
  id: number;
  kind: RecurringKind;
  name: string;
  amount: number;
  dayOfMonth: number | null;
};

export type RecurringItemInput = Omit<RecurringItem, 'id'>;

/** Un ahorro con aporte mensual. La meta (targetAmount) es opcional: null = ahorro libre, sin tope. */
export type SavingsFund = {
  id: number;
  name: string;
  targetAmount: number | null;
  monthlyContribution: number;
  savedAmount: number;
};

export type SavingsFundInput = Omit<SavingsFund, 'id'>;

/** Gasto variable del día a día (mercado, transporte, domicilios...). */
export type DailyExpense = {
  id: number;
  category: ExpenseCategoryKey;
  /** Opcional: '' si el usuario no escribió nada. */
  description: string;
  amount: number;
  spentOn: ISODate;
};

export type DailyExpenseInput = Omit<DailyExpense, 'id'>;

export type DailyBudget = {
  spentThisMonth: number;
  spentToday: number;
  /** Disponible del mes menos lo gastado en el mes. */
  remainingThisMonth: number;
  /** Días que faltan del mes, incluido hoy. */
  daysLeft: number;
  idealToday: number;
  /** Lo que queda del ideal de hoy; negativo si ya te pasaste. */
  leftToday: number;
};

export type MonthlySummary = {
  totalIncome: number;
  totalExpenses: number;
  plannedSavings: number;
  available: number;
};

export const NAME_MAX_LENGTH = 60;

// ---------- Movimientos fijos ----------

const RECURRING_COLUMNS = 'id, kind, name, amount, day_of_month AS dayOfMonth';

export function listRecurringItems(db: SQLiteDatabase): Promise<RecurringItem[]> {
  return db.getAllAsync<RecurringItem>(
    `SELECT ${RECURRING_COLUMNS} FROM recurring_items
     ORDER BY kind, day_of_month IS NULL, day_of_month, name COLLATE NOCASE`
  );
}

export function getRecurringItem(db: SQLiteDatabase, id: number): Promise<RecurringItem | null> {
  return db.getFirstAsync<RecurringItem>(
    `SELECT ${RECURRING_COLUMNS} FROM recurring_items WHERE id = ?`,
    [id]
  );
}

export async function saveRecurringItem(
  db: SQLiteDatabase,
  input: RecurringItemInput,
  id?: number
): Promise<void> {
  const params = [input.kind, input.name, input.amount, input.dayOfMonth];
  if (id === undefined) {
    await db.runAsync(
      'INSERT INTO recurring_items (kind, name, amount, day_of_month) VALUES (?, ?, ?, ?)',
      params
    );
  } else {
    await db.runAsync(
      'UPDATE recurring_items SET kind = ?, name = ?, amount = ?, day_of_month = ? WHERE id = ?',
      [...params, id]
    );
  }
}

export async function deleteRecurringItem(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM recurring_items WHERE id = ?', [id]);
}

// ---------- Ahorros ----------

const FUND_COLUMNS = `id, name, target_amount AS targetAmount,
  monthly_contribution AS monthlyContribution, saved_amount AS savedAmount`;

export function listSavingsFunds(db: SQLiteDatabase): Promise<SavingsFund[]> {
  // Los ahorros con meta cumplida van al final.
  return db.getAllAsync<SavingsFund>(
    `SELECT ${FUND_COLUMNS} FROM savings_funds
     ORDER BY (target_amount IS NOT NULL AND saved_amount >= target_amount), name COLLATE NOCASE`
  );
}

export function getSavingsFund(db: SQLiteDatabase, id: number): Promise<SavingsFund | null> {
  return db.getFirstAsync<SavingsFund>(`SELECT ${FUND_COLUMNS} FROM savings_funds WHERE id = ?`, [
    id,
  ]);
}

export async function saveSavingsFund(
  db: SQLiteDatabase,
  input: SavingsFundInput,
  id?: number
): Promise<void> {
  const params = [input.name, input.targetAmount, input.monthlyContribution, input.savedAmount];
  if (id === undefined) {
    await db.runAsync(
      `INSERT INTO savings_funds (name, target_amount, monthly_contribution, saved_amount)
       VALUES (?, ?, ?, ?)`,
      params
    );
  } else {
    await db.runAsync(
      `UPDATE savings_funds
       SET name = ?, target_amount = ?, monthly_contribution = ?, saved_amount = ?
       WHERE id = ?`,
      [...params, id]
    );
  }
}

export async function deleteSavingsFund(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM savings_funds WHERE id = ?', [id]);
}

/** Suma el aporte mensual a lo ahorrado; si hay meta, sin pasarse de ella. */
export async function addMonthlyContribution(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync(
    `UPDATE savings_funds
     SET saved_amount = CASE
       WHEN target_amount IS NULL THEN saved_amount + monthly_contribution
       ELSE MIN(target_amount, saved_amount + monthly_contribution)
     END
     WHERE id = ?`,
    [id]
  );
}

// ---------- Gastos diarios (variables) ----------

const DAILY_EXPENSE_COLUMNS = 'id, category, description, amount, spent_on AS spentOn';

export function listDailyExpenses(db: SQLiteDatabase, month: Month): Promise<DailyExpense[]> {
  const { from, to } = monthRange(month);
  return db.getAllAsync<DailyExpense>(
    `SELECT ${DAILY_EXPENSE_COLUMNS} FROM daily_expenses
     WHERE spent_on >= ? AND spent_on < ?
     ORDER BY spent_on DESC, id DESC`,
    [from, to]
  );
}

export function getDailyExpense(db: SQLiteDatabase, id: number): Promise<DailyExpense | null> {
  return db.getFirstAsync<DailyExpense>(
    `SELECT ${DAILY_EXPENSE_COLUMNS} FROM daily_expenses WHERE id = ?`,
    [id]
  );
}

export async function saveDailyExpense(
  db: SQLiteDatabase,
  input: DailyExpenseInput,
  id?: number
): Promise<void> {
  const params = [input.category, input.description, input.amount, input.spentOn];
  if (id === undefined) {
    await db.runAsync(
      'INSERT INTO daily_expenses (category, description, amount, spent_on) VALUES (?, ?, ?, ?)',
      params
    );
  } else {
    await db.runAsync(
      'UPDATE daily_expenses SET category = ?, description = ?, amount = ?, spent_on = ? WHERE id = ?',
      [...params, id]
    );
  }
}

export async function deleteDailyExpense(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM daily_expenses WHERE id = ?', [id]);
}

// ---------- Cálculos ----------

/** Nombre a mostrar: la descripción o, si no hay, la categoría. */
export function expenseTitle(expense: DailyExpense): string {
  return expense.description || getCategory(expense.category).label;
}

export type CategoryTotal = { category: ExpenseCategoryKey; total: number; share: number };

/** Total por categoría, de mayor a menor; share es la fracción (0..1) del total gastado. */
export function totalsByCategory(expenses: DailyExpense[]): CategoryTotal[] {
  const totals = new Map<ExpenseCategoryKey, number>();
  for (const expense of expenses) {
    const key = getCategory(expense.category).key;
    totals.set(key, (totals.get(key) ?? 0) + expense.amount);
  }
  const grandTotal = sumAmounts(expenses);
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total, share: grandTotal === 0 ? 0 : total / grandTotal }))
    .sort((a, b) => b.total - a.total);
}

export function sumAmounts(expenses: { amount: number }[]): number {
  return expenses.reduce((total, expense) => total + expense.amount, 0);
}

/**
 * Presupuesto de gasto variable del mes en curso.
 * El ideal de hoy reparte lo que quedaba libre al empezar el día entre los días que faltan (incluido hoy),
 * así no cambia mientras registras gastos durante el día.
 */
export function computeDailyBudget(
  available: number,
  expensesThisMonth: DailyExpense[],
  today: Date
): DailyBudget {
  const todayISO = toISODate(today);
  const spentThisMonth = sumAmounts(expensesThisMonth);
  const spentToday = sumAmounts(expensesThisMonth.filter((expense) => expense.spentOn === todayISO));
  const daysLeft = daysInMonth(today) - today.getDate() + 1;
  const availableAtStartOfToday = available - (spentThisMonth - spentToday);
  const idealToday = Math.max(0, Math.floor(availableAtStartOfToday / daysLeft));

  return {
    spentThisMonth,
    spentToday,
    remainingThisMonth: available - spentThisMonth,
    daysLeft,
    idealToday,
    leftToday: idealToday - spentToday,
  };
}

/** Lo que falta para la meta; null si el ahorro no tiene meta. */
export function remainingToTarget(fund: SavingsFund): number | null {
  return fund.targetAmount === null ? null : Math.max(0, fund.targetAmount - fund.savedAmount);
}

export function isTargetReached(fund: SavingsFund): boolean {
  return remainingToTarget(fund) === 0;
}

/** Progreso entre 0 y 1; null si el ahorro no tiene meta. */
export function targetProgress(fund: SavingsFund): number | null {
  return fund.targetAmount === null ? null : Math.min(1, fund.savedAmount / fund.targetAmount);
}

/** Meses que faltan para la meta aportando la cuota; null si no hay meta o no hay aporte. */
export function monthsToReachTarget(fund: SavingsFund): number | null {
  const remaining = remainingToTarget(fund);
  if (remaining === null) return null;
  if (remaining === 0) return 0;
  if (fund.monthlyContribution === 0) return null;
  return Math.ceil(remaining / fund.monthlyContribution);
}

/** Aporte de este mes: la cuota, o lo que falte para la meta si es menos. */
export function contributionThisMonth(fund: SavingsFund): number {
  const remaining = remainingToTarget(fund);
  return remaining === null ? fund.monthlyContribution : Math.min(fund.monthlyContribution, remaining);
}

export function computeMonthlySummary(
  items: RecurringItem[],
  funds: SavingsFund[]
): MonthlySummary {
  const sumByKind = (kind: RecurringKind) =>
    items.filter((item) => item.kind === kind).reduce((total, item) => total + item.amount, 0);

  const totalIncome = sumByKind('income');
  const totalExpenses = sumByKind('expense');
  const plannedSavings = funds.reduce((total, fund) => total + contributionThisMonth(fund), 0);

  return {
    totalIncome,
    totalExpenses,
    plannedSavings,
    available: totalIncome - totalExpenses - plannedSavings,
  };
}
