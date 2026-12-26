import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  captureImageWithCamera,
  formatBytes,
  isCameraCaptureAvailable,
  MAX_REPORT_IMAGES,
  pickImageFromGallery,
  PickImageResult,
  ReportImageAttachment,
  uploadReportImage,
  validateImageAsset,
} from '../features/reports/imageUploadService';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { AppIcon } from './AppIcon';
import { Button } from './Button';

interface ImageUploadSectionProps {
  attachments: ReportImageAttachment[];
  onChange: React.Dispatch<React.SetStateAction<ReportImageAttachment[]>>;
  helperText?: string;
  errorText?: string;
}

export function ImageUploadSection({
  attachments,
  onChange,
  helperText,
  errorText,
}: ImageUploadSectionProps) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewItem, setPreviewItem] =
    useState<ReportImageAttachment | null>(null);

  const cameraAvailable = isCameraCaptureAvailable();
  const canAddMore = attachments.length < MAX_REPORT_IMAGES;
  const combinedError = errorText || uploadError;

  const runUploadForAttachment = async (attachment: ReportImageAttachment) => {
    try {
      const { uploadedUrl } = await uploadReportImage(attachment.localUri);
      onChange((prev) =>
        prev.map((item) =>
          item.id === attachment.id
            ? {
                ...item,
                status: 'uploaded',
                uploadedUrl,
                usingLocalFallback: false,
                errorMessage: undefined,
              }
            : item
        )
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Upload failed. You can retry or keep the local preview.';
      onChange((prev) =>
        prev.map((item) =>
          item.id === attachment.id
            ? {
                ...item,
                status: 'failed',
                usingLocalFallback: true,
                errorMessage: message,
              }
            : item
        )
      );
      setUploadError(
        `${message} Local preview fallback is enabled so your photo is preserved.`
      );
    }
  };

  const processPickedResult = async (
    result: PickImageResult,
    replaceId?: string
  ) => {
    if (result.cancelled) {
      return;
    }

    if (result.error || !result.asset) {
      setUploadError(result.error ?? 'Could not read the selected image.');
      return;
    }

    const validation = await validateImageAsset(result.asset);
    if (!validation.valid) {
      setUploadError(validation.error ?? 'Image failed file-size validation.');
      return;
    }

    setUploadError(null);

    const newAttachment: ReportImageAttachment = {
      id: replaceId ?? `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      localUri: result.asset.uri,
      fileName: result.asset.fileName ?? undefined,
      fileSizeBytes: validation.fileSizeBytes,
      status: 'uploading',
      usingLocalFallback: false,
    };

    onChange((prev) => {
      if (replaceId) {
        return prev.map((item) => (item.id === replaceId ? newAttachment : item));
      }
      return [...prev, newAttachment].slice(0, MAX_REPORT_IMAGES);
    });

    if (previewItem?.id === replaceId) {
      setPreviewItem(newAttachment);
    }

    await runUploadForAttachment(newAttachment);
  };

  const handleSelectGallery = async (replaceId?: string) => {
    if (!replaceId && !canAddMore) {
      setUploadError(`Maximum ${MAX_REPORT_IMAGES} photos allowed per report.`);
      return;
    }
    const result = await pickImageFromGallery();
    await processPickedResult(result, replaceId);
  };

  const handleCaptureCamera = async (replaceId?: string) => {
    if (!replaceId && !canAddMore) {
      setUploadError(`Maximum ${MAX_REPORT_IMAGES} photos allowed per report.`);
      return;
    }
    const result = await captureImageWithCamera();
    await processPickedResult(result, replaceId);
  };

  const handleReplace = (attachment: ReportImageAttachment) => {
    if (!cameraAvailable) {
      void handleSelectGallery(attachment.id);
      return;
    }

    Alert.alert('Replace Photo', 'Choose a source for the replacement image:', [
      {
        text: 'Photo Library',
        onPress: () => {
          void handleSelectGallery(attachment.id);
        },
      },
      {
        text: 'Camera',
        onPress: () => {
          void handleCaptureCamera(attachment.id);
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDelete = (id: string) => {
    onChange((prev) => prev.filter((item) => item.id !== id));
    if (previewItem?.id === id) {
      setPreviewItem(null);
    }
    setUploadError(null);
  };

  const handleRetryUpload = (attachment: ReportImageAttachment) => {
    setUploadError(null);
    onChange((prev) =>
      prev.map((item) =>
        item.id === attachment.id
          ? { ...item, status: 'uploading', errorMessage: undefined }
          : item
      )
    );
    void runUploadForAttachment(attachment);
  };

  return (
    <View style={styles.container}>
      {helperText ? (
        <Text style={[typography.caption, styles.helperText]}>{helperText}</Text>
      ) : null}

      <View style={styles.actionsRow}>
        <View style={styles.actionCol}>
          <Button
            label="Choose Photo"
            leftIcon="images-outline"
            variant="outline"
            size="sm"
            disabled={!canAddMore}
            onPress={() => {
              void handleSelectGallery();
            }}
          />
        </View>

        {cameraAvailable ? (
          <View style={styles.actionCol}>
            <Button
              label="Take Photo"
              leftIcon="camera-outline"
              variant="secondary"
              size="sm"
              disabled={!canAddMore}
              onPress={() => {
                void handleCaptureCamera();
              }}
            />
          </View>
        ) : null}
      </View>

      {!cameraAvailable ? (
        <Text style={[typography.caption, styles.webCameraNote]}>
          Gallery upload is active (camera capture is available on iOS & Android devices). Max 5 MB per photo.
        </Text>
      ) : (
        <Text style={[typography.caption, styles.webCameraNote]}>
          Up to {MAX_REPORT_IMAGES} photos · Max 5 MB per image.
        </Text>
      )}

      {combinedError ? (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <AppIcon name="alert-circle" size="sm" color={colors.errorText} />
          <Text style={[typography.caption, styles.errorText]}>
            {combinedError}
          </Text>
          <Pressable
            onPress={() => setUploadError(null)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Dismiss image message"
          >
            <AppIcon name="close" size="xs" color={colors.errorText} />
          </Pressable>
        </View>
      ) : null}

      {attachments.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.galleryRow}
        >
          {attachments.map((item) => {
            const isUploading = item.status === 'uploading';
            const isFailed = item.status === 'failed';
            const activePreviewUri = item.uploadedUrl ?? item.localUri;

            return (
              <View key={item.id} style={styles.tileCard}>
                <Pressable
                  onPress={() => setPreviewItem(item)}
                  accessibilityRole="button"
                  accessibilityLabel="Preview uploaded image"
                  style={styles.imagePressable}
                >
                  <Image
                    source={{ uri: activePreviewUri }}
                    style={styles.thumbImage}
                  />

                  {isUploading ? (
                    <View style={styles.uploadingOverlay}>
                      <ActivityIndicator size="small" color={colors.white} />
                      <Text style={[typography.caption, styles.uploadingText]}>
                        Uploading
                      </Text>
                    </View>
                  ) : null}

                  {!isUploading ? (
                    <View
                      style={[
                        styles.statusPill,
                        isFailed ? styles.failedPill : styles.uploadedPill,
                      ]}
                    >
                      <AppIcon
                        name={isFailed ? 'warning-outline' : 'checkmark-circle'}
                        size="xs"
                        color={isFailed ? colors.warningText : colors.foundText}
                      />
                      <Text
                        style={[
                          typography.caption,
                          {
                            color: isFailed
                              ? colors.warningText
                              : colors.foundText,
                            fontWeight: '700',
                            fontSize: 10,
                          },
                        ]}
                      >
                        {isFailed ? 'Fallback' : 'Ready'}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>

                <Text style={[typography.caption, styles.sizeText]} numberOfLines={1}>
                  {formatBytes(item.fileSizeBytes)}
                </Text>

                <View style={styles.tileControls}>
                  {isFailed ? (
                    <Pressable
                      onPress={() => handleRetryUpload(item)}
                      style={styles.tileBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Retry upload"
                    >
                      <AppIcon
                        name="refresh-outline"
                        size="xs"
                        color={colors.primary}
                      />
                      <Text style={[typography.caption, styles.tileBtnText]}>
                        Retry
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => handleReplace(item)}
                      disabled={isUploading}
                      style={styles.tileBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Replace image"
                    >
                      <AppIcon
                        name="swap-horizontal-outline"
                        size="xs"
                        color={colors.primary}
                      />
                      <Text style={[typography.caption, styles.tileBtnText]}>
                        Replace
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => handleDelete(item.id)}
                    style={[styles.tileBtn, styles.deleteBtn]}
                    accessibilityRole="button"
                    accessibilityLabel="Delete image"
                  >
                    <AppIcon
                      name="trash-outline"
                      size="xs"
                      color={colors.errorText}
                    />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
      ) : null}

      <Modal
        visible={Boolean(previewItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={[typography.cardTitle, styles.modalTitle]}>
                Photo Preview
              </Text>
              <Pressable
                onPress={() => setPreviewItem(null)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close preview"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>

            {previewItem ? (
              <>
                <Image
                  source={{
                    uri: previewItem.uploadedUrl ?? previewItem.localUri,
                  }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
                <Text style={[typography.caption, styles.modalMeta]}>
                  {previewItem.fileName ? `${previewItem.fileName} · ` : ''}
                  {formatBytes(previewItem.fileSizeBytes)}
                  {previewItem.usingLocalFallback
                    ? ' · Using local fallback preview'
                    : ''}
                </Text>

                <View style={styles.modalActions}>
                  <View style={styles.actionCol}>
                    <Button
                      label="Replace"
                      leftIcon="swap-horizontal-outline"
                      variant="outline"
                      size="sm"
                      onPress={() => handleReplace(previewItem)}
                    />
                  </View>
                  <View style={styles.actionCol}>
                    <Button
                      label="Delete"
                      leftIcon="trash-outline"
                      variant="danger"
                      size="sm"
                      onPress={() => handleDelete(previewItem.id)}
                    />
                  </View>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  helperText: {
    color: colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionCol: {
    flex: 1,
  },
  webCameraNote: {
    color: colors.textMuted,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  errorText: {
    color: colors.errorText,
    flex: 1,
  },
  galleryRow: {
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  tileCard: {
    width: 132,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.xs + 2,
    gap: spacing.xs,
  },
  imagePressable: {
    position: 'relative',
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: 96,
    borderRadius: radius.sm,
    backgroundColor: colors.borderSubtle,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  uploadingText: {
    color: colors.white,
    fontWeight: '600',
  },
  statusPill: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  uploadedPill: {
    backgroundColor: colors.foundBg,
    borderColor: colors.foundBorder,
  },
  failedPill: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warningBorder,
  },
  sizeText: {
    color: colors.textMuted,
    textAlign: 'center',
  },
  tileControls: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  tileBtn: {
    flex: 1,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.xs,
  },
  deleteBtn: {
    flex: 0,
    width: 34,
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
  },
  tileBtnText: {
    color: colors.primaryDark,
    fontWeight: '600',
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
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
    minHeight: touchTarget.min - 8,
  },
  modalTitle: {
    color: colors.textPrimary,
  },
  modalImage: {
    width: '100%',
    height: 280,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  modalMeta: {
    color: colors.textMuted,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
