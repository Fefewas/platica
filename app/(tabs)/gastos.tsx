import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CategoryIcon } from '@/components/CategoryPicker';
import {
  ArrowButton,
  Body,
  Button,
  Card,
  ErrorMessage,
  ListRow,
  ProgressBar,
  Screen,
  SectionHeader,
  usePalette,
} from '@/components/ui';
import { getCategory } from '@/lib/categories';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { formatDayLabel, formatMonth, isSameMonth, type Month, monthOf, shiftMonth } from '@/lib/dates';
import { type DailyExpense, expenseTitle, listDailyExpenses, sumAmounts, totalsByCategory } from '@/lib/finance';
import { formatCOP } from '@/lib/money';

export default function DailyExpensesScreen() {
  const palette = usePalette();
  const currentMonth = monthOf(new Date());
  const [month, setMonth] = useState<Month>(currentMonth);
  const query = useCallback((db: SQLiteDatabase) => listDailyExpenses(db, month), [month]);
  const { data: expenses, error } = useFocusQuery(query);
  const isCurrentMonth = isSameMonth(month, currentMonth);

  return (
    <Screen>
      <View style={styles.monthNav}>
        <ArrowButton direction="previous" label="Mes anterior" onPress={() => setMonth(shiftMonth(month, -1))} />
        <Text accessibilityRole="header" style={[styles.monthLabel, { color: palette.text }]}>
          {formatMonth(month)}
        </Text>
        <ArrowButton
          direction="next"
          label="Mes siguiente"
          disabled={isCurrentMonth}
          onPress={() => setMonth(shiftMonth(month, 1))}
        />
      </View>

      {error ? <ErrorMessage error={error} /> : null}

      {expenses ? (
        <>
          <Card>
            <Body muted>Gastado en {formatMonth(month).toLowerCase()}</Body>
            <Text style={[styles.total, { color: palette.expense }]}>{formatCOP(sumAmounts(expenses))}</Text>
            {isCurrentMonth ? <Button label="Registrar gasto" onPress={() => router.push('/gasto')} /> : null}
          </Card>

          {expenses.length === 0 ? <Body muted>No hay gastos registrados en este mes.</Body> : null}

          {expenses.length > 0 ? (
            <Card>
              <SectionHeader title="Por categoría" />
              {totalsByCategory(expenses).map(({ category, total, share }) => (
                <View key={category} style={styles.categoryRow}>
                  <View style={styles.categoryHeader}>
                    <CategoryIcon category={category} color={palette.mutedText} />
                    <View style={styles.categoryName}>
                      <Body>{getCategory(category).label}</Body>
                    </View>
                    <Text style={[styles.categoryTotal, { color: palette.text }]}>
                      {formatCOP(total)} · {Math.round(share * 100)}%
                    </Text>
                  </View>
                  <ProgressBar progress={share} color={palette.expense} />
                </View>
              ))}
            </Card>
          ) : null}

          {groupByDay(expenses).map(([day, dayExpenses]) => (
            <Card key={day}>
              <SectionHeader title={`${formatDayLabel(day)} · ${formatCOP(sumAmounts(dayExpenses))}`} />
              {dayExpenses.map((expense) => (
                <ListRow
                  key={expense.id}
                  leading={<CategoryIcon category={expense.category} color={palette.mutedText} />}
                  title={expenseTitle(expense)}
                  subtitle={expense.description ? getCategory(expense.category).label : undefined}
                  amount={formatCOP(expense.amount)}
                  amountColor={palette.expense}
                  onPress={() => router.push({ pathname: '/gasto', params: { id: String(expense.id) } })}
                />
              ))}
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

/** Agrupa por fecha conservando el orden de la consulta (más reciente primero). */
function groupByDay(expenses: DailyExpense[]): [string, DailyExpense[]][] {
  const groups = new Map<string, DailyExpense[]>();
  for (const expense of expenses) {
    groups.set(expense.spentOn, [...(groups.get(expense.spentOn) ?? []), expense]);
  }
  return [...groups.entries()];
}

const styles = StyleSheet.create({
  monthNav: { flexDirection: 'row', alignItems: 'center' },
  monthLabel: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '600' },
  categoryRow: { gap: 6, paddingVertical: 4 },
  categoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryName: { flex: 1 },
  categoryTotal: { fontSize: 14, fontVariant: ['tabular-nums'] },
  total: { fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
