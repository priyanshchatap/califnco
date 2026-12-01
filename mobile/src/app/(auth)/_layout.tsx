import { Stack } from 'expo-router';
import React from 'react';

export default function AuthGroupLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="dealer-login" />
      <Stack.Screen name="dealer-apply" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}
