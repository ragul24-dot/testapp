import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { Card } from './Card';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = 'Checking neighbourhood reports...',
}: LoadingStateProps) {
  return (
    <View
      style={styles.centered}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[typography.body, styles.message]}>{message}</Text>
    </View>
  );
}

export function SkeletonCard() {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Card variant="outlined" style={styles.skeletonCard}>
      <Animated.View style={[styles.skeletonGroup, { opacity }]}>
        <View style={styles.skeletonTopRow}>
          <View style={[styles.bone, styles.badgeBone]} />
          <View style={[styles.bone, styles.timeBone]} />
        </View>
        <View style={[styles.bone, styles.titleBone]} />
        <View style={[styles.bone, styles.lineBone]} />
        <View style={[styles.bone, styles.shortLineBone]} />
      </Animated.View>
    </Card>
  );
}

export function FeedSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.feedSkeleton}>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  message: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  feedSkeleton: {
    gap: spacing.md,
  },
  skeletonCard: {
    padding: spacing.lg,
  },
  skeletonGroup: {
    gap: spacing.sm,
  },
  skeletonTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bone: {
    backgroundColor: colors.skeletonBase,
    borderRadius: radius.sm,
  },
  badgeBone: {
    width: 76,
    height: 24,
    borderRadius: radius.full,
  },
  timeBone: {
    width: 48,
    height: 14,
  },
  titleBone: {
    width: '72%',
    height: 18,
    marginTop: spacing.xs,
  },
  lineBone: {
    width: '100%',
    height: 14,
  },
  shortLineBone: {
    width: '58%',
    height: 14,
  },
});
