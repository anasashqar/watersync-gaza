/**
 * Trip Model — WatermelonDB
 *
 * Local representation of a trip record.
 * Synced with Supabase `trips` table.
 */

// import { Model } from '@nozbe/watermelondb';
// import { field, date, json, readonly } from '@nozbe/watermelondb/decorators';

/*
export default class TripModel extends Model {
  static table = 'trips';

  @field('server_id') serverId!: string;
  @field('org_id') orgId!: string;
  @field('driver_id') driverId!: string | null;
  @field('station_id') stationId!: string;
  @field('scheduled_date') scheduledDate!: string;
  @field('status') status!: string;
  @json('stops', (raw: unknown) => raw) stops!: unknown[];
  @json('route_geometry', (raw: unknown) => raw) routeGeometry!: unknown | null;
  @field('total_distance') totalDistance!: number;
  @field('total_demand') totalDemand!: number;
  @date('started_at') startedAt!: Date | null;
  @date('completed_at') completedAt!: Date | null;
  @date('synced_at') syncedAt!: Date | null;
}
*/

// TODO: Uncomment after installing @nozbe/watermelondb
export default class TripModel {}
