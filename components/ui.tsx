import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export type Palette = (typeof Colors)['light'];

export function usePalette(): Palette {
  return Colors[useColorScheme()];
}

export function Screen({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.screenContent}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const palette = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }, style]}>
      {children}
    </View>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={[styles.title, { color: usePalette().text }]}>{children}</Text>;
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const palette = usePalette();
  return (
    <Text style={[styles.body, { color: muted ? palette.mutedText : palette.text }]}>{children}</Text>
  );
}

export function SectionHeader({ title, trailing }: { title: string; trailing?: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.sectionHeader}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: palette.mutedText }]}>
        {title.toUpperCase()}
      </Text>
      {trailing}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
}) {
  const palette = usePalette();
  const background = variant === 'primary' ? palette.tint : 'transparent';
  const foreground =
    variant === 'primary' ? palette.onTint : variant === 'danger' ? palette.expense : palette.tint;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: background,
          borderColor: variant === 'primary' ? background : foreground,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
      ]}>
      <Text style={[styles.buttonLabel, { color: foreground }]}>{label}</Text>
    </Pressable>
  );
}

/** Botón de flecha ‹ › para avanzar o retroceder (días, meses). */
export function ArrowButton({
  direction,
  label,
  disabled,
  onPress,
}: {
  direction: 'previous' | 'next';
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.arrowButton, { opacity: disabled ? 0.3 : pressed ? 0.5 : 1 }]}>
      <Text style={[styles.arrowSymbol, { color: palette.tint }]}>{direction === 'previous' ? '‹' : '›'}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  hint,
  ...inputProps
}: TextInputProps & { label: string; error?: string; hint?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: palette.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.mutedText}
        style={[
          styles.input,
          {
            color: palette.text,
            backgroundColor: palette.card,
            borderColor: error ? palette.expense : palette.border,
          },
        ]}
        {...inputProps}
      />
      {error ? (
        <Text style={[styles.fieldNote, { color: palette.expense }]}>{error}</Text>
      ) : hint ? (
        <Text style={[styles.fieldNote, { color: palette.mutedText }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const palette = usePalette();
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.segmented, { borderColor: palette.border, backgroundColor: palette.card }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && { backgroundColor: palette.tint }]}>
            <Text style={[styles.segmentLabel, { color: selected ? palette.onTint : palette.text }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ progress, color }: { progress: number; color: string }) {
  const palette = usePalette();
  const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.progressTrack, { backgroundColor: palette.border }]}>
      <View style={[styles.progressFill, { width: `${percent}%`, backgroundColor: color }]} />
    </View>
  );
}

export function ListRow({
  leading,
  title,
  subtitle,
  amount,
  amountColor,
  onPress,
}: {
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  amount: string;
  amountColor: string;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre el formulario para editar"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: palette.border, opacity: pressed ? 0.6 : 1 },
      ]}>
      {leading}
      <View style={styles.rowText}>
        <Text style={[styles.body, { color: palette.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text style={[styles.caption, { color: palette.mutedText }]}>{subtitle}</Text> : null}
      </View>
      <Text style={[styles.rowAmount, { color: amountColor }]}>{amount}</Text>
    </Pressable>
  );
}

export function ErrorMessage({ error }: { error: Error }) {
  return (
    <Card>
      <Text style={{ color: usePalette().expense }}>No se pudieron cargar los datos: {error.message}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  screenContent: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: 16, gap: 8 },
  title: { fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  body: { fontSize: 16 },
  caption: { fontSize: 13, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  sectionTitle: { fontSize: 13, fontWeight: '600', letterSpacing: 0.5 },
  button: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 16, fontWeight: '600' },
  arrowButton: { width: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  arrowSymbol: { fontSize: 28, fontWeight: '600' },
  field: { gap: 6 },
  fieldLabel: { fontSize: 14, fontWeight: '600' },
  fieldNote: { fontSize: 13 },
  input: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 16 },
  segmented: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, padding: 3 },
  segment: { flex: 1, minHeight: 38, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segmentLabel: { fontSize: 15, fontWeight: '600' },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1 },
  rowAmount: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
