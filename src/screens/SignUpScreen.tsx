import React, { useMemo, useRef, useState } from 'react';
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
import { AppIcon, Button, Card, FormField, ScreenContainer } from '../components';
import { useAuth } from '../features/auth/AuthContext';
import {
  getPasswordRules,
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validateNeighbourhood,
  validatePassword,
} from '../features/auth/validation';
import { AuthStackParamList } from '../navigation/types';
import {
  colors,
  MAX_FONT_SCALE,
  radius,
  spacing,
  typography,
} from '../theme';

type SignUpScreenProps = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

interface SignUpErrors {
  fullName?: string;
  neighbourhood?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function SignUpScreen({ navigation }: SignUpScreenProps) {
  const { signUp, isAuthenticating, authError, clearError } = useAuth();

  const [fullName, setFullName] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<SignUpErrors>({});

  const neighbourhoodRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const passwordRules = useMemo(() => getPasswordRules(password), [password]);

  const handleSignUp = async () => {
    clearError();
    const nextErrors: SignUpErrors = {
      fullName: validateFullName(fullName),
      neighbourhood: validateNeighbourhood(neighbourhood),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    await signUp({
      fullName,
      neighbourhood,
      email,
      password,
    });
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
          <View style={styles.headerBlock}>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[typography.screenTitle, styles.title]}
            >
              Join Your Neighbourhood
            </Text>
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={[typography.body, styles.subtitle]}
            >
              Create your Findora account to report and reunite lost items.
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
              label="Full Name"
              required
              leftIcon="person-outline"
              value={fullName}
              maxLength={50}
              onChangeText={(value) => {
                setFullName(value);
                if (errors.fullName)
                  setErrors((p) => ({ ...p, fullName: undefined }));
              }}
              placeholder="e.g. Ananya Rao"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => neighbourhoodRef.current?.focus()}
              errorText={errors.fullName}
            />

            <FormField
              ref={neighbourhoodRef}
              label="Neighbourhood"
              required
              leftIcon="location-outline"
              value={neighbourhood}
              maxLength={60}
              onChangeText={(value) => {
                setNeighbourhood(value);
                if (errors.neighbourhood)
                  setErrors((p) => ({ ...p, neighbourhood: undefined }));
              }}
              placeholder="e.g. Oakwood Park"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => emailRef.current?.focus()}
              errorText={errors.neighbourhood}
            />

            <FormField
              ref={emailRef}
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
              onSubmitEditing={() => passwordRef.current?.focus()}
              errorText={errors.email}
            />

            <FormField
              ref={passwordRef}
              label="Password"
              required
              leftIcon="lock-closed-outline"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (errors.password)
                  setErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder="Create a strong password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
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

            <View style={styles.rulesCard}>
              <Text style={[typography.caption, styles.rulesTitle]}>
                Password strength requirements
              </Text>
              {passwordRules.map((rule) => (
                <View key={rule.id} style={styles.ruleRow}>
                  <AppIcon
                    name={
                      rule.passed
                        ? 'checkmark-circle'
                        : 'ellipse-outline'
                    }
                    size="xs"
                    color={rule.passed ? colors.foundText : colors.textMuted}
                  />
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: rule.passed
                          ? colors.foundText
                          : colors.textMuted,
                      },
                    ]}
                  >
                    {rule.label}
                  </Text>
                </View>
              ))}
            </View>

            <FormField
              ref={confirmPasswordRef}
              label="Confirm Password"
              required
              leftIcon="shield-checkmark-outline"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (errors.confirmPassword)
                  setErrors((p) => ({ ...p, confirmPassword: undefined }));
              }}
              placeholder="Re-enter your password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleSignUp}
              errorText={errors.confirmPassword}
            />

            <Button
              label="Create Account"
              leftIcon="person-add-outline"
              onPress={handleSignUp}
              loading={isAuthenticating}
              size="lg"
            />
          </Card>

          <View style={styles.footerRow}>
            <Text style={[typography.body, styles.footerText]}>
              Already have an account?
            </Text>
            <Pressable
              onPress={() => {
                clearError();
                navigation.goBack();
              }}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={[typography.bodyStrong, styles.footerLink]}>
                Log in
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
  headerBlock: {
    gap: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
  },
  subtitle: {
    color: colors.textSecondary,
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
  rulesCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  rulesTitle: {
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.xxs,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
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
