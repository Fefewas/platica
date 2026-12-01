import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/components/ui';
import { EXPENSE_CATEGORIES, type ExpenseCategoryKey, getCategory } from '@/lib/categories';

export function CategoryIcon({ category, size = 20, color }: { category: string; size?: number; color: string }) {
  return <SymbolView name={getCategory(category).icon} size={size} tintColor={color} />;
}

export function CategoryPicker({
  value,
  onChange,
  error,
}: {
  value: ExpenseCategoryKey | null;
  onChange: (value: ExpenseCategoryKey) => void;
  error?: string;
}) {
  const palette = usePalette();
  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: palette.text }]}>Categoría</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Categoría" style={styles.grid}>
        {EXPENSE_CATEGORIES.map((category) => {
          const selected = category.key === value;
          const foreground = selected ? palette.onTint : palette.text;
          return (
            <Pressable
              key={category.key}
              accessibilityRole="radio"
              accessibilityLabel={category.label}
              accessibilityState={{ selected }}
              onPress={() => onChange(category.key)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: selected ? palette.tint : palette.card,
                  borderColor: selected ? palette.tint : error ? palette.expense : palette.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <CategoryIcon category={category.key} size={18} color={foreground} />
              <Text style={[styles.chipLabel, { color: foreground }]}>{category.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={[styles.error, { color: palette.expense }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipLabel: { fontSize: 15 },
  error: { fontSize: 13 },
});
