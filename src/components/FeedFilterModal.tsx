import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  DateRangeFilter,
  DistanceFilter,
  SORT_OPTION_LABELS,
  SortOption,
} from '../features/reports/feedFilters';
import {
  colors,
  MAX_FONT_SCALE,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme';
import { AppIcon } from './AppIcon';
import { Button } from './Button';

const SORT_OPTIONS: SortOption[] = [
  'newest',
  'nearest',
  'reward_first',
  'oldest',
];

const DATE_OPTIONS: { id: DateRangeFilter; label: string }[] = [
  { id: 'all', label: 'Anytime' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
];

const DISTANCE_OPTIONS: { id: DistanceFilter; label: string }[] = [
  { id: 'all', label: 'Any distance' },
  { id: '1', label: 'Within 1 km' },
  { id: '3', label: 'Within 3 km' },
  { id: '5', label: 'Within 5 km' },
];

interface FeedFilterModalProps {
  visible: boolean;
  sortBy: SortOption;
  dateRange: DateRangeFilter;
  distanceKm: DistanceFilter;
  neighbourhood: string;
  neighbourhoodOptions: string[];
  onClose: () => void;
  onApply: (next: {
    sortBy: SortOption;
    dateRange: DateRangeFilter;
    distanceKm: DistanceFilter;
    neighbourhood: string;
  }) => void;
}

export function FeedFilterModal({
  visible,
  sortBy,
  dateRange,
  distanceKm,
  neighbourhood,
  neighbourhoodOptions,
  onClose,
  onApply,
}: FeedFilterModalProps) {
  const [draftSort, setDraftSort] = useState<SortOption>(sortBy);
  const [draftDate, setDraftDate] = useState<DateRangeFilter>(dateRange);
  const [draftDistance, setDraftDistance] =
    useState<DistanceFilter>(distanceKm);
  const [draftNeighbourhood, setDraftNeighbourhood] = useState(neighbourhood);

  useEffect(() => {
    if (visible) {
      setDraftSort(sortBy);
      setDraftDate(dateRange);
      setDraftDistance(distanceKm);
      setDraftNeighbourhood(neighbourhood);
    }
  }, [visible, sortBy, dateRange, distanceKm, neighbourhood]);

  const handleReset = () => {
    setDraftSort('newest');
    setDraftDate('all');
    setDraftDistance('all');
    setDraftNeighbourhood('all');
  };

  const handleApply = () => {
    onApply({
      sortBy: draftSort,
      dateRange: draftDate,
      distanceKm: draftDistance,
      neighbourhood: draftNeighbourhood,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      accessibilityViewIsModal
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[typography.sectionTitle, styles.title]}
            >
              Sort & Filter Reports
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
            >
              <AppIcon name="close" size="md" color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <View style={styles.group}>
              <Text style={[typography.label, styles.groupTitle]}>Sort By</Text>
              <View style={styles.chipsWrap}>
                {SORT_OPTIONS.map((option) => {
                  const active = draftSort === option;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setDraftSort(option)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={SORT_OPTION_LABELS[option]}
                      style={[
                        styles.chip,
                        active ? styles.chipActive : styles.chipInactive,
                      ]}
                    >
                      <Text
                        style={[
                          typography.label,
                          active
                            ? styles.chipTextActive
                            : styles.chipTextInactive,
                        ]}
                      >
                        {SORT_OPTION_LABELS[option]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={[typography.label, styles.groupTitle]}>Date</Text>
              <View style={styles.chipsWrap}>
                {DATE_OPTIONS.map((option) => {
                  const active = draftDate === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => setDraftDate(option.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={option.label}
                      style={[
                        styles.chip,
                        active ? styles.chipActive : styles.chipInactive,
                      ]}
                    >
                      <Text
                        style={[
                          typography.label,
                          active
                            ? styles.chipTextActive
                            : styles.chipTextInactive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={[typography.label, styles.groupTitle]}>Distance</Text>
              <View style={styles.chipsWrap}>
                {DISTANCE_OPTIONS.map((option) => {
                  const active = draftDistance === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => setDraftDistance(option.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={option.label}
                      style={[
                        styles.chip,
                        active ? styles.chipActive : styles.chipInactive,
                      ]}
                    >
                      <Text
                        style={[
                          typography.label,
                          active
                            ? styles.chipTextActive
                            : styles.chipTextInactive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={[typography.label, styles.groupTitle]}>
                Neighbourhood
              </Text>
              <View style={styles.chipsWrap}>
                <Pressable
                  onPress={() => setDraftNeighbourhood('all')}
                  style={[
                    styles.chip,
                    draftNeighbourhood === 'all'
                      ? styles.chipActive
                      : styles.chipInactive,
                  ]}
                >
                  <Text
                    style={[
                      typography.label,
                      draftNeighbourhood === 'all'
                        ? styles.chipTextActive
                        : styles.chipTextInactive,
                    ]}
                  >
                    All Neighbourhoods
                  </Text>
                </Pressable>

                {neighbourhoodOptions.map((zone) => {
                  const active =
                    draftNeighbourhood.toLowerCase() === zone.toLowerCase();
                  return (
                    <Pressable
                      key={zone}
                      onPress={() => setDraftNeighbourhood(zone)}
                      style={[
                        styles.chip,
                        active ? styles.chipActive : styles.chipInactive,
                      ]}
                    >
                      <Text
                        style={[
                          typography.label,
                          active
                            ? styles.chipTextActive
                            : styles.chipTextInactive,
                        ]}
                      >
                        {zone}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.resetCol}>
              <Button
                label="Clear All"
                variant="outline"
                onPress={handleReset}
              />
            </View>
            <View style={styles.applyCol}>
              <Button label="Apply Filters" onPress={handleApply} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    maxHeight: '85%',
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: touchTarget.min,
  },
  title: {
    color: colors.textPrimary,
  },
  body: {
    gap: spacing.lg,
    paddingBottom: spacing.sm,
  },
  group: {
    gap: spacing.sm,
  },
  groupTitle: {
    color: colors.textSecondary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: touchTarget.min - 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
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
  chipTextActive: {
    color: colors.textOnPrimary,
  },
  chipTextInactive: {
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  resetCol: {
    flex: 1,
  },
  applyCol: {
    flex: 1.6,
  },
});
