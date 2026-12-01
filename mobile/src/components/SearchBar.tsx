import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { BrandColors, Radii } from '@/constants/branding';

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search RO, UV, Alkaline purifiers...',
  onSubmitEditing,
  onPress,
  editable = true,
}: {
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  onPress?: () => void;
  editable?: boolean;
}) {
  const inner = (
    <View style={styles.container}>
      <Ionicons name="search" size={18} color={BrandColors.navyLight} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        returnKeyType="search"
        editable={editable}
        pointerEvents={onPress ? 'none' : 'auto'}
        style={styles.input}
      />
      {value.length > 0 && onChangeText ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8}>
          <Ionicons name="close-circle" size={18} color="#94A3B8" />
        </Pressable>
      ) : null}
    </View>
  );

  if (onPress) {
    return <Pressable onPress={onPress}>{inner}</Pressable>;
  }

  return inner;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: BrandColors.ink,
    paddingVertical: 0,
  },
});
