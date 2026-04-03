/**
 * SyncIndicator Component — مؤشر حالة المزامنة
 *
 * Shows sync status: syncing animation, pending count, last sync time.
 * Compact indicator for use in headers/status bars.
 */

import React from 'react';
// import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import type { SyncState } from '@watersync/shared';

interface SyncIndicatorProps {
  state: SyncState;
  compact?: boolean;
}

export default function SyncIndicator({
  state,
  compact = false,
}: SyncIndicatorProps): React.JSX.Element {
  // TODO: Render indicator showing:
  //   - Spinning icon when syncing
  //   - Pending count badge (e.g., "3 بانتظار المزامنة")
  //   - Last sync time (e.g., "آخر مزامنة: منذ 5 دقائق")
  //   - Compact mode: icon + badge only

  return null as unknown as React.JSX.Element;
}
