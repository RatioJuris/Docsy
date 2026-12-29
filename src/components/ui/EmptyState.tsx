import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '@/components/ui/AppIcon';
import { useDocsy } from '@/store/DocsyContext';

interface EmptyStateProps {
  sfSymbol: string;
  title: string;
  message: string;
}

export function EmptyState({ sfSymbol, title, message }: EmptyStateProps) {
  const { palette } = useDocsy();

  return (
    <View style={styles.container}>
      <View style={[styles.iconWrap, { backgroundColor: palette.tintPill }]}>
        <AppIcon sfSymbol={sfSymbol} size={30} color={palette.textSecondary} />
      </View>
      <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
      <Text style={[styles.message, { color: palette.textSecondary }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 68,
    paddingHorizontal: 32,
    gap: 10,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
