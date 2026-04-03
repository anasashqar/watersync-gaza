/**
 * WatermelonDB Schema — Mobile App
 *
 * Defines the local SQLite schema for offline data.
 * Tables: trips, deliveries, sync_queue
 * Based on SPEC.md Sync Engine Design.
 */

// import { appSchema, tableSchema } from '@nozbe/watermelondb';

// ============================================
// Schema Definition
// ============================================

/*
export default appSchema({
  version: 1,
  tables: [
    // ============================================
    // Trips — الرحلات (local copy)
    // ============================================
    tableSchema({
      name: 'trips',
      columns: [
        { name: 'server_id', type: 'string' },
        { name: 'org_id', type: 'string' },
        { name: 'driver_id', type: 'string', isOptional: true },
        { name: 'station_id', type: 'string' },
        { name: 'scheduled_date', type: 'string' },
        { name: 'status', type: 'string' },
        { name: 'stops', type: 'string' },        // JSON stringified
        { name: 'route_geometry', type: 'string', isOptional: true },
        { name: 'total_distance', type: 'number' },
        { name: 'total_demand', type: 'number' },
        { name: 'started_at', type: 'number', isOptional: true },
        { name: 'completed_at', type: 'number', isOptional: true },
        { name: 'synced_at', type: 'number', isOptional: true },
      ],
    }),

    // ============================================
    // Deliveries — سجلات التسليم (local-first)
    // ============================================
    tableSchema({
      name: 'deliveries',
      columns: [
        { name: 'server_id', type: 'string', isOptional: true },
        { name: 'trip_id', type: 'string' },
        { name: 'point_id', type: 'string' },
        { name: 'org_id', type: 'string' },
        { name: 'driver_id', type: 'string' },
        { name: 'station_id', type: 'string' },
        { name: 'quantity', type: 'number' },
        { name: 'status', type: 'string' },
        { name: 'loaded_at', type: 'number', isOptional: true },
        { name: 'loaded_lat', type: 'number', isOptional: true },
        { name: 'loaded_lng', type: 'number', isOptional: true },
        { name: 'delivered_at', type: 'number', isOptional: true },
        { name: 'delivered_lat', type: 'number', isOptional: true },
        { name: 'delivered_lng', type: 'number', isOptional: true },
        { name: 'pending_sync', type: 'boolean' },
        { name: 'synced_at', type: 'number', isOptional: true },
      ],
    }),

    // ============================================
    // Sync Queue — طابور المزامنة
    // ============================================
    tableSchema({
      name: 'sync_queue',
      columns: [
        { name: 'table_name', type: 'string' },
        { name: 'operation', type: 'string' },     // INSERT, UPDATE, DELETE
        { name: 'record_data', type: 'string' },   // JSON stringified
        { name: 'created_at', type: 'number' },
        { name: 'retries', type: 'number' },
        { name: 'last_error', type: 'string', isOptional: true },
      ],
    }),
  ],
});
*/

// TODO: Uncomment schema after installing @nozbe/watermelondb
export default {};
