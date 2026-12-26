import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { AppIcon, AppIconName } from './AppIcon';

interface FormFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  required?: boolean;
  helperText?: string;
  errorText?: string;
  leftIcon?: AppIconName;
  rightAccessory?: React.ReactNode;
  maxLength?: number;
  showCharCount?: boolean;
  containerStyle?: ViewStyle;
}

export function FormField({
  label,
  required = false,
  helperText,
  errorText,
  leftIcon,
  rightAccessory,
  maxLength,
  showCharCount = false,
  multiline = false,
  value,
  onFocus,
  onBlur,
  containerStyle,
  ...inputProps
}: FormFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(errorText);
  const currentLength = value ? value.length : 0;

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.labelRow}>
        <Text style={[typography.label, styles.label]}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
        {showCharCount && maxLength ? (
          <Text style={[typography.caption, styles.charCount]}>
            {currentLength}/{maxLength}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.inputWrapper,
          multiline && styles.multilineWrapper,
          isFocused && styles.focusedWrapper,
          hasError && styles.errorWrapper,
        ]}
      >
        {leftIcon ? (
          <View style={[styles.iconSlot, multiline && styles.multilineIconSlot]}>
            <AppIcon
              name={leftIcon}
              size="sm"
              color={
                hasError
                  ? colors.error
                  : isFocused
                    ? colors.primary
                    : colors.textMuted
              }
            />
          </View>
        ) : null}

        <TextInput
          value={value}
          maxLength={maxLength}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.multilineInput]}
          {...inputProps}
        />

        {rightAccessory ? (
          <View style={styles.iconSlot}>{rightAccessory}</View>
        ) : null}
      </View>

      {hasError ? (
        <View style={styles.feedbackRow} accessibilityLiveRegion="polite">
          <AppIcon name="alert-circle-outline" size="xs" color={colors.errorText} />
          <Text style={[typography.caption, styles.errorText]}>{errorText}</Text>
        </View>
      ) : helperText ? (
        <Text style={[typography.caption, styles.helperText]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: colors.textSecondary,
  },
  required: {
    color: colors.error,
  },
  charCount: {
    color: colors.textMuted,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTarget.comfortable,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  multilineWrapper: {
    alignItems: 'flex-start',
    minHeight: 108,
    paddingVertical: spacing.md,
  },
  focusedWrapper: {
    borderColor: colors.borderFocus,
    backgroundColor: colors.surface,
  },
  errorWrapper: {
    borderColor: colors.error,
    backgroundColor: colors.errorBg,
  },
  iconSlot: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  multilineIconSlot: {
    paddingTop: 2,
  },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: spacing.sm,
  },
  multilineInput: {
    minHeight: 84,
    paddingVertical: 0,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  errorText: {
    color: colors.errorText,
    flex: 1,
  },
  helperText: {
    color: colors.textMuted,
  },
});
