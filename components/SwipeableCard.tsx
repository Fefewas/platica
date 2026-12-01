import { type ReactNode, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';

import { Card, usePalette } from '@/components/ui';

type Page = { key: string; label: string; content: ReactNode };

/** Tarjeta con páginas que se cambian deslizando a izquierda/derecha o tocando los puntos. Abre en la primera. */
export function SwipeableCard({ pages }: { pages: Page[] }) {
  const palette = usePalette();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width === 0) return;
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    if (index !== activeIndex) setActiveIndex(index);
  };

  const goTo = (index: number) => {
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setActiveIndex(index);
  };

  return (
    <Card style={styles.card}>
      <View onLayout={onLayout}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}>
          {pages.map((page, index) => (
            <View
              key={page.key}
              accessibilityElementsHidden={index !== activeIndex}
              importantForAccessibility={index === activeIndex ? 'auto' : 'no-hide-descendants'}
              style={[styles.page, { width: width || undefined }]}>
              {page.content}
            </View>
          ))}
        </ScrollView>
      </View>
      <View style={styles.dots} accessibilityRole="tablist">
        {pages.map((page, index) => {
          const selected = index === activeIndex;
          return (
            <Pressable
              key={page.key}
              accessibilityRole="tab"
              accessibilityLabel={page.label}
              accessibilityState={{ selected }}
              hitSlop={10}
              onPress={() => goTo(index)}
              style={[
                styles.dot,
                { backgroundColor: selected ? palette.tint : palette.border, width: selected ? 18 : 8 },
              ]}
            />
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, paddingBottom: 12, overflow: 'hidden' },
  page: { padding: 16, gap: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
});
