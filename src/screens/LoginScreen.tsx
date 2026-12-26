import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  FormField,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { validateEmail } from '../features/auth/validation';
import { AuthStackParamList } from '../navigation/types';
import {
  colors,
  MAX_FONT_SCALE,
  radius,
  spacing,
  typography,
} from '../theme';

type LoginScreenProps = NativeStackScreenProps<AuthStackParamList, 'Login'>;

interface LoginErrors {
  email?: string;
  password?: string;
}

export function LoginScreen({ navigation }: LoginScreenProps) {
  const { login, isAuthenticating, authError, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleLogin = async () => {
    clearError();
    const nextErrors: LoginErrors = {
      email: validateEmail(email),
      password: password ? undefined : 'Password is required.',
    };
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      return;
    }

    await login({ email, password });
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
          <View style={styles.brandHeader}>
            <View style={styles.logoCircle}>
              <AppIcon name="compass" size="xl" color={colors.textOnPrimary} />
            </View>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[typography.display, styles.title]}
            >
              Findora
            </Text>
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[typography.body, styles.subtitle]}
            >
              Sign in to reconnect lost items with neighbours nearby.
            </Text>
          </View>

          {authError ? (
            <View
              style={styles.errorAlert}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <AppIcon
                name="alert-circle"
                size="sm"
                color={colors.errorText}
              />
              <Text style={[typography.caption, styles.errorAlertText]}>
                {authError}
              </Text>
            </View>
          ) : null}

          <Card variant="elevated" style={styles.formCard}>
            <FormField
              label="Email Address"
              required
              leftIcon="mail-outline"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (authError) clearError();
                if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="neighbour@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              errorText={errors.email}
            />

            <FormField
              ref={passwordInputRef}
              label="Password"
              required
              leftIcon="lock-closed-outline"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (authError) clearError();
                if (errors.password)
                  setErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              textContentType="password"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              errorText={errors.password}
              rightAccessory={
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  <AppIcon
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size="sm"
                    color={colors.textMuted}
                  />
                </Pressable>
              }
            />

            <Button
              label="Log In"
              leftIcon="log-in-outline"
              onPress={handleLogin}
              loading={isAuthenticating}
              size="lg"
            />
          </Card>

          <SafetyBanner
            title="Protected Neighbourhood Sessions"
            description="Your session token is stored in encrypted device storage and never shared publicly."
            tone="trust"
          />

          <View style={styles.footerRow}>
            <Text style={[typography.body, styles.footerText]}>
              New to Findora?
            </Text>
            <Pressable
              onPress={() => {
                clearError();
                navigation.navigate('SignUp');
              }}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={[typography.bodyStrong, styles.footerLink]}>
                Create an account
              </Text>
            </Pressable>
          </View>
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
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  brandHeader: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    color: colors.primaryDark,
  },
  subtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  errorAlertText: {
    color: colors.errorText,
    flex: 1,
  },
  formCard: {
    gap: spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  footerText: {
    color: colors.textSecondary,
  },
  footerLink: {
    color: colors.primary,
  },
});
