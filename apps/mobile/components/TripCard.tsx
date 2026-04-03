/**
 * TripCard Component — بطاقة عرض الرحلة
 *
 * Displays trip summary: station name, stop count, status.
 * Used in the trip list view.
 */

import React from 'react';
// import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { Trip } from '@watersync/shared';

interface TripCardProps {
  trip: Trip;
  onPress: (tripId: string) => void;
}

export default function TripCard({ trip, onPress }: TripCardProps): React.JSX.Element {
  // TODO: Render card with:
  //   - Trip status badge (colored)
  //   - Station name (departure point)
  //   - Number of stops
  //   - Scheduled date
  //   - Total demand
  //   - Tap to open trip details

  return null as unknown as React.JSX.Element;
}
