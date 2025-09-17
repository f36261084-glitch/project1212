export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      argo_floats: {
        Row: {
          created_at: string
          has_bgc: boolean
          id: string
          institution: string | null
          last_update: string
          latitude: number
          longitude: number
          platform: string | null
          status: Database["public"]["Enums"]["float_status"]
          wmo: string
        }
        Insert: {
          created_at?: string
          has_bgc?: boolean
          id?: string
          institution?: string | null
          last_update: string
          latitude: number
          longitude: number
          platform?: string | null
          status?: Database["public"]["Enums"]["float_status"]
          wmo: string
        }
        Update: {
          created_at?: string
          has_bgc?: boolean
          id?: string
          institution?: string | null
          last_update?: string
          latitude?: number
          longitude?: number
          platform?: string | null
          status?: Database["public"]["Enums"]["float_status"]
          wmo?: string
        }
        Relationships: []
      }
      argo_measurements: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          measurements: Json
        }
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          measurements: Json
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          measurements?: Json
        }
        Relationships: [
          {
            foreignKeyName: "argo_measurements_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "argo_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      argo_profiles: {
        Row: {
          created_at: string
          cycle_number: number
          date: string
          float_id: string
          id: string
          location: unknown | null
          qc_flags: number[] | null
        }
        Insert: {
          created_at?: string
          cycle_number: number
          date: string
          float_id: string
          id?: string
          location?: unknown | null
          qc_flags?: number[] | null
        }
        Update: {
          created_at?: string
          cycle_number?: number
          date?: string
          float_id?: string
          id?: string
          location?: unknown | null
          qc_flags?: number[] | null
        }
        Relationships: [
          {
            foreignKeyName: "argo_profiles_float_id_fkey"
            columns: ["float_id"]
            isOneToOne: false
            referencedRelation: "argo_floats"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      float_status: "active" | "inactive" | "maintenance"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (Database["public"]["Tables"] & Database["public"]["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (Database["public"]["Tables"] &
        Database["public"]["Views"])
    ? (Database["public"]["Tables"] &
        Database["public"]["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof Database["public"]["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof Database["public"]["Tables"]
    ? Database["public"]["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof Database["public"]["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof Database["public"]["Tables"]
    ? Database["public"]["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof Database["public"]["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof Database["public"]["Enums"]
    ? Database["public"]["Enums"][PublicEnumNameOrOptions]
    : never
