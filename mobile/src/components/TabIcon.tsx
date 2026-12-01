import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import type { ColorValue } from 'react-native';

export function tabIcon(name: keyof typeof Ionicons.glyphMap) {
  return function TabBarIcon({
    color,
    size,
  }: {
    color: ColorValue;
    size: number;
  }) {
    return (
      <Ionicons
        name={name}
        size={size}
        color={typeof color === 'string' ? color : undefined}
      />
    );
  };
}
