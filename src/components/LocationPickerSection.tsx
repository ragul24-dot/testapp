import React, { useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  DEFAULT_PRIVACY_RADIUS_METERS,
  findNearestLandmark,
  hasExactAddressPattern,
  MAP_LANDMARKS,
  MapLandmark,
  mapPointToCoordinates,
  requestAndGetCurrentLocation,
  sanitizePublicLocationHint,
} from '../features/reports/locationService';
import { ApproxCoordinates, LocationSource } from '../features/reports/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { FormField } from './FormField';

interface LocationPickerSectionProps {
  neighbourhood: string;
  locationHint: string;
  locationLabel?: string;
  locationSource?: LocationSource;
  approxCoordinates?: ApproxCoordinates;
  hideExactAddress: boolean;
  neighbourhoodError?: string;
  locationHintError?: string;
  onChangeNeighbourhood: (value: string) => void;
  onChangeLocationHint: (value: string) => void;
  onLocationResolved: (payload: {
    neighbourhood: string;
    locationHint: string;
    locationSource: LocationSource;
    approxCoordinates?: ApproxCoordinates;
  }) => void;
}

export function LocationPickerSection({
  neighbourhood,
  locationHint,
  locationLabel = 'Approximate Location',
  locationSource = 'manual',
  approxCoordinates,
  hideExactAddress,
  neighbourhoodError,
  locationHintError,
  onChangeNeighbourhood,
  onChangeLocationHint,
  onLocationResolved,
}: LocationPickerSectionProps) {
  const [isLocating, setIsLocating] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [mapSize, setMapSize] = useState({ width: 300, height: 240 });
  const [pinPercent, setPinPercent] = useState({ x: 38, y: 42 });
  const [selectedLandmark, setSelectedLandmark] = useState<MapLandmark>(
    MAP_LANDMARKS[0]
  );

  const exactAddressDetected = hasExactAddressPattern(locationHint);
  const sanitizedPreview = sanitizePublicLocationHint(
    locationHint,
    hideExactAddress
  );

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    setLocationError(null);
    setLocationFeedback(null);

    const outcome = await requestAndGetCurrentLocation(
      neighbourhood.trim() || 'Oakwood Park'
    );

    setIsLocating(false);

    if (!outcome.success || !outcome.neighbourhood || !outcome.locationHint) {
      setLocationError(
        outcome.error ?? 'Could not fetch current location.'
      );
      return;
    }

    onLocationResolved({
      neighbourhood: outcome.neighbourhood,
      locationHint: outcome.locationHint,
      locationSource: 'gps',
      approxCoordinates: outcome.approxCoordinates,
    });

    setLocationFeedback(
      `Approximate GPS area set (~${DEFAULT_PRIVACY_RADIUS_METERS}m privacy radius).`
    );
  };

  const handleMapLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setMapSize({ width, height });
    }
  };

  const handleMapTap = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const xPercent = Math.max(8, Math.min(92, (locationX / mapSize.width) * 100));
    const yPercent = Math.max(8, Math.min(92, (locationY / mapSize.height) * 100));

    setPinPercent({ x: xPercent, y: yPercent });
    setSelectedLandmark(findNearestLandmark(xPercent, yPercent));
  };

  const handleSelectLandmark = (landmark: MapLandmark) => {
    setPinPercent({ x: landmark.xPercent, y: landmark.yPercent });
    setSelectedLandmark(landmark);
  };

  const handleConfirmMapSelection = () => {
    const coords = mapPointToCoordinates(pinPercent.x, pinPercent.y);
    onLocationResolved({
      neighbourhood: selectedLandmark.neighbourhood,
      locationHint: `Near ${selectedLandmark.name}`,
      locationSource: 'map',
      approxCoordinates: coords,
    });
    setLocationError(null);
    setLocationFeedback(
      `Map zone selected (~${coords.radiusMeters}m privacy radius).`
    );
    setIsMapOpen(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.actionButtonsRow}>
        <View style={styles.actionCol}>
          <Button
            label={isLocating ? 'Locating...' : 'Current Location'}
            leftIcon="locate-outline"
            variant="outline"
            size="sm"
            loading={isLocating}
            onPress={() => {
              void handleUseCurrentLocation();
            }}
          />
        </View>
        <View style={styles.actionCol}>
          <Button
            label="Pick on Map"
            leftIcon="map-outline"
            variant="secondary"
            size="sm"
            onPress={() => setIsMapOpen(true)}
          />
        </View>
      </View>

      {locationError ? (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <AppIcon name="alert-circle" size="sm" color={colors.errorText} />
          <Text style={[typography.caption, styles.errorText]}>
            {locationError}
          </Text>
        </View>
      ) : null}

      {locationFeedback ? (
        <View style={styles.successBox}>
          <AppIcon
            name="shield-checkmark-outline"
            size="sm"
            color={colors.foundText}
          />
          <Text style={[typography.caption, styles.successText]}>
            {locationFeedback}
          </Text>
        </View>
      ) : null}

      <FormField
        label="Neighbourhood (Manual or Auto-Filled)"
        required
        leftIcon="map-outline"
        value={neighbourhood}
        maxLength={60}
        onChangeText={onChangeNeighbourhood}
        placeholder="e.g. Oakwood Park"
        errorText={neighbourhoodError}
      />

      <FormField
        label={locationLabel}
        required
        leftIcon="location-outline"
        value={locationHint}
        maxLength={100}
        onChangeText={onChangeLocationHint}
        placeholder="e.g. Near Elm St bakery or north park bench"
        helperText="Enter a nearby park, shop, or intersection. Exact street numbers are stripped publicly by default."
        errorText={locationHintError}
      />

      {hideExactAddress && exactAddressDetected ? (
        <View style={styles.privacyNoticeBox}>
          <AppIcon
            name="lock-closed-outline"
            size="sm"
            color={colors.warningText}
          />
          <Text style={[typography.caption, styles.privacyNoticeText]}>
            Exact address detected: public reports will show{' '}
            <Text style={styles.boldText}>
              &ldquo;{sanitizedPreview}&rdquo;
            </Text>{' '}
            to protect your privacy.
          </Text>
        </View>
      ) : null}

      <View style={styles.publicPreviewCard}>
        <View style={styles.publicPreviewHeader}>
          <AppIcon
            name="shield-checkmark-outline"
            size="xs"
            color={colors.primaryDark}
          />
          <Text style={[typography.caption, styles.publicPreviewTitle]}>
            Public Location Preview ({locationSource.toUpperCase()})
          </Text>
        </View>
        <Text style={[typography.body, styles.publicPreviewValue]}>
          {neighbourhood.trim() || 'Neighbourhood'} ·{' '}
          {sanitizedPreview || 'Landmark / street area'}
        </Text>
        {approxCoordinates ? (
          <Text style={[typography.caption, styles.coordsText]}>
            Approximate area: {approxCoordinates.latitude},{' '}
            {approxCoordinates.longitude} (~{approxCoordinates.radiusMeters}m
            privacy radius)
          </Text>
        ) : (
          <Text style={[typography.caption, styles.coordsText]}>
            {hideExactAddress
              ? 'Exact house numbers are hidden by default'
              : 'Privacy fuzzing disabled by user'}
          </Text>
        )}
      </View>

      <Modal
        visible={isMapOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsMapOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[typography.sectionTitle, styles.modalTitle]}>
                  Select Approximate Area
                </Text>
                <Text style={[typography.caption, styles.modalSubtitle]}>
                  Tap anywhere on the map or choose a landmark
                </Text>
              </View>
              <Pressable
                onPress={() => setIsMapOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close map picker"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>

            <Pressable
              onLayout={handleMapLayout}
              onPress={handleMapTap}
              style={styles.mapCanvas}
              accessibilityRole="button"
              accessibilityLabel="Interactive neighbourhood map"
              accessibilityHint="Tap anywhere to place an approximate privacy circle"
            >
              {/* Neighbourhood street grid & park zones */}
              <View style={[styles.parkBlock, styles.oakwoodPark]} />
              <View style={[styles.parkBlock, styles.maplePark]} />
              <View style={[styles.streetHorizontal, { top: '34%' }]} />
              <View style={[styles.streetHorizontal, { top: '66%' }]} />
              <View style={[styles.streetVertical, { left: '32%' }]} />
              <View style={[styles.streetVertical, { left: '68%' }]} />

              {MAP_LANDMARKS.map((landmark) => {
                const isSelected = selectedLandmark.id === landmark.id;
                return (
                  <Pressable
                    key={landmark.id}
                    onPress={() => handleSelectLandmark(landmark)}
                    style={[
                      styles.landmarkTag,
                      {
                        left: `${landmark.xPercent}%`,
                        top: `${landmark.yPercent}%`,
                      },
                      isSelected && styles.landmarkTagActive,
                    ]}
                  >
                    <AppIcon
                      name="pin"
                      size="xs"
                      color={isSelected ? colors.textOnPrimary : colors.primary}
                    />
                    <Text
                      style={[
                        typography.caption,
                        styles.landmarkTagText,
                        isSelected && styles.landmarkTagTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {landmark.neighbourhood}
                    </Text>
                  </Pressable>
                );
              })}

              {/* Approximate ~250m Privacy Circle & Center Pin */}
              <View
                pointerEvents="none"
                style={[
                  styles.privacyRadiusCircle,
                  {
                    left: `${pinPercent.x}%`,
                    top: `${pinPercent.y}%`,
                  },
                ]}
              >
                <View style={styles.centerPin}>
                  <AppIcon
                    name="location"
                    size="sm"
                    color={colors.textOnPrimary}
                  />
                </View>
              </View>
            </Pressable>

            <View style={styles.selectedZoneBox}>
              <AppIcon
                name="shield-checkmark-outline"
                size="sm"
                color={colors.primaryDark}
              />
              <View style={styles.selectedZoneTextCol}>
                <Text style={[typography.label, styles.selectedZoneName]}>
                  {selectedLandmark.neighbourhood} · Near {selectedLandmark.name}
                </Text>
                <Text style={[typography.caption, styles.selectedZoneCoords]}>
                  Fuzzed area (~{DEFAULT_PRIVACY_RADIUS_METERS}m radius) · Exact
                  spot not exposed
                </Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <View style={styles.actionCol}>
                <Button
                  label="Cancel"
                  variant="outline"
                  onPress={() => setIsMapOpen(false)}
                />
              </View>
              <View style={styles.confirmCol}>
                <Button
                  label="Use This Area"
                  leftIcon="checkmark-circle-outline"
                  onPress={handleConfirmMapSelection}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionCol: {
    flex: 1,
  },
  confirmCol: {
    flex: 1.5,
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
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.foundBg,
    borderWidth: 1,
    borderColor: colors.foundBorder,
  },
  successText: {
    color: colors.foundText,
    flex: 1,
    fontWeight: '600',
  },
  privacyNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  privacyNoticeText: {
    color: colors.warningText,
    flex: 1,
  },
  boldText: {
    fontWeight: '700',
  },
  publicPreviewCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    gap: spacing.xs,
  },
  publicPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  publicPreviewTitle: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  publicPreviewValue: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  coordsText: {
    color: colors.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    minHeight: touchTarget.min,
  },
  modalTitle: {
    color: colors.textPrimary,
  },
  modalSubtitle: {
    color: colors.textMuted,
  },
  mapCanvas: {
    height: 250,
    borderRadius: radius.lg,
    backgroundColor: '#E8F0EE',
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  parkBlock: {
    position: 'absolute',
    borderRadius: radius.md,
    backgroundColor: '#CBEAD9',
  },
  oakwoodPark: {
    top: 14,
    left: 14,
    width: '34%',
    height: '32%',
  },
  maplePark: {
    bottom: 16,
    right: 16,
    width: '30%',
    height: '28%',
  },
  streetHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
  },
  streetVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 10,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#CBD5E1',
  },
  landmarkTag: {
    position: 'absolute',
    transform: [{ translateX: -36 }, { translateY: -12 }],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  landmarkTagActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  landmarkTagText: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '600',
  },
  landmarkTagTextActive: {
    color: colors.textOnPrimary,
  },
  privacyRadiusCircle: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    transform: [{ translateX: -44 }, { translateY: -44 }],
    backgroundColor: 'rgba(15, 118, 110, 0.16)',
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedZoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  selectedZoneTextCol: {
    flex: 1,
  },
  selectedZoneName: {
    color: colors.textPrimary,
  },
  selectedZoneCoords: {
    color: colors.textMuted,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
