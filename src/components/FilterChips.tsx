import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ReportStatus } from '../features/reports/types';
import {
  colors,
  MAX_FONT_SCALE,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme';

export type FeedFilter = 'all' | 'lost' | 'found' | ReportStatus;

interface FilterOption {
  id: FeedFilter;
  label: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { id: 'all', label: 'All Reports' },
  { id: 'lost', label: 'Lost' },
  { id: 'found', label: 'Found' },
  { id: 'potential_match', label: 'Potential Match' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'recovered', label: 'Recovered' },
  { id: 'closed', label: 'Closed' },
  { id: 'expired', label: 'Expired' },
];

interface FilterChipsProps {
  selected: FeedFilter;
  onSelect: (filter: FeedFilter) => void;
}

export function FilterChips({ selected, onSelect }: FilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {FILTER_OPTIONS.map((option) => {
        const active = option.id === selected;
        return (
          <Pressable
            key={option.id}
            onPress={() => onSelect(option.id)}
            accessibilityRole="tab"
            accessibilityLabel={`Filter by ${option.label}`}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.chip,
              active ? styles.chipActive : styles.chipInactive,
              pressed && !active && styles.chipPressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[
                typography.label,
                active ? styles.chipTextActive : styles.chipTextInactive,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    minHeight: touchTarget.min - 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  chipPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  chipTextActive: {
    color: colors.textOnPrimary,
  },
  chipTextInactive: {
    color: colors.textSecondary,
  },
});
