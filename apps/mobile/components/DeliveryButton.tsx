/**
 * DeliveryButton Component — زر التسليم الكبير
 *
 * Large, prominent "تم التسليم ✓" button.
 * One tap to confirm delivery.
 * Shows loading state during GPS capture + local save.
 *
 * Must respond in < 2 seconds.
 */

import React from 'react';
// import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';

interface DeliveryButtonProps {
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
}

export default function DeliveryButton({
  onConfirm,
  loading = false,
  disabled = false,
}: DeliveryButtonProps): React.JSX.Element {
  // TODO: Render large green button with:
  //   - "تم التسليم ✓" text (large, bold)
  //   - Loading spinner when processing
  //   - Disabled state (grey, non-interactive)
  //   - Haptic feedback on tap
  //   - Success animation after confirmation

  return null as unknown as React.JSX.Element;
}
