import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { REPORT_CATEGORIES } from '../constants/categories';
import { ReportCategory } from '../features/reports/types';
import {
  colors,
  MAX_FONT_SCALE,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme';
import { AppIcon } from './AppIcon';

export type CategoryFilter = 'all' | ReportCategory;

interface CategoryFilterChipsProps {
  selected: CategoryFilter;
  onSelect: (category: CategoryFilter) => void;
}

export function CategoryFilterChips({
  selected,
  onSelect,
}: CategoryFilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <Pressable
        onPress={() => onSelect('all')}
        accessibilityRole="tab"
        accessibilityLabel="All Categories"
        accessibilityState={{ selected: selected === 'all' }}
        style={({ pressed }) => [
          styles.chip,
          selected === 'all' ? styles.chipActive : styles.chipInactive,
          pressed && selected !== 'all' && styles.chipPressed,
        ]}
      >
        <AppIcon
          name="apps-outline"
          size="xs"
          color={selected === 'all' ? colors.textOnPrimary : colors.textSecondary}
        />
        <Text
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[
            typography.caption,
            styles.chipText,
            selected === 'all' ? styles.chipTextActive : styles.chipTextInactive,
          ]}
        >
          All Categories
        </Text>
      </Pressable>

      {REPORT_CATEGORIES.map((category) => {
        const active = selected === category.id;
        return (
          <Pressable
            key={category.id}
            onPress={() => onSelect(category.id)}
            accessibilityRole="tab"
            accessibilityLabel={`Category ${category.label}`}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.chip,
              active ? styles.chipActive : styles.chipInactive,
              pressed && !active && styles.chipPressed,
            ]}
          >
            <AppIcon
              name={category.iconName}
              size="xs"
              color={active ? colors.textOnPrimary : colors.primary}
            />
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[
                typography.caption,
                styles.chipText,
                active ? styles.chipTextActive : styles.chipTextInactive,
              ]}
            >
              {category.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  chip: {
    minHeight: touchTarget.min - 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  chipInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
  },
  chipPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  chipText: {
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.textOnPrimary,
  },
  chipTextInactive: {
    color: colors.textSecondary,
  },
});
