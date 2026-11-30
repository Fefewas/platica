import type { SQLiteDatabase } from 'expo-sqlite';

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

// ---------- Cálculos ----------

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
