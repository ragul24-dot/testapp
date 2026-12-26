import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { AppIcon } from './AppIcon';

interface PhotoGalleryProps {
  uris: string[];
  thumbnailSize?: number;
}

export function PhotoGallery({ uris, thumbnailSize = 112 }: PhotoGalleryProps) {
  const [selectedUri, setSelectedUri] = useState<string | null>(null);

  if (uris.length === 0) {
    return null;
  }

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {uris.map((uri) => (
          <Pressable
            key={uri}
            onPress={() => setSelectedUri(uri)}
            accessibilityRole="button"
            accessibilityLabel="View full size photo"
          >
            <Image
              source={{ uri }}
              style={[
                styles.thumb,
                { width: thumbnailSize, height: thumbnailSize },
              ]}
            />
          </Pressable>
        ))}
      </ScrollView>

      <Modal
        visible={Boolean(selectedUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedUri(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={[typography.cardTitle, styles.modalTitle]}>
                Item Photo
              </Text>
              <Pressable
                onPress={() => setSelectedUri(null)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close photo preview"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>
            {selectedUri ? (
              <Image
                source={{ uri: selectedUri }}
                style={styles.fullImage}
                resizeMode="contain"
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
  },
  thumb: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceMuted,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: colors.textPrimary,
  },
  fullImage: {
    width: '100%',
    height: 320,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
});
