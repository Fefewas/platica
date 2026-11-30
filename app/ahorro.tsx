import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { Button, Field, Screen } from '@/components/ui';
import { confirmDestructive } from '@/lib/confirm';
import { deleteSavingsFund, getSavingsFund, saveSavingsFund } from '@/lib/finance';
import { formatAmountInput } from '@/lib/money';
import { type SavingsFundForm, validateSavingsFund } from '@/lib/validation';

export default function SavingsFundScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : undefined;

  const [form, setForm] = useState<SavingsFundForm>({ name: '', target: '', contribution: '', saved: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof SavingsFundForm, string>>>({});
  const [loaded, setLoaded] = useState(id === undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id === undefined) return;
    getSavingsFund(db, id)
      .then((fund) => {
        if (fund) {
          setForm({
            name: fund.name,
            target: fund.targetAmount === null ? '' : formatAmountInput(String(fund.targetAmount)),
            contribution: formatAmountInput(String(fund.monthlyContribution)),
            saved: formatAmountInput(String(fund.savedAmount)),
          });
        }
        setLoaded(true);
      })
      .catch((cause: unknown) => showError('No se pudo cargar el ahorro', cause));
  }, [db, id]);

  const update = (changes: Partial<SavingsFundForm>) => setForm((current) => ({ ...current, ...changes }));

  const save = async () => {
    const result = validateSavingsFund(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setBusy(true);
    try {
      await saveSavingsFund(db, result.value, id);
      router.back();
    } catch (cause) {
      showError('No se pudo guardar', cause);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (id === undefined) return;
    const confirmed = await confirmDestructive('Eliminar ahorro', `¿Eliminar "${form.name}"?`, 'Eliminar');
    if (!confirmed) return;
    setBusy(true);
    try {
      await deleteSavingsFund(db, id);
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
        label="Nombre"
        placeholder="Fondo para imprevistos"
        value={form.name}
        onChangeText={(name) => update({ name })}
        maxLength={60}
        error={errors.name}
      />
      <Field
        label="Aporte mensual (COP)"
        placeholder="0"
        keyboardType="number-pad"
        value={form.contribution}
        onChangeText={(contribution) => update({ contribution: formatAmountInput(contribution) })}
        error={errors.contribution}
        hint="Se descuenta del disponible de cada mes."
      />
      <Field
        label="Ahorrado hasta hoy (COP)"
        placeholder="0"
        keyboardType="number-pad"
        value={form.saved}
        onChangeText={(saved) => update({ saved: formatAmountInput(saved) })}
        error={errors.saved}
      />
      <Field
        label="Meta (opcional, COP)"
        placeholder="Sin meta"
        keyboardType="number-pad"
        value={form.target}
        onChangeText={(target) => update({ target: formatAmountInput(target) })}
        error={errors.target}
        hint="Déjala vacía si ahorras sin un monto objetivo."
      />
      <Button label="Guardar" onPress={save} disabled={busy} />
      {id !== undefined ? <Button variant="danger" label="Eliminar" onPress={remove} disabled={busy} /> : null}
    </Screen>
  );
}

function showError(title: string, cause: unknown) {
  Alert.alert(title, cause instanceof Error ? cause.message : String(cause));
}
