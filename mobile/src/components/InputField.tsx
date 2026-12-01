import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { BrandColors } from '@/constants/branding';

interface InputFieldProps extends TextInputProps {
  label: string;
  helperText?: string;
}

export function InputField({
  label,
  helperText,
  style,
  ...props
}: InputFieldProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#94A3B8"
        style={[styles.input, props.multiline ? styles.multiline : null, style]}
        {...props}
      />
      {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.inkMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: BrandColors.ink,
  },
  multiline: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  helper: {
    fontSize: 11,
    color: BrandColors.inkSubtle,
    marginTop: 4,
  },
});
