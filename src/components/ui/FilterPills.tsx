import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { FILTER_PILLS } from '@/constants/fileTypes';
import { HIG_RADII } from '@/constants/theme';
import { AppIcon } from '@/components/ui/AppIcon';
import { useDocsy } from '@/store/DocsyContext';
import { FilterCategory } from '@/types/file';

interface FilterPillsProps {
  selected: FilterCategory;
  onSelect: (category: FilterCategory) => void;
}

export function FilterPills({ selected, onSelect }: FilterPillsProps) {
  const { palette } = useDocsy();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {FILTER_PILLS.map((pill) => {
        const isActive = pill.key === selected;
        return (
          <Pressable
            key={pill.key}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onSelect(pill.key);
            }}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: isActive ? palette.accent : palette.card,
                borderColor: isActive ? palette.accent : palette.separator,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <AppIcon
              sfSymbol={pill.sfSymbol}
              size={14}
              color={isActive ? '#FFFFFF' : palette.textSecondary}
            />
            <Text
              style={[
                styles.label,
                { color: isActive ? '#FFFFFF' : palette.textPrimary },
              ]}
            >
              {pill.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: HIG_RADII.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.15,
  },
});
