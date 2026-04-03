/**
 * ConnectionStatus Component — شريط حالة الاتصال
 *
 * Persistent banner showing online/offline status.
 * 🟢 متصل (green) / 🔴 غير متصل (red)
 * Based on FEATURES.md F3.4.
 */

import React from 'react';
// import { View, Text, StyleSheet } from 'react-native';

interface ConnectionStatusProps {
  isOnline: boolean;
}

export default function ConnectionStatus({
  isOnline,
}: ConnectionStatusProps): React.JSX.Element {
  // TODO: Render banner at top of screen:
  //   - Green bar: "🟢 متصل بالإنترنت" (shown briefly then hides)
  //   - Red bar: "🔴 غير متصل — البيانات تُحفظ محلياً" (stays visible)
  //   - Animated transition between states

  return null as unknown as React.JSX.Element;
}
