import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  signIn,
  signOut as supabaseSignOut,
  getCurrentUser,
} from "@/services/authService";
import type { AuthUser } from "@watersync/shared";

// ============================================
// Role & Organization Types
// ============================================

/** System roles ظ¤ matches SPEC.md personas */
export type UserRole = "admin" | "ngo" | "driver";

/** NGO organization data from Supabase */
interface NGOOrganization {
  id: string;
  name: string;
  nameAr: string;
  color: string;
  logo: string;
}

/** User notification preferences */
interface UserPreferences {
  muteAll: boolean;
  receiveInApp: boolean;
  receivePush: boolean;
  receiveEmail: boolean;
}

// ============================================
// User & Auth State Models
// ============================================

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  institutionId: string | null;
}

// ============================================
// Auth Store
// ============================================

interface AuthState {
  // Session
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  // Computed role state
  role: UserRole;
  institutionId: string | null;
  ngoSetupComplete: boolean;
  contractManagerOpen: boolean;
  preselectedStationId: string | null;
  preferences: UserPreferences;

  // NGO data (loaded from Supabase)
  registeredNGOs: NGOOrganization[];

  // Actions ظ¤ now async via Supabase
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;

  // Initialize session from Supabase (app startup)
  initSession: () => Promise<void>;

  // Setup workflows
  completeNGOSetup: () => void;
  openContractManager: (stationId?: string) => void;
  closeContractManager: () => void;
  updatePreferences: (updates: Partial<UserPreferences>) => void;

  // Getters
  getCurrentNGO: () => NGOOrganization | null;
  isGodView: () => boolean;
}

/** Convert AuthUser from Supabase to local User format */
function toLocalUser(authUser: AuthUser): User {
  return {
    id: authUser.id,
    username: authUser.email.replace("@watersync.local", ""),
    name: authUser.full_name,
    role: authUser.role as UserRole,
    institutionId: authUser.org_id,
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Session
      user: null,
      isAuthenticated: false,
      isLoading: false,
      role: "admin",
      institutionId: null,
      ngoSetupComplete: false,
      contractManagerOpen: false,
      preselectedStationId: null,
      preferences: {
        muteAll: false,
        receiveInApp: true,
        receivePush: true,
        receiveEmail: false,
      },

      // NGO registry
      registeredNGOs: [],

      // ظ¤ظ¤ظ¤ Login via Supabase Auth ظ¤ظ¤ظ¤
      login: async (username: string, password: string) => {
        set({ isLoading: true });
        try {
          const session = await signIn({ username, password });
          const localUser = toLocalUser(session.user);

          set({
            user: localUser,
            isAuthenticated: true,
            isLoading: false,
            role: localUser.role,
            institutionId: localUser.institutionId,
            contractManagerOpen: false,
            preselectedStationId: null,
          });
          return true;
        } catch {
          set({ isLoading: false });
          return false;
        }
      },

      // ظ¤ظ¤ظ¤ Logout ظ¤ clear state immediately, Supabase cleanup in background ظ¤ظ¤ظ¤
      logout: async () => {
        // 1. Clear local auth state IMMEDIATELY (UI updates first)
        set({
          user: null,
          isAuthenticated: false,
          institutionId: null,
          role: "admin",
          isLoading: false,
        });

        // 2. Clear Supabase session from localStorage
        try {
          localStorage.removeItem("watersync-auth");
          localStorage.removeItem("watersync-auth-storage"); // old key
        } catch {
          // localStorage might not be available
        }

        // 3. Call Supabase signOut in background (non-blocking)
        supabaseSignOut().catch(() => {
          // Ignore errors ظ¤ local state already cleared
        });
      },

      // ظ¤ظ¤ظ¤ Initialize session on app startup ظ¤ظ¤ظ¤
      initSession: async () => {
        set({ isLoading: true });
        try {
          const authUser = await getCurrentUser();
          if (authUser) {
            const localUser = toLocalUser(authUser);
            set({
              user: localUser,
              isAuthenticated: true,
              role: localUser.role,
              institutionId: localUser.institutionId,
              isLoading: false,
            });
          } else {
            set({ isLoading: false });
          }
        } catch {
          set({ isLoading: false });
        }
      },

      updatePreferences: (updates) =>
        set((state) => ({
          preferences: { ...state.preferences, ...updates },
        })),

      completeNGOSetup: () =>
        set({ ngoSetupComplete: true, contractManagerOpen: false }),
      openContractManager: (stationId) =>
        set({
          contractManagerOpen: true,
          preselectedStationId: stationId || null,
        }),
      closeContractManager: () =>
        set({
          contractManagerOpen: false,
          preselectedStationId: null,
        }),

      getCurrentNGO: () => {
        const { institutionId, registeredNGOs } = get();
        if (!institutionId) return null;
        return registeredNGOs.find((n) => n.id === institutionId) ?? null;
      },

      isGodView: () => get().role === "admin",
    }),
    {
      name: "watersync-auth-v3",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        role: state.role,
        institutionId: state.institutionId,
        ngoSetupComplete: state.ngoSetupComplete,
        registeredNGOs: state.registeredNGOs,
      }),
      version: 3,
    },
  ),
);
