import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../features/auth/AuthContext';
import { colors, radius, spacing, typography } from '../theme';
import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { Card } from './Card';

interface AdminRoleGuardProps {
  children: React.ReactNode;
  onGoBack: () => void;
}

export function AdminRoleGuard({ children, onGoBack }: AdminRoleGuardProps) {
  const { user } = useAuth();

  if (!user || user.role !== 'admin') {
    return (
      <View style={styles.container}>
        <Card variant="elevated" style={styles.card}>
          <View style={styles.iconCircle}>
            <AppIcon
              name="lock-closed-outline"
              size="xl"
              color={colors.errorText}
            />
          </View>
          <Text style={[typography.screenTitle, styles.title]}>
            Admin Access Required
          </Text>
          <Text style={[typography.body, styles.subtitle]}>
            This moderation console is protected by role-based access control and
            is restricted to authorized Findora administrators (`@findora.admin`).
          </Text>
          <Button
            label="Return Safely"
            leftIcon="arrow-back-outline"
            variant="outline"
            onPress={onGoBack}
          />
        </Card>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  card: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
