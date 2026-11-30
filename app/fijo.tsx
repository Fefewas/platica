import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { Button, Field, Screen, SegmentedControl } from '@/components/ui';
import { confirmDestructive } from '@/lib/confirm';
import { deleteRecurringItem, getRecurringItem, type RecurringKind, saveRecurringItem } from '@/lib/finance';
import { formatAmountInput } from '@/lib/money';
import { type RecurringItemForm, validateRecurringItem } from '@/lib/validation';

const KIND_OPTIONS: { value: RecurringKind; label: string }[] = [
  { value: 'income', label: 'Ingreso' },
  { value: 'expense', label: 'Gasto' },
];

export default function RecurringItemScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  const id = params.id ? Number(params.id) : undefined;

  const [form, setForm] = useState<RecurringItemForm>({
    kind: params.kind === 'income' ? 'income' : 'expense',
    name: '',
    amount: '',
    day: '',
  });
  const [errors, setErrors] = useState<Partial<Record<'name' | 'amount' | 'day', string>>>({});
  const [loaded, setLoaded] = useState(id === undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id === undefined) return;
    getRecurringItem(db, id)
      .then((item) => {
        if (item) {
          setForm({
            kind: item.kind,
            name: item.name,
            amount: formatAmountInput(String(item.amount)),
            day: item.dayOfMonth === null ? '' : String(item.dayOfMonth),
          });
        }
        setLoaded(true);
      })
      .catch((cause: unknown) => showError('No se pudo cargar el movimiento', cause));
  }, [db, id]);

  const update = (changes: Partial<RecurringItemForm>) => setForm((current) => ({ ...current, ...changes }));

  const save = async () => {
    const result = validateRecurringItem(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setBusy(true);
    try {
      await saveRecurringItem(db, result.value, id);
      router.back();
    } catch (cause) {
      showError('No se pudo guardar', cause);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (id === undefined) return;
    const confirmed = await confirmDestructive('Eliminar movimiento', `¿Eliminar "${form.name}"?`, 'Eliminar');
    if (!confirmed) return;
    setBusy(true);
    try {
      await deleteRecurringItem(db, id);
      router.back();
    } catch (cause) {
      showError('No se pudo eliminar', cause);
      setBusy(false);
    }
  };

  if (!loaded) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <SegmentedControl options={KIND_OPTIONS} value={form.kind} onChange={(kind) => update({ kind })} />
      <Field
        label="Nombre"
        placeholder={form.kind === 'income' ? 'Salario' : 'Arriendo'}
        value={form.name}
        onChangeText={(name) => update({ name })}
        maxLength={60}
        error={errors.name}
      />
      <Field
        label="Monto mensual (COP)"
        placeholder="0"
        keyboardType="number-pad"
        value={form.amount}
        onChangeText={(amount) => update({ amount: formatAmountInput(amount) })}
        error={errors.amount}
      />
      <Field
        label="Día del mes (opcional)"
        placeholder="Ej. 5"
        keyboardType="number-pad"
        maxLength={2}
        value={form.day}
        onChangeText={(day) => update({ day: day.replace(/\D/g, '') })}
        error={errors.day}
        hint={form.kind === 'income' ? 'Día en que recibes el dinero.' : 'Día en que vence el pago.'}
      />
      <Button label="Guardar" onPress={save} disabled={busy} />
      {id !== undefined ? <Button variant="danger" label="Eliminar" onPress={remove} disabled={busy} /> : null}
    </Screen>
  );
}

function showError(title: string, cause: unknown) {
  Alert.alert(title, cause instanceof Error ? cause.message : String(cause));
}
