import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Button, Card, ErrorMessage, ProgressBar, Screen, SectionHeader, usePalette } from '@/components/ui';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { computeMonthlySummary, listRecurringItems, listSavingsFunds, targetProgress } from '@/lib/finance';
import { formatCOP } from '@/lib/money';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

async function loadOverview(db: SQLiteDatabase) {
  const [items, funds] = await Promise.all([listRecurringItems(db), listSavingsFunds(db)]);
  return { items, funds, summary: computeMonthlySummary(items, funds) };
}

export default function SummaryScreen() {
  const palette = usePalette();
  const { data, error } = useFocusQuery(loadOverview);
  const today = new Date();
  const monthLabel = `${MONTH_NAMES[today.getMonth()]} ${today.getFullYear()}`;

  if (error) return <Screen><ErrorMessage error={error} /></Screen>;
  if (!data) return <Screen>{null}</Screen>;

  const { items, funds, summary } = data;
  const isEmpty = items.length === 0 && funds.length === 0;
  const availableColor = summary.available < 0 ? palette.expense : palette.income;

  return (
    <Screen>
      <Card>
        <Body muted>Disponible en {monthLabel}</Body>
        <Text
          accessibilityLabel={`Disponible ${formatCOP(summary.available)}`}
          style={[styles.available, { color: availableColor }]}>
          {formatCOP(summary.available)}
        </Text>
        <Body muted>Ingresos menos gastos fijos y aportes al ahorro.</Body>
        {summary.available < 0 ? (
          <Text style={{ color: palette.expense }}>
            Tus compromisos superan tus ingresos. Revisa gastos o reduce aportes.
          </Text>
        ) : null}
      </Card>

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
  available: { fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  breakdownValue: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  fund: { gap: 6, paddingVertical: 4 },
  fundHeader: { flexDirection: 'row', justifyContent: 'space-between' },
});
