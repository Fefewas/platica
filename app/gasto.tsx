import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { CategoryPicker } from '@/components/CategoryPicker';
import { ArrowButton, Button, Field, Screen, usePalette } from '@/components/ui';
import { confirmDestructive } from '@/lib/confirm';
import { addDays, formatDayLabel, type ISODate, toISODate } from '@/lib/dates';
import { deleteDailyExpense, getDailyExpense, saveDailyExpense } from '@/lib/finance';
import { formatAmountInput } from '@/lib/money';
import { type DailyExpenseForm, validateDailyExpense } from '@/lib/validation';

export default function DailyExpenseScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : undefined;
  const today = toISODate(new Date());

  const [form, setForm] = useState<DailyExpenseForm>({
    category: null,
    description: '',
    amount: '',
    spentOn: today,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof DailyExpenseForm, string>>>({});
  const [loaded, setLoaded] = useState(id === undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id === undefined) return;
    getDailyExpense(db, id)
      .then((expense) => {
        if (expense) {
          setForm({
            category: expense.category,
            description: expense.description,
            amount: formatAmountInput(String(expense.amount)),
            spentOn: expense.spentOn,
          });
        }
        setLoaded(true);
      })
      .catch((cause: unknown) => showError('No se pudo cargar el gasto', cause));
  }, [db, id]);

  const update = (changes: Partial<DailyExpenseForm>) => setForm((current) => ({ ...current, ...changes }));

  const save = async () => {
    const result = validateDailyExpense(form, today);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setBusy(true);
    try {
      await saveDailyExpense(db, result.value, id);
      router.back();
    } catch (cause) {
      showError('No se pudo guardar', cause);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (id === undefined) return;
    const confirmed = await confirmDestructive('Eliminar gasto', form.description ? `¿Eliminar "${form.description}"?` : '¿Eliminar este gasto?', 'Eliminar');
    if (!confirmed) return;
    setBusy(true);
    try {
      await deleteDailyExpense(db, id);
      router.back();
    } catch (cause) {
      showError('No se pudo eliminar', cause);
      setBusy(false);
    }
  };

  if (!loaded) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <Field
        label="Monto (COP)"
        placeholder="0"
        keyboardType="number-pad"
        autoFocus={id === undefined}
        value={form.amount}
        onChangeText={(amount) => update({ amount: formatAmountInput(amount) })}
        error={errors.amount}
      />
      <CategoryPicker
        value={form.category}
        onChange={(category) => update({ category })}
        error={errors.category}
      />
      <Field
        label="Descripción (opcional)"
        placeholder="Ej. almuerzo con el equipo"
        value={form.description}
        onChangeText={(description) => update({ description })}
        maxLength={60}
        error={errors.description}
      />
      <DayStepper value={form.spentOn} max={today} onChange={(spentOn) => update({ spentOn })} />
      <Button label="Guardar" onPress={save} disabled={busy} />
      {id !== undefined ? <Button variant="danger" label="Eliminar" onPress={remove} disabled={busy} /> : null}
    </Screen>
  );
}

function DayStepper({ value, max, onChange }: { value: ISODate; max: ISODate; onChange: (value: ISODate) => void }) {
  const palette = usePalette();
  const atMax = value >= max;
  const label = formatDayLabel(value, max);

  return (
    <View style={styles.stepper}>
      <Text style={[styles.stepperTitle, { color: palette.text }]}>Fecha</Text>
      <View style={[styles.stepperRow, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <ArrowButton direction="previous" label="Día anterior" onPress={() => onChange(addDays(value, -1))} />
        <Text accessibilityLiveRegion="polite" style={[styles.stepperValue, { color: palette.text }]}>
          {label}
        </Text>
        <ArrowButton
          direction="next"
          label="Día siguiente"
          disabled={atMax}
          onPress={() => onChange(addDays(value, 1))}
        />
      </View>
    </View>
  );
}

function showError(title: string, cause: unknown) {
  Alert.alert(title, cause instanceof Error ? cause.message : String(cause));
}

const styles = StyleSheet.create({
  stepper: { gap: 6 },
  stepperTitle: { fontSize: 14, fontWeight: '600' },
  stepperRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, minHeight: 44 },
  stepperValue: { flex: 1, textAlign: 'center', fontSize: 16 },
});
