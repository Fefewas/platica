import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'platica.db';

const DATABASE_VERSION = 4;

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentVersion = result?.user_version ?? 0;
  if (currentVersion >= DATABASE_VERSION) {
    return;
  }

  if (currentVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      CREATE TABLE recurring_items (
        id INTEGER PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
        name TEXT NOT NULL,
        amount INTEGER NOT NULL CHECK (amount > 0),
        day_of_month INTEGER CHECK (day_of_month BETWEEN 1 AND 31),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE savings_goals (
        id INTEGER PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        target_amount INTEGER NOT NULL CHECK (target_amount > 0),
        monthly_contribution INTEGER NOT NULL DEFAULT 0 CHECK (monthly_contribution >= 0),
        saved_amount INTEGER NOT NULL DEFAULT 0 CHECK (saved_amount >= 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    currentVersion = 1;
  }

  if (currentVersion === 1) {
    // La meta pasa a ser opcional: un ahorro puede no tener monto objetivo (p. ej. fondo para imprevistos).
    // SQLite no permite quitar NOT NULL/CHECK con ALTER TABLE, así que se reconstruye la tabla.
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE savings_funds (
          id INTEGER PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          target_amount INTEGER CHECK (target_amount IS NULL OR target_amount > 0),
          monthly_contribution INTEGER NOT NULL DEFAULT 0 CHECK (monthly_contribution >= 0),
          saved_amount INTEGER NOT NULL DEFAULT 0 CHECK (saved_amount >= 0),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO savings_funds (id, name, target_amount, monthly_contribution, saved_amount, created_at)
          SELECT id, name, target_amount, monthly_contribution, saved_amount, created_at FROM savings_goals;
        DROP TABLE savings_goals;
      `);
    });
    currentVersion = 2;
  }

  if (currentVersion === 2) {
    await db.execAsync(`
      CREATE TABLE daily_expenses (
        id INTEGER PRIMARY KEY NOT NULL,
        description TEXT NOT NULL,
        amount INTEGER NOT NULL CHECK (amount > 0),
        spent_on TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX daily_expenses_spent_on ON daily_expenses (spent_on);
    `);
    currentVersion = 3;
  }

  if (currentVersion === 3) {
    // Las categorías válidas viven en lib/categories.ts; los gastos ya registrados quedan en "otros".
    await db.execAsync(`ALTER TABLE daily_expenses ADD COLUMN category TEXT NOT NULL DEFAULT 'otros'`);
    currentVersion = 4;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
