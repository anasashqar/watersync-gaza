/**
 * Trip Screen — شاشة الرحلة
 *
 * Shows the driver's assigned trip with:
 * - Simple map showing route
 * - Ordered list of distribution points
 * - Navigation guidance ("التالي: نقطة X")
 *
 * The route is pre-set by the NGO — driver cannot modify it.
 * Based on FEATURES.md F3.2.
 */

import React from 'react';
// import { View, Text, FlatList, StyleSheet } from 'react-native';
// import MapView, { Marker, Polyline } from 'react-native-maps';
// import { router } from 'expo-router';
import type { Trip, TripStop } from '@watersync/shared';

export default function TripScreen(): React.JSX.Element {
  // TODO: Fetch assigned trip from local DB (WatermelonDB)
  // TODO: Display trip status (pending / in_progress / completed)
  // TODO: Show map with:
  //   - Station marker (start point)
  //   - Route polyline
  //   - Distribution point markers (numbered by order)
  // TODO: Show next stop guidance
  // TODO: Navigate to delivery screen on stop tap

  return null as unknown as React.JSX.Element;
}
