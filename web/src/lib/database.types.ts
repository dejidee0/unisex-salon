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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      add_ons: {
        Row: {
          category: string
          id: string
          is_active: boolean
          is_demo: boolean
          minutes: number
          name: string
          price_kobo: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          category: string
          id?: string
          is_active?: boolean
          is_demo?: boolean
          minutes?: number
          name: string
          price_kobo: number
          slug: string
        }
        Update: {
          category?: string
          id?: string
          is_active?: boolean
          is_demo?: boolean
          minutes?: number
          name?: string
          price_kobo?: number
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "add_ons_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          detail: NonNullable<Json>
          id: number
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: never
          target?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: never
          target?: string | null
        }
        Relationships: []
      }
      bookings: {
        Row: {
          add_ons: NonNullable<Json>
          client_id: string
          client_note: string | null
          contact_email: string | null
          contact_name: string
          created_at: string
          deposit_kobo: number
          ends_at: string
          hold_expires_at: string | null
          id: string
          idempotency_key: string | null
          is_demo: boolean
          look_slug: string | null
          manage_token_hash: string
          paid_kobo: number
          price_kobo: number
          reference: string
          service_id: string
          service_name: string
          source: string
          starts_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          add_ons?: NonNullable<Json>
          client_id: string
          client_note?: string | null
          contact_email?: string | null
          contact_name: string
          created_at?: string
          deposit_kobo: number
          ends_at: string
          hold_expires_at?: string | null
          id?: string
          idempotency_key?: string | null
          is_demo?: boolean
          look_slug?: string | null
          manage_token_hash: string
          paid_kobo?: number
          price_kobo: number
          reference: string
          service_id: string
          service_name: string
          source?: string
          starts_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          add_ons?: NonNullable<Json>
          client_id?: string
          client_note?: string | null
          contact_email?: string | null
          contact_name?: string
          created_at?: string
          deposit_kobo?: number
          ends_at?: string
          hold_expires_at?: string | null
          id?: string
          idempotency_key?: string | null
          is_demo?: boolean
          look_slug?: string | null
          manage_token_hash?: string
          paid_kobo?: number
          price_kobo?: number
          reference?: string
          service_id?: string
          service_name?: string
          source?: string
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_look_slug_fkey"
            columns: ["look_slug"]
            isOneToOne: false
            referencedRelation: "looks"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          user_id?: string | null
        }
        Relationships: []
      }
      closures: {
        Row: {
          day: string
          is_demo: boolean
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          day: string
          is_demo?: boolean
          reason?: string | null
        }
        Update: {
          day?: string
          is_demo?: boolean
          reason?: string | null
        }
        Relationships: []
      }
      consents: {
        Row: {
          client_id: string
          created_at: string
          granted: boolean
          id: number
          kind: string
          source: string
          wording: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          granted: boolean
          id?: never
          kind: string
          source: string
          wording: string
        }
        Update: {
          client_id?: string
          created_at?: string
          granted?: boolean
          id?: never
          kind?: string
          source?: string
          wording?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      looks: {
        Row: {
          audience: string
          image: string
          is_active: boolean
          length: string
          name: string
          note: string
          occasions: string[]
          service_slug: string
          slug: string
          sort: number
          source: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          image: string
          is_active?: boolean
          length: string
          name: string
          note: string
          occasions?: string[]
          service_slug: string
          slug: string
          sort?: number
          source?: string
        }
        Update: {
          audience?: string
          image?: string
          is_active?: boolean
          length?: string
          name?: string
          note?: string
          occasions?: string[]
          service_slug?: string
          slug?: string
          sort?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "looks_service_slug_fkey"
            columns: ["service_slug"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["slug"]
          },
        ]
      }
      opening_hours: {
        Row: {
          closes: string
          is_demo: boolean
          opens: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          closes: string
          is_demo?: boolean
          opens: string
          weekday: number
        }
        Update: {
          closes?: string
          is_demo?: boolean
          opens?: string
          weekday?: number
        }
        Relationships: []
      }
      outbox: {
        Row: {
          attempts: number
          basis: string
          booking_id: string | null
          channel: string
          client_id: string | null
          created_at: string
          dedupe_key: string
          id: string
          kind: string
          payload: NonNullable<Json>
          send_after: string
          sent_at: string | null
          sent_via: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          basis: string
          booking_id?: string | null
          channel: string
          client_id?: string | null
          created_at?: string
          dedupe_key: string
          id?: string
          kind: string
          payload?: NonNullable<Json>
          send_after?: string
          sent_at?: string | null
          sent_via?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          basis?: string
          booking_id?: string | null
          channel?: string
          client_id?: string | null
          created_at?: string
          dedupe_key?: string
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          send_after?: string
          sent_at?: string | null
          sent_via?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "outbox_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outbox_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          created_at: string
          event_key: string
          id: number
          outcome: string | null
          payload: NonNullable<Json>
          provider: string
          reference: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_key: string
          id?: never
          outcome?: string | null
          payload: NonNullable<Json>
          provider: string
          reference?: string | null
          type: string
        }
        Update: {
          created_at?: string
          event_key?: string
          id?: never
          outcome?: string | null
          payload?: NonNullable<Json>
          provider?: string
          reference?: string | null
          type?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_kobo: number
          booking_id: string
          created_at: string
          currency: string
          id: string
          paid_at: string | null
          provider: string
          reference: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          booking_id: string
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          provider: string
          reference: string
          status?: string
        }
        Update: {
          amount_kobo?: number
          booking_id?: string
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          provider?: string
          reference?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      refund_tasks: {
        Row: {
          amount_kobo: number
          booking_id: string
          created_at: string
          id: string
          payment_id: string
          reason: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          booking_id: string
          created_at?: string
          id?: string
          payment_id: string
          reason: string
          status?: string
        }
        Update: {
          amount_kobo?: number
          booking_id?: string
          created_at?: string
          id?: string
          payment_id?: string
          reason?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_tasks_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_tasks_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: true
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_claims: {
        Row: {
          booking_id: string | null
          created_at: string
          id: number
          period: unknown
          reason: string | null
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          id?: never
          period: unknown
          reason?: string | null
          resource_id: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          id?: never
          period?: unknown
          reason?: string | null
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_claims_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_claims_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          id: string
          is_active: boolean
          is_demo: boolean
          kind: string
          name: string
          skills: string[]
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_active?: boolean
          is_demo?: boolean
          kind: string
          name: string
          skills?: string[]
        }
        Update: {
          id?: string
          is_active?: boolean
          is_demo?: boolean
          kind?: string
          name?: string
          skills?: string[]
        }
        Relationships: []
      }
      salon_settings: {
        Row: {
          free_change_hours: number
          hold_minutes: number
          horizon_days: number
          id: boolean
          is_demo: boolean
          lead_minutes: number
          policy_text: string
          slot_step_minutes: number
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          free_change_hours?: number
          hold_minutes?: number
          horizon_days?: number
          id?: boolean
          is_demo?: boolean
          lead_minutes?: number
          policy_text: string
          slot_step_minutes?: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          free_change_hours?: number
          hold_minutes?: number
          horizon_days?: number
          id?: boolean
          is_demo?: boolean
          lead_minutes?: number
          policy_text?: string
          slot_step_minutes?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_categories: {
        Row: {
          image: string
          name: string
          slug: string
          sort: number
          story: string
          tagline: string
        }
        ComputedFields: never
        Insert: {
          image: string
          name: string
          slug: string
          sort: number
          story: string
          tagline: string
        }
        Update: {
          image?: string
          name?: string
          slug?: string
          sort?: number
          story?: string
          tagline?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          audience: string[]
          buffer_min: number
          category: string
          deposit_kobo: number
          detail: string
          duration_min: number
          id: string
          image: string
          is_active: boolean
          is_demo: boolean
          name: string
          price_from: boolean
          price_kobo: number
          processing_min: number
          processing_start_min: number
          slug: string
          sort: number
          suits: string
          updated_at: string
          upkeep: string
          wash_min: number
        }
        ComputedFields: never
        Insert: {
          audience?: string[]
          buffer_min?: number
          category: string
          deposit_kobo: number
          detail: string
          duration_min: number
          id?: string
          image: string
          is_active?: boolean
          is_demo?: boolean
          name: string
          price_from?: boolean
          price_kobo: number
          processing_min?: number
          processing_start_min?: number
          slug: string
          sort?: number
          suits: string
          updated_at?: string
          upkeep: string
          wash_min?: number
        }
        Update: {
          audience?: string[]
          buffer_min?: number
          category?: string
          deposit_kobo?: number
          detail?: string
          duration_min?: number
          id?: string
          image?: string
          is_active?: boolean
          is_demo?: boolean
          name?: string
          price_from?: boolean
          price_kobo?: number
          processing_min?: number
          processing_start_min?: number
          slug?: string
          sort?: number
          suits?: string
          updated_at?: string
          upkeep?: string
          wash_min?: number
        }
        Relationships: [
          {
            foreignKeyName: "services_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      stylist_hours: {
        Row: {
          ends: string
          resource_id: string
          starts: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          ends: string
          resource_id: string
          starts: string
          weekday: number
        }
        Update: {
          ends?: string
          resource_id?: string
          starts?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "stylist_hours_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          is_active: boolean
          name: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          name: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          name?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_block: {
        Args: {
          p_from: string
          p_reason: string
          p_stylist: string
          p_to: string
        }
        Returns: Json
      }
      admin_close_task: {
        Args: { p_id: string; p_kind: string }
        Returns: undefined
      }
      admin_day: { Args: { p_day?: string }; Returns: Json }
      admin_edit_service: {
        Args: {
          p_active: boolean
          p_deposit_kobo: number
          p_minutes: number
          p_price_kobo: number
          p_slug: string
        }
        Returns: Json
      }
      admin_me: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_people: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_services: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_set_status: {
        Args: { p_booking: string; p_status: string }
        Returns: undefined
      }
      admin_unblock: { Args: { p_id: number }; Returns: undefined }
      admin_walk_in: {
        Args: { p_name: string; p_phone: string; p_service: string }
        Returns: Json
      }
      allow_request: {
        Args: { p_key: string; p_max: number; p_window_seconds: number }
        Returns: boolean
      }
      booking_by_token: { Args: { p_token: string }; Returns: Json }
      cancel_by_token: { Args: { p_token: string }; Returns: Json }
      create_hold: { Args: { p: Json }; Returns: Json }
      demo_records: {
        Args: Record<PropertyKey, never>
        Returns: {
          how_many: number
          what: string
        }[]
      }
      exposed_functions: {
        Args: Record<PropertyKey, never>
        Returns: {
          function_name: string
          role_name: string
        }[]
      }
      finish_outbox: {
        Args: { p_id: string; p_ok: boolean; p_via: string }
        Returns: undefined
      }
      get_availability: {
        Args: {
          p_add_ons?: string[]
          p_days?: number
          p_from?: string
          p_service: string
        }
        Returns: {
          day: string
          starts_at: string
        }[]
      }
      move_by_token: {
        Args: { p_start: string; p_token: string }
        Returns: Json
      }
      record_payment: {
        Args: {
          p_amount_kobo: number
          p_currency: string
          p_event_key: string
          p_payload: Json
          p_provider: string
          p_reference: string
          p_type: string
        }
        Returns: string
      }
      start_payment: {
        Args: { p_provider: string; p_token: string }
        Returns: Json
      }
      take_outbox: {
        Args: { p_limit?: number }
        Returns: {
          booking_id: string
          dedupe_key: string
          id: string
          kind: string
          payload: Json
          to_email: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
