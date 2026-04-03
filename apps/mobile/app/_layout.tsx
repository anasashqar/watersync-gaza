/**
 * Root Layout — WaterSync Driver App
 *
 * Provides the root navigation structure:
 * - Auth check: if not logged in → (auth)/login
 * - If logged in → (driver)/trip
 *
 * RTL layout for Arabic interface.
 */

import React from 'react';
// import { Stack } from 'expo-router';
// import { StatusBar } from 'expo-status-bar';
// import { I18nManager } from 'react-native';

// Force RTL layout for Arabic
// I18nManager.forceRTL(true);

export default function RootLayout(): React.JSX.Element {
  // TODO: Check auth state
  // TODO: If authenticated → redirect to (driver)/trip
  // TODO: If not authenticated → redirect to (auth)/login

  // TODO: Return Stack navigator with auth and driver groups
  return null as unknown as React.JSX.Element;
}
