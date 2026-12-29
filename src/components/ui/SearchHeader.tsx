import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { HIG_RADII } from '@/constants/theme';
import { AppIcon } from '@/components/ui/AppIcon';
import { useDocsy } from '@/store/DocsyContext';

interface SearchHeaderProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export function SearchHeader({
  value,
  onChangeText,
  placeholder = 'Search files, extensions, or types',
}: SearchHeaderProps) {
  const { palette } = useDocsy();

  return (
    <View style={[styles.container, { backgroundColor: palette.tintPill }]}>
      <AppIcon sfSymbol="magnifyingglass" size={16} color={palette.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textSecondary}
        clearButtonMode="never"
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={[styles.input, { color: palette.textPrimary }]}
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText('')} hitSlop={10}>
          <AppIcon sfSymbol="xmark.circle.fill" size={17} color={palette.textTertiary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: HIG_RADII.card,
    paddingHorizontal: 12,
    height: 38,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
});
