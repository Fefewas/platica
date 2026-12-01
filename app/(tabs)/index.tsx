import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Button, Card, ErrorMessage, ProgressBar, Screen, SectionHeader, usePalette } from '@/components/ui';
import { SwipeableCard } from '@/components/SwipeableCard';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { formatMonth, monthOf } from '@/lib/dates';
import {
  computeDailyBudget,
  computeMonthlySummary,
  listDailyExpenses,
  listRecurringItems,
  listSavingsFunds,
  targetProgress,
} from '@/lib/finance';
import { formatCOP } from '@/lib/money';

async function loadOverview(db: SQLiteDatabase) {
  const today = new Date();
  const [items, funds, expenses] = await Promise.all([
    listRecurringItems(db),
    listSavingsFunds(db),
    listDailyExpenses(db, monthOf(today)),
  ]);
  const summary = computeMonthlySummary(items, funds);
  return { items, funds, summary, budget: computeDailyBudget(summary.available, expenses, today) };
}

export default function SummaryScreen() {
  const palette = usePalette();
  const { data, error } = useFocusQuery(loadOverview);
  const monthLabel = formatMonth(monthOf(new Date()));

  if (error) return <Screen><ErrorMessage error={error} /></Screen>;
  if (!data) return <Screen>{null}</Screen>;

  const { items, funds, summary, budget } = data;
  const isEmpty = items.length === 0 && funds.length === 0;
  const remainingColor = budget.remainingThisMonth < 0 ? palette.expense : palette.income;
  const leftTodayColor = budget.leftToday < 0 ? palette.expense : palette.income;

  return (
    <Screen>
      <SwipeableCard
        pages={[
          {
            key: 'available',
            label: 'Disponible del mes',
            content: (
              <>
                <Body muted>Disponible en {monthLabel}</Body>
                <Text
                  accessibilityLabel={`Disponible ${formatCOP(budget.remainingThisMonth)}`}
                  style={[styles.headline, { color: remainingColor }]}>
                  {formatCOP(budget.remainingThisMonth)}
                </Text>
                <Body muted>
                  Libre del mes {formatCOP(summary.available)} · gastado {formatCOP(budget.spentThisMonth)}
                </Body>
                {summary.available < 0 ? (
                  <Text style={{ color: palette.expense }}>
                    Tus compromisos superan tus ingresos. Revisa gastos o reduce aportes.
                  </Text>
                ) : budget.remainingThisMonth < 0 ? (
                  <Text style={{ color: palette.expense }}>Este mes ya gastaste más de lo que tenías libre.</Text>
                ) : null}
              </>
            ),
          },
          {
            key: 'daily',
            label: 'Gasto diario ideal',
            content: (
              <>
                <Body muted>Te queda para hoy</Body>
                <Text
                  accessibilityLabel={`Te queda para hoy ${formatCOP(budget.leftToday)}`}
                  style={[styles.headline, { color: leftTodayColor }]}>
                  {formatCOP(budget.leftToday)}
                </Text>
                <Body muted>
                  Gasto diario ideal {formatCOP(budget.idealToday)} · gastado hoy {formatCOP(budget.spentToday)}
                </Body>
                <Body muted>
                  Calculado con lo que queda libre entre {budget.daysLeft}{' '}
                  {budget.daysLeft === 1 ? 'día' : 'días'} que faltan del mes.
                </Body>
                {budget.leftToday < 0 ? (
                  <Text style={{ color: palette.expense }}>
                    Hoy te pasaste {formatCOP(-budget.leftToday)}. Mañana el ideal se ajusta.
                  </Text>
                ) : null}
              </>
            ),
          },
        ]}
      />

      <Button label="Registrar gasto" onPress={() => router.push('/gasto')} />

      <Card>
        <BreakdownRow label="Ingresos fijos" value={summary.totalIncome} color={palette.income} />
        <BreakdownRow label="Gastos fijos" value={-summary.totalExpenses} color={palette.expense} />
        <BreakdownRow label="Aportes al ahorro" value={-summary.plannedSavings} color={palette.savings} />
      </Card>

      {isEmpty ? (
        <Card>
          <Body>Empieza registrando tu salario y tus gastos fijos del mes.</Body>
          <Button label="Agregar movimiento fijo" onPress={() => router.push('/fijo')} />
        </Card>
      ) : null}

      {funds.length > 0 ? (
        <>
          <SectionHeader title="Ahorro" />
          <Card>
            {funds.map((fund) => {
              const progress = targetProgress(fund);
              return (
                <View key={fund.id} style={styles.fund}>
                  <View style={styles.fundHeader}>
                    <Body>{fund.name}</Body>
                    <Body muted>
                      {progress === null ? formatCOP(fund.savedAmount) : `${Math.round(progress * 100)}%`}
                    </Body>
                  </View>
                  {progress !== null ? <ProgressBar progress={progress} color={palette.savings} /> : null}
                </View>
              );
            })}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function BreakdownRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.breakdownRow}>
      <Body>{label}</Body>
      <Text style={[styles.breakdownValue, { color }]}>{formatCOP(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headline: { fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  breakdownValue: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  fund: { gap: 6, paddingVertical: 4 },
  fundHeader: { flexDirection: 'row', justifyContent: 'space-between' },
});
