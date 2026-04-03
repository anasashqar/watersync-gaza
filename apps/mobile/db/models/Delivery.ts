/**
 * Delivery Model — WatermelonDB
 *
 * Local representation of a delivery record.
 * Created offline-first, synced to Supabase `deliveries` table.
 * GPS + Timestamp captured automatically on creation.
 */

// import { Model } from '@nozbe/watermelondb';
// import { field, date, readonly } from '@nozbe/watermelondb/decorators';

/*
export default class DeliveryModel extends Model {
  static table = 'deliveries';

  @field('server_id') serverId!: string | null;
  @field('trip_id') tripId!: string;
  @field('point_id') pointId!: string;
  @field('org_id') orgId!: string;
  @field('driver_id') driverId!: string;
  @field('station_id') stationId!: string;
  @field('quantity') quantity!: number;
  @field('status') status!: string;
  @date('loaded_at') loadedAt!: Date | null;
  @field('loaded_lat') loadedLat!: number | null;
  @field('loaded_lng') loadedLng!: number | null;
  @date('delivered_at') deliveredAt!: Date | null;
  @field('delivered_lat') deliveredLat!: number | null;
  @field('delivered_lng') deliveredLng!: number | null;
  @field('pending_sync') pendingSync!: boolean;
  @date('synced_at') syncedAt!: Date | null;
}
*/

// TODO: Uncomment after installing @nozbe/watermelondb
export default class DeliveryModel {}
