export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      badge_removals: {
        Row: {
          badge_id: string
          removed_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          removed_by: string
          user_id: string
        }
        Update: {
          badge_id?: string
          removed_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "badge_removals_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "badge_removals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          art_key: string
          how_to_get: string
          id: string
          name: string
          sort_order: number
          unlock_metric: string | null
          unlock_threshold: number | null
        }
        ComputedFields: never
        Insert: {
          art_key: string
          how_to_get: string
          id: string
          name: string
          sort_order?: number
          unlock_metric?: string | null
          unlock_threshold?: number | null
        }
        Update: {
          art_key?: string
          how_to_get?: string
          id?: string
          name?: string
          sort_order?: number
          unlock_metric?: string | null
          unlock_threshold?: number | null
        }
        Relationships: []
      }
      ban_requests: {
        Row: {
          created_at: string
          duration_minutes: number | null
          id: number
          reason: string
          requested_by: string
          requester_username: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_id: string
          target_username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_minutes?: number | null
          id?: never
          reason: string
          requested_by: string
          requester_username: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id: string
          target_username: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number | null
          id?: never
          reason?: string
          requested_by?: string
          requester_username?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id?: string
          target_username?: string
        }
        Relationships: [
          {
            foreignKeyName: "ban_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ban_requests_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blooks: {
        Row: {
          box_id: string
          feature: string
          hue: number
          id: string
          name: string
          rarity: string
          sort_order: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          box_id: string
          feature?: string
          hue?: number
          id: string
          name: string
          rarity: string
          sort_order?: number
          weight: number
        }
        Update: {
          box_id?: string
          feature?: string
          hue?: number
          id?: string
          name?: string
          rarity?: string
          sort_order?: number
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "blooks_box_id_fkey"
            columns: ["box_id"]
            isOneToOne: false
            referencedRelation: "boxes"
            referencedColumns: ["id"]
          },
        ]
      }
      boxes: {
        Row: {
          hue: number
          id: string
          name: string
          price: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          hue?: number
          id: string
          name: string
          price: number
          sort_order?: number
        }
        Update: {
          hue?: number
          id?: string
          name?: string
          price?: number
          sort_order?: number
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          avatar_blook_id: string | null
          avatar_image_path: string | null
          body: string
          created_at: string
          deleted_at: string | null
          id: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_blook_id?: string | null
          avatar_image_path?: string | null
          body: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_blook_id?: string | null
          avatar_image_path?: string | null
          body?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_avatar_blook_id_fkey"
            columns: ["avatar_blook_id"]
            isOneToOne: false
            referencedRelation: "blooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_mutes: {
        Row: {
          active: boolean
          created_at: string
          muted_by: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          muted_by: string
          user_id: string
          username: string
        }
        Update: {
          active?: boolean
          created_at?: string
          muted_by?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_mutes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_admins: {
        Row: {
          created_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          username: string
        }
        Update: {
          created_at?: string
          username?: string
        }
        Relationships: []
      }
      player_activity: {
        Row: {
          last_seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_seen_at?: string
          user_id: string
        }
        Update: {
          last_seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_activity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_badges: {
        Row: {
          badge_id: string
          earned_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_bans: {
        Row: {
          approved_by: string
          expires_at: string | null
          reason: string
          request_id: number | null
          revoked_at: string | null
          revoked_by: string | null
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_by: string
          expires_at?: string | null
          reason: string
          request_id?: number | null
          revoked_at?: string | null
          revoked_by?: string | null
          starts_at?: string
          user_id: string
        }
        Update: {
          approved_by?: string
          expires_at?: string | null
          reason?: string
          request_id?: number | null
          revoked_at?: string | null
          revoked_by?: string | null
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_bans_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "ban_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_bans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_blooks: {
        Row: {
          blook_id: string
          first_unlocked_at: string
          quantity: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blook_id: string
          first_unlocked_at?: string
          quantity?: number
          user_id: string
        }
        Update: {
          blook_id?: string
          first_unlocked_at?: string
          quantity?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_blooks_blook_id_fkey"
            columns: ["blook_id"]
            isOneToOne: false
            referencedRelation: "blooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_blooks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_stats: {
        Row: {
          coins_collected: number
          packs_opened: NonNullable<Json>
          tracking_since: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins_collected?: number
          packs_opened?: NonNullable<Json>
          tracking_since?: string
          user_id: string
        }
        Update: {
          coins_collected?: number
          packs_opened?: NonNullable<Json>
          tracking_since?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_blook_id: string | null
          avatar_image_path: string | null
          created_at: string
          id: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_blook_id?: string | null
          avatar_image_path?: string | null
          created_at?: string
          id: string
          updated_at?: string
          username: string
        }
        Update: {
          avatar_blook_id?: string | null
          avatar_image_path?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_avatar_blook_id_fkey"
            columns: ["avatar_blook_id"]
            isOneToOne: false
            referencedRelation: "blooks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          last_tap_at: string | null
          tokens: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_tap_at?: string | null
          tokens?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          last_tap_at?: string | null
          tokens?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_active_bans: {
        Args: { _before?: string }
        Returns: {
          expires_at: string
          reason: string
          username: string
        }[]
      }
      admin_give_badge: {
        Args: { _badge_id: string; _username: string }
        Returns: {
          badge_name: string
          newly_awarded: boolean
          player_username: string
        }[]
      }
      admin_give_blook: {
        Args: { _blook_id: string; _quantity: number; _username: string }
        Returns: {
          blook_name: string
          player_username: string
          quantity_now: number
        }[]
      }
      admin_give_tokens: {
        Args: { _amount: number; _username: string }
        Returns: {
          player_username: string
          tokens_now: number
        }[]
      }
      admin_request_ban: {
        Args: { _reason: string; _username: string }
        Returns: number
      }
      admin_take_badge: {
        Args: { _badge_id: string; _username: string }
        Returns: {
          badge_name: string
          player_username: string
          was_removed: boolean
        }[]
      }
      admin_take_tokens: {
        Args: { _amount: number; _username: string }
        Returns: {
          player_username: string
          tokens_now: number
          tokens_taken: number
        }[]
      }
      admin_unban_player: { Args: { _username: string }; Returns: boolean }
      assert_not_banned: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ban_inbox: {
        Args: { _before?: number }
        Returns: {
          created_at: string
          duration_minutes: number | null
          id: number
          reason: string
          requested_by: string
          requester_username: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_id: string
          target_username: string
        }[]
        SetofOptions: {
          from: "*"
          to: "ban_requests"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      can_review_bans: { Args: Record<PropertyKey, never>; Returns: boolean }
      chat_clear: { Args: Record<PropertyKey, never>; Returns: number }
      chat_delete_message: { Args: { _message_id: string }; Returns: undefined }
      chat_heartbeat: { Args: Record<PropertyKey, never>; Returns: undefined }
      chat_leave: { Args: Record<PropertyKey, never>; Returns: undefined }
      chat_online_count: { Args: Record<PropertyKey, never>; Returns: number }
      chat_online_players: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_blook_id: string
          user_id: string
          username: string
        }[]
      }
      chat_send: { Args: { _body: string }; Returns: string }
      chat_set_mute: {
        Args: { _muted: boolean; _username: string }
        Returns: undefined
      }
      chat_visible_badges: {
        Args: Record<PropertyKey, never>
        Returns: {
          badge_id: string
          earned_at: string
          user_id: string
        }[]
      }
      current_user_has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_current_player_banned: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_player_banned: { Args: { _player: string }; Returns: boolean }
      my_ban_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          expires_at: string
          reason: string
        }[]
      }
      open_box: {
        Args: { _box_id: string }
        Returns: {
          blook_id: string
          is_new: boolean
          tokens_left: number
        }[]
      }
      review_ban_request: {
        Args: {
          _accept: boolean
          _duration_minutes?: number
          _request_id: number
        }
        Returns: undefined
      }
      sync_automatic_badges: { Args: { _player: string }; Returns: undefined }
      sync_my_badges: { Args: Record<PropertyKey, never>; Returns: undefined }
      tap_for_tokens: {
        Args: Record<PropertyKey, never>
        Returns: {
          earned: number
          tokens_now: number
        }[]
      }
      username_available: { Args: { _username: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
