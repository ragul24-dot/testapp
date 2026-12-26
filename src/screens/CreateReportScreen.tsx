import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { REPORT_CATEGORIES } from '../constants/categories';
import { useReports } from '../features/reports/ReportsContext';
import { ReportCategory, ReportType } from '../features/reports/types';
import { MainTabParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type CreateReportScreenProps = BottomTabScreenProps<
  MainTabParamList,
  'CreateReport'
>;

export function CreateReportScreen({ navigation }: CreateReportScreenProps) {
  const { addReport } = useReports();

  const [type, setType] = useState<ReportType>('lost');
  const [category, setCategory] = useState<ReportCategory>('keys');
  const [title, setTitle] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [locationHint, setLocationHint] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [contactHint, setContactHint] = useState('');

  const handleSubmit = () => {
    if (!title.trim() || !neighbourhood.trim() || !description.trim()) {
      Alert.alert(
        'Missing details',
        'Please enter a title, neighbourhood, and short description.'
      );
      return;
    }

    addReport({
      type,
      category,
      title: title.trim(),
      neighbourhood: neighbourhood.trim(),
      locationHint: locationHint.trim() || 'Exact spot shared on contact',
      description: description.trim(),
      reporterName: reporterName.trim() || 'Neighbour',
      contactHint: contactHint.trim() || 'Message via Findora',
    });

    setTitle('');
    setNeighbourhood('');
    setLocationHint('');
    setDescription('');
    setReporterName('');
    setContactHint('');

    navigation.navigate('Feed');
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[typography.screenTitle, styles.title]}>
            New Neighbourhood Report
          </Text>
          <Text style={[typography.body, styles.subtitle]}>
            Share a lost or found item so neighbours nearby can help.
          </Text>

          <Text style={[typography.caption, styles.label]}>Report Type</Text>
          <View style={styles.typeRow}>
            {(['lost', 'found'] as ReportType[]).map((option) => {
              const active = type === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setType(option)}
                  style={[
                    styles.typeButton,
                    active &&
                      (option === 'lost'
                        ? styles.lostActive
                        : styles.foundActive),
                  ]}
                >
                  <Text
                    style={[
                      typography.button,
                      styles.typeButtonText,
                      active && styles.typeButtonTextActive,
                    ]}
                  >
                    {option === 'lost' ? 'I Lost Something' : 'I Found Something'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[typography.caption, styles.label]}>Category</Text>
          <View style={styles.categoryGrid}>
            {REPORT_CATEGORIES.map((item) => {
              const active = category === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setCategory(item.id)}
                  style={[
                    styles.categoryChip,
                    active && styles.categoryChipActive,
                  ]}
                >
                  <Ionicons
                    name={item.iconName}
                    size={16}
                    color={active ? colors.white : colors.textSecondary}
                  />
                  <Text
                    style={[
                      typography.caption,
                      styles.categoryText,
                      active && styles.categoryTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[typography.caption, styles.label]}>Item Title *</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Silver house keys with blue tag"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={[typography.caption, styles.label]}>Neighbourhood *</Text>
          <TextInput
            value={neighbourhood}
            onChangeText={setNeighbourhood}
            placeholder="e.g. Oakwood Park"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={[typography.caption, styles.label]}>Location Hint</Text>
          <TextInput
            value={locationHint}
            onChangeText={setLocationHint}
            placeholder="e.g. Near Elm St bus shelter"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={[typography.caption, styles.label]}>Description *</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Distinctive marks, time seen, or helpful details..."
            placeholderTextColor={colors.textMuted}
            style={[styles.input, styles.textArea]}
            multiline
            textAlignVertical="top"
          />

          <Text style={[typography.caption, styles.label]}>Your Name</Text>
          <TextInput
            value={reporterName}
            onChangeText={setReporterName}
            placeholder="Optional (defaults to Neighbour)"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={[typography.caption, styles.label]}>Contact Note</Text>
          <TextInput
            value={contactHint}
            onChangeText={setContactHint}
            placeholder="e.g. Left at corner cafe / DM in app"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Pressable onPress={handleSubmit} style={styles.submitButton}>
            <Text style={[typography.button, styles.submitButtonText]}>
              Publish Report
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  title: {
    color: colors.textPrimary,
  },
  subtitle: {
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  label: {
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  lostActive: {
    backgroundColor: colors.lostText,
    borderColor: colors.lostText,
  },
  foundActive: {
    backgroundColor: colors.foundText,
    borderColor: colors.foundText,
  },
  typeButtonText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  typeButtonTextActive: {
    color: colors.white,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: {
    color: colors.textSecondary,
  },
  categoryTextActive: {
    color: colors.white,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: 14,
  },
  textArea: {
    minHeight: 96,
  },
  submitButton: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  submitButtonText: {
    color: colors.white,
  },
});
