import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { AppIcon } from './AppIcon';

interface RecentSearchesBarProps {
  searches: string[];
  onSelect: (query: string) => void;
  onRemove: (query: string) => void;
  onClearAll: () => void;
}

export function RecentSearchesBar({
  searches,
  onSelect,
  onRemove,
  onClearAll,
}: RecentSearchesBarProps) {
  if (searches.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[typography.caption, styles.heading]}>Recent Searches</Text>
        <Pressable
          onPress={onClearAll}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Clear recent searches"
        >
          <Text style={[typography.caption, styles.clearLink]}>Clear</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {searches.map((term) => (
          <View key={term} style={styles.chip}>
            <Pressable
              onPress={() => onSelect(term)}
              style={styles.chipSelectArea}
              accessibilityRole="button"
              accessibilityLabel={`Search for ${term}`}
            >
              <AppIcon
                name="time-outline"
                size="xs"
                color={colors.textMuted}
              />
              <Text style={[typography.caption, styles.chipText]}>{term}</Text>
            </Pressable>
            <Pressable
              onPress={() => onRemove(term)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${term} from recent searches`}
            >
              <AppIcon name="close" size="xs" color={colors.textMuted} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: {
    color: colors.textMuted,
    fontWeight: '600',
  },
  clearLink: {
    color: colors.primary,
    fontWeight: '600',
  },
  chipsRow: {
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  chipSelectArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  chipText: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
