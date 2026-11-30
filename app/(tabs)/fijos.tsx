import { router } from 'expo-router';

import { Body, Button, Card, ErrorMessage, ListRow, Screen, SectionHeader, usePalette } from '@/components/ui';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { listRecurringItems, type RecurringItem, type RecurringKind } from '@/lib/finance';
import { formatCOP } from '@/lib/money';

const SECTIONS: { kind: RecurringKind; title: string; addLabel: string; empty: string }[] = [
  {
    kind: 'income',
    title: 'Ingresos',
    addLabel: 'Agregar ingreso',
    empty: 'Aún no registras ingresos (salario, honorarios, arriendos...).',
  },
  {
    kind: 'expense',
    title: 'Gastos fijos',
    addLabel: 'Agregar gasto fijo',
    empty: 'Aún no registras gastos fijos (arriendo, servicios, créditos...).',
  },
];

export default function RecurringItemsScreen() {
  const palette = usePalette();
  const { data: items, error } = useFocusQuery(listRecurringItems);

  if (error) return <Screen><ErrorMessage error={error} /></Screen>;
  if (!items) return <Screen>{null}</Screen>;

  return (
    <Screen>
      {SECTIONS.map((section) => {
        const sectionItems = items.filter((item) => item.kind === section.kind);
        const total = sectionItems.reduce((sum, item) => sum + item.amount, 0);
        const color = section.kind === 'income' ? palette.income : palette.expense;

        return (
          <Card key={section.kind}>
            <SectionHeader title={`${section.title} · ${formatCOP(total)}`} />
            {sectionItems.length === 0 ? <Body muted>{section.empty}</Body> : null}
            {sectionItems.map((item) => (
              <ListRow
                key={item.id}
                title={item.name}
                subtitle={describeDay(item)}
                amount={formatCOP(item.amount)}
                amountColor={color}
                onPress={() => router.push({ pathname: '/fijo', params: { id: String(item.id) } })}
              />
            ))}
            <Button
              variant="secondary"
              label={section.addLabel}
              onPress={() => router.push({ pathname: '/fijo', params: { kind: section.kind } })}
            />
          </Card>
        );
      })}
    </Screen>
  );
}

function describeDay(item: RecurringItem): string | undefined {
  if (item.dayOfMonth === null) return undefined;
  return item.kind === 'income' ? `Llega el día ${item.dayOfMonth}` : `Se paga el día ${item.dayOfMonth}`;
}
