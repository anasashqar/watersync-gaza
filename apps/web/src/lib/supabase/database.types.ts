/**
 * Supabase Database Types — Auto-generated style
 *
 * These types describe the PostgreSQL schema for the Supabase client.
 * They enable full type-safety on `.from('table')` queries.
 *
 * Based on the schema defined in SPEC.md.
 * In production, regenerate via: `npx supabase gen types typescript`
 */

// ============================================
// Utility Types
// ============================================
type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// ============================================
// Database Definition
// ============================================
export interface Database {
  public: {
    Tables: {
      // ── profiles ────────────────────────────────
      profiles: {
        Row: {
          id: string;
          role: 'admin' | 'ngo' | 'driver';
          full_name: string;
          phone: string | null;
          org_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role: 'admin' | 'ngo' | 'driver';
          full_name: string;
          phone?: string | null;
          org_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: 'admin' | 'ngo' | 'driver';
          full_name?: string;
          phone?: string | null;
          org_id?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_id_fkey';
            columns: ['id'];
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profiles_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── organizations ──────────────────────────
      organizations: {
        Row: {
          id: string;
          name: string;
          contact_phone: string;
          contact_name: string;
          operating_area: string | null;
          status: 'pending' | 'approved' | 'rejected' | 'suspended';
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          contact_phone: string;
          contact_name: string;
          operating_area?: string | null;
          status?: 'pending' | 'approved' | 'rejected' | 'suspended';
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          contact_phone?: string;
          contact_name?: string;
          operating_area?: string | null;
          status?: 'pending' | 'approved' | 'rejected' | 'suspended';
          approved_at?: string | null;
          approved_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organizations_approved_by_fkey';
            columns: ['approved_by'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── stations ───────────────────────────────
      stations: {
        Row: {
          id: string;
          name: string;
          lat: number;
          lng: number;
          governorate: string;
          neighborhood: string | null;
          daily_capacity: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          lat: number;
          lng: number;
          governorate: string;
          neighborhood?: string | null;
          daily_capacity?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          lat?: number;
          lng?: number;
          governorate?: string;
          neighborhood?: string | null;
          daily_capacity?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };

      // ── points ─────────────────────────────────
      points: {
        Row: {
          id: string;
          name: string;
          type: 'hospital' | 'residential' | 'camp' | 'shelter';
          lat: number;
          lng: number;
          governorate: string;
          neighborhood: string | null;
          population: number;
          beneficiary_count: number;
          demand: number;
          capacity: number;
          status: 'supplied' | 'warning' | 'critical';
          last_supply: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          type: 'hospital' | 'residential' | 'camp' | 'shelter';
          lat: number;
          lng: number;
          governorate: string;
          neighborhood?: string | null;
          population?: number;
          beneficiary_count?: number;
          demand?: number;
          capacity?: number;
          status?: 'supplied' | 'warning' | 'critical';
          last_supply?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          type?: 'hospital' | 'residential' | 'camp' | 'shelter';
          lat?: number;
          lng?: number;
          governorate?: string;
          neighborhood?: string | null;
          population?: number;
          beneficiary_count?: number;
          demand?: number;
          capacity?: number;
          status?: 'supplied' | 'warning' | 'critical';
          last_supply?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };

      // ── contracts ──────────────────────────────
      contracts: {
        Row: {
          id: string;
          org_id: string;
          station_id: string;
          truck_count: number;
          start_date: string;
          end_date: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          station_id: string;
          truck_count?: number;
          start_date: string;
          end_date?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          org_id?: string;
          station_id?: string;
          truck_count?: number;
          start_date?: string;
          end_date?: string | null;
          is_active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'contracts_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contracts_station_id_fkey';
            columns: ['station_id'];
            referencedRelation: 'stations';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── drivers ────────────────────────────────
      drivers: {
        Row: {
          id: string;
          user_id: string;
          org_id: string;
          truck_plate: string | null;
          truck_capacity: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          org_id: string;
          truck_plate?: string | null;
          truck_capacity?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          org_id?: string;
          truck_plate?: string | null;
          truck_capacity?: number;
          is_active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'drivers_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'drivers_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── reservations ───────────────────────────
      reservations: {
        Row: {
          id: string;
          point_id: string;
          org_id: string;
          reserved_at: string;
          expires_at: string | null;
          status: 'active' | 'completed' | 'cancelled' | 'expired';
          created_at: string;
        };
        Insert: {
          id?: string;
          point_id: string;
          org_id: string;
          reserved_at?: string;
          expires_at?: string | null;
          status?: 'active' | 'completed' | 'cancelled' | 'expired';
          created_at?: string;
        };
        Update: {
          point_id?: string;
          org_id?: string;
          reserved_at?: string;
          expires_at?: string | null;
          status?: 'active' | 'completed' | 'cancelled' | 'expired';
        };
        Relationships: [
          {
            foreignKeyName: 'reservations_point_id_fkey';
            columns: ['point_id'];
            referencedRelation: 'points';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservations_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── trips ──────────────────────────────────
      trips: {
        Row: {
          id: string;
          org_id: string;
          driver_id: string | null;
          station_id: string;
          plan_id: string | null;
          scheduled_date: string;
          status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
          stops: Json;
          route_geometry: Json | null;
          total_distance: number;
          total_demand: number;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          driver_id?: string | null;
          station_id: string;
          plan_id?: string | null;
          scheduled_date: string;
          status?: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
          stops?: Json;
          route_geometry?: Json | null;
          total_distance?: number;
          total_demand?: number;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          org_id?: string;
          driver_id?: string | null;
          station_id?: string;
          plan_id?: string | null;
          scheduled_date?: string;
          status?: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
          stops?: Json;
          route_geometry?: Json | null;
          total_distance?: number;
          total_demand?: number;
          started_at?: string | null;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trips_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trips_driver_id_fkey';
            columns: ['driver_id'];
            referencedRelation: 'drivers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trips_station_id_fkey';
            columns: ['station_id'];
            referencedRelation: 'stations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trips_plan_id_fkey';
            columns: ['plan_id'];
            referencedRelation: 'weekly_plans';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── deliveries ─────────────────────────────
      deliveries: {
        Row: {
          id: string;
          trip_id: string;
          point_id: string;
          org_id: string;
          driver_id: string;
          station_id: string;
          quantity: number;
          status: 'pending' | 'loaded' | 'in_transit' | 'delivered' | 'verified' | 'cancelled';
          loaded_at: string | null;
          loaded_gps: number[] | null;
          delivered_at: string | null;
          delivered_gps: number[] | null;
          pending_sync: boolean;
          synced_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          trip_id: string;
          point_id: string;
          org_id: string;
          driver_id: string;
          station_id: string;
          quantity?: number;
          status?: 'pending' | 'loaded' | 'in_transit' | 'delivered' | 'verified' | 'cancelled';
          loaded_at?: string | null;
          loaded_gps?: number[] | null;
          delivered_at?: string | null;
          delivered_gps?: number[] | null;
          pending_sync?: boolean;
          synced_at?: string | null;
          created_at?: string;
        };
        Update: {
          trip_id?: string;
          point_id?: string;
          org_id?: string;
          driver_id?: string;
          station_id?: string;
          quantity?: number;
          status?: 'pending' | 'loaded' | 'in_transit' | 'delivered' | 'verified' | 'cancelled';
          loaded_at?: string | null;
          loaded_gps?: number[] | null;
          delivered_at?: string | null;
          delivered_gps?: number[] | null;
          pending_sync?: boolean;
          synced_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'deliveries_trip_id_fkey';
            columns: ['trip_id'];
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deliveries_point_id_fkey';
            columns: ['point_id'];
            referencedRelation: 'points';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deliveries_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deliveries_driver_id_fkey';
            columns: ['driver_id'];
            referencedRelation: 'drivers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deliveries_station_id_fkey';
            columns: ['station_id'];
            referencedRelation: 'stations';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── weekly_plans ───────────────────────────
      weekly_plans: {
        Row: {
          id: string;
          org_id: string;
          week_start: string;
          status: 'draft' | 'approved' | 'active' | 'completed';
          plan_data: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          week_start: string;
          status?: 'draft' | 'approved' | 'active' | 'completed';
          plan_data?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          org_id?: string;
          week_start?: string;
          status?: 'draft' | 'approved' | 'active' | 'completed';
          plan_data?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'weekly_plans_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── exclusion_zones ────────────────────────
      exclusion_zones: {
        Row: {
          id: string;
          name: string;
          zone_type: 'danger' | 'buffer' | 'restricted';
          shape: 'circle' | 'rectangle' | 'polygon' | 'street';
          center_lat: number | null;
          center_lng: number | null;
          radius: number | null;
          bounds: Json | null;
          path: Json | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          zone_type: 'danger' | 'buffer' | 'restricted';
          shape: 'circle' | 'rectangle' | 'polygon' | 'street';
          center_lat?: number | null;
          center_lng?: number | null;
          radius?: number | null;
          bounds?: Json | null;
          path?: Json | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          name?: string;
          zone_type?: 'danger' | 'buffer' | 'restricted';
          shape?: 'circle' | 'rectangle' | 'polygon' | 'street';
          center_lat?: number | null;
          center_lng?: number | null;
          radius?: number | null;
          bounds?: Json | null;
          path?: Json | null;
          is_active?: boolean;
          created_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'exclusion_zones_created_by_fkey';
            columns: ['created_by'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── notifications ─────────────────────────
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          message: string;
          data: Json;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          message: string;
          data?: Json;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          type?: string;
          title?: string;
          message?: string;
          data?: Json;
          is_read?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── audit_log ─────────────────────────────
      audit_log: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          entity: string;
          entity_id: string | null;
          details: Json;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          action: string;
          entity: string;
          entity_id?: string | null;
          details?: Json;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          user_id?: string | null;
          action?: string;
          entity?: string;
          entity_id?: string | null;
          details?: Json;
          ip_address?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_log_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };

      // ── institution_contracts ───────────────────
      institution_contracts: {
        Row: {
          id: string;
          org_id: string;
          station_id: string;
          truck_count: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          station_id: string;
          truck_count?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          org_id?: string;
          station_id?: string;
          truck_count?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'institution_contracts_org_id_fkey';
            columns: ['org_id'];
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'institution_contracts_station_id_fkey';
            columns: ['station_id'];
            referencedRelation: 'stations';
            referencedColumns: ['id'];
          },
        ];
      };
    };

    Views: {
      [_ in never]: never;
    };

    Functions: {
      [_ in never]: never;
    };

    Enums: {
      user_role: 'admin' | 'ngo' | 'driver';
      org_status: 'pending' | 'approved' | 'rejected' | 'suspended';
      trip_status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
      delivery_status: 'pending' | 'loaded' | 'in_transit' | 'delivered' | 'verified' | 'cancelled';
      reservation_status: 'active' | 'completed' | 'cancelled' | 'expired';
      point_type: 'hospital' | 'residential' | 'camp' | 'shelter';
      point_status: 'supplied' | 'warning' | 'critical';
      zone_type: 'danger' | 'buffer' | 'restricted';
      zone_shape: 'circle' | 'rectangle' | 'polygon' | 'street';
      weekly_plan_status: 'draft' | 'approved' | 'active' | 'completed';
    };

    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

// ============================================
// Helper Types
// ============================================

/** Extract Row type from a table name */
export type TableRow<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

/** Extract Insert type from a table name */
export type TableInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];

/** Extract Update type from a table name */
export type TableUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];
