import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert, StyleSheet, View } from 'react-native';

import { Body, Button, Card, ErrorMessage, ProgressBar, Screen, SectionHeader, usePalette } from '@/components/ui';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import {
  addMonthlyContribution,
  contributionThisMonth,
  isTargetReached,
  listSavingsFunds,
  monthsToReachTarget,
  type SavingsFund,
  targetProgress,
} from '@/lib/finance';
import { formatCOP } from '@/lib/money';

export default function SavingsScreen() {
  const db = useSQLiteContext();
  const palette = usePalette();
  const { data: funds, error, reload } = useFocusQuery(listSavingsFunds);

  if (error) return <Screen><ErrorMessage error={error} /></Screen>;
  if (!funds) return <Screen>{null}</Screen>;

  const totalSaved = funds.reduce((total, fund) => total + fund.savedAmount, 0);

  const contribute = async (fund: SavingsFund) => {
    try {
      await addMonthlyContribution(db, fund.id);
      reload();
    } catch (cause) {
      Alert.alert('No se pudo registrar el aporte', cause instanceof Error ? cause.message : String(cause));
    }
  };

  return (
    <Screen>
      {funds.length === 0 ? (
        <Card>
          <Body>
            Crea un ahorro y define cuánto aportar cada mes. Puedes ponerle una meta (viaje, cuota inicial) o
            dejarlo libre, como un fondo para imprevistos.
          </Body>
          <Button label="Crear ahorro" onPress={() => router.push('/ahorro')} />
        </Card>
      ) : (
        <SectionHeader title={`Total ahorrado · ${formatCOP(totalSaved)}`} />
      )}

      {funds.map((fund) => {
        const progress = targetProgress(fund);
        const reached = isTargetReached(fund);
        return (
          <Card key={fund.id}>
            <View style={styles.header}>
              <Body>{fund.name}</Body>
              {progress !== null ? <Body muted>{Math.round(progress * 100)}%</Body> : null}
            </View>
            {progress !== null ? (
              <>
                <ProgressBar progress={progress} color={reached ? palette.income : palette.savings} />
                <Body muted>
                  {formatCOP(fund.savedAmount)} de {formatCOP(fund.targetAmount ?? 0)}
                </Body>
              </>
            ) : (
              <Body muted>Ahorrado: {formatCOP(fund.savedAmount)} · sin meta</Body>
            )}
            <Body muted>{describePace(fund)}</Body>
            <View style={styles.actions}>
              <View style={styles.action}>
                <Button
                  variant="secondary"
                  label="Editar"
                  onPress={() => router.push({ pathname: '/ahorro', params: { id: String(fund.id) } })}
                />
              </View>
              <View style={styles.action}>
                <Button
                  label={reached ? 'Meta cumplida' : `Aportar ${formatCOP(contributionThisMonth(fund))}`}
                  disabled={reached || fund.monthlyContribution === 0}
                  onPress={() => contribute(fund)}
                />
              </View>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

function describePace(fund: SavingsFund): string {
  if (fund.monthlyContribution === 0) return 'Sin aporte mensual definido.';
  const pace = `Aporte mensual ${formatCOP(fund.monthlyContribution)}`;
  const months = monthsToReachTarget(fund);
  if (months === null) return pace;
  if (months === 0) return '¡Meta cumplida!';
  return `${pace} · faltan ${months} ${months === 1 ? 'mes' : 'meses'}`;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  action: { flex: 1 },
});
