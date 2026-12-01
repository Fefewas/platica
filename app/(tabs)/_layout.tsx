import { type Href, Link, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { type ColorValue, Pressable } from 'react-native';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { usePalette } from '@/components/ui';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

function TabIcon({ name, color }: { name: SymbolName; color: ColorValue }) {
  return <SymbolView name={name} tintColor={color} size={26} />;
}

function AddButton({ href, label }: { href: Href; label: string }) {
  const palette = usePalette();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={{ marginRight: 16 }}>
        {({ pressed }) => (
          <SymbolView
            name={{ ios: 'plus.circle.fill', android: 'add_circle', web: 'add_circle' }}
            size={28}
            tintColor={palette.tint}
            style={{ opacity: pressed ? 0.5 : 1 }}
          />
        )}
      </Pressable>
    </Link>
  );
}

export default function TabLayout() {
  const palette = usePalette();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: palette.tabIconSelected,
        tabBarInactiveTintColor: palette.tabIconDefault,
        // Disable the static render of the header on web
        // to prevent a hydration error in React Navigation v6.
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Resumen',
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: 'chart.pie.fill', android: 'pie_chart', web: 'pie_chart' }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="gastos"
        options={{
          title: 'Gastos',
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: 'cart.fill', android: 'shopping_cart', web: 'shopping_cart' }} color={color} />
          ),
          headerRight: () => <AddButton href="/gasto" label="Registrar gasto" />,
        }}
      />
      <Tabs.Screen
        name="fijos"
        options={{
          title: 'Fijos',
          tabBarIcon: ({ color }) => (
            <TabIcon
              name={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }}
              color={color}
            />
          ),
          headerRight: () => <AddButton href="/fijo" label="Agregar movimiento fijo" />,
        }}
      />
      <Tabs.Screen
        name="ahorros"
        options={{
          title: 'Ahorro',
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: 'banknote', android: 'savings', web: 'savings' }} color={color} />
          ),
          headerRight: () => <AddButton href="/ahorro" label="Agregar ahorro" />,
        }}
      />
    </Tabs>
  );
}
