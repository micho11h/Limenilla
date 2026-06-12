export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      sweets: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          description: string | null;
          category: string | null;
          price: number | null;
          cost: number | null;
          image_url: string | null;
          is_active: boolean;
        };
        Insert: Omit<Database["public"]["Tables"]["sweets"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["sweets"]["Insert"]>;
      };
      ingredients: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          unit: string;
          cost_per_unit: number | null;
          description: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["ingredients"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["ingredients"]["Insert"]>;
      };
      recipes: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          sweet_id: string;
          name: string;
          yield: number;
          instructions: string | null;
          is_active: boolean;
        };
        Insert: Omit<Database["public"]["Tables"]["recipes"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["recipes"]["Insert"]>;
      };
      recipe_ingredients: {
        Row: {
          id: string;
          recipe_id: string;
          ingredient_id: string;
          quantity: number;
          unit: string;
        };
        Insert: Omit<Database["public"]["Tables"]["recipe_ingredients"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["recipe_ingredients"]["Insert"]>;
      };
      inventory: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          ingredient_id: string;
          quantity: number;
          minimum_quantity: number;
          location: string | null;
          last_restocked_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["inventory"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["inventory"]["Insert"]>;
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          username: string | null;
          role: string;
          permissions: Record<string, boolean>;
          status: string;
          avatar_url: string | null;
          last_login: string | null;
          failed_attempts: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["profiles"]["Row"], "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
      };
      activity_logs: {
        Row: {
          id: string;
          action: string;
          actor_id: string | null;
          actor_name: string;
          target_id: string | null;
          target_name: string | null;
          detail: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["activity_logs"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["activity_logs"]["Insert"]>;
      };
      sale_products: {
        Row: {
          id: string;
          name: string;
          category: string;
          price: number;
          quantity: number;
          min_quantity: number;
          unit: string;
          status: string;
          image_url: string | null;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["sale_products"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["sale_products"]["Insert"]>;
      };
      sales: {
        Row: {
          id: string;
          employee_id: string | null;
          employee_name: string;
          subtotal: number;
          note: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["sales"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["sales"]["Insert"]>;
      };
      sale_items: {
        Row: {
          id: string;
          sale_id: string;
          product_id: string | null;
          product_name: string;
          category: string;
          unit: string;
          quantity: number;
          unit_price: number;
          total: number;
        };
        Insert: Omit<Database["public"]["Tables"]["sale_items"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["sale_items"]["Insert"]>;
      };
      invoices: {
        Row: {
          id: string;
          invoice_number: string;
          sale_id: string | null;
          employee_id: string | null;
          employee_name: string;
          customer_name: string | null;
          items: Json;
          subtotal: number;
          discount_pct: number;
          discount_amount: number;
          tax_rate: number;
          tax_amount: number;
          grand_total: number;
          payment_method: string;
          status: string;
          note: string | null;
          print_count: number;
          last_printed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["invoices"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["invoices"]["Insert"]>;
      };
      employees: {
        Row: {
          id: string;
          full_name: string;
          email: string | null;
          phone: string | null;
          job_title: string | null;
          salary: number | null;
          hire_date: string | null;
          status: string;
          address: string | null;
          notes: string | null;
          profile_image: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["employees"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["employees"]["Insert"]>;
      };
      notes: {
        Row: {
          id: string;
          title: string;
          content: string;
          created_by: string | null;
          created_by_name: string;
          last_edited_by: string | null;
          last_edited_by_name: string | null;
          priority: string;
          category: string;
          pinned: boolean;
          color: string;
          is_draft: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["notes"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["notes"]["Insert"]>;
      };
      app_settings: {
        Row: {
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["app_settings"]["Row"], "updated_at">;
        Update: Partial<Database["public"]["Tables"]["app_settings"]["Insert"]>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      check_login_state: {
        Args: { p_email: string };
        Returns: Array<{ status: string; failed_count: number; user_id: string }>;
      };
      record_failed_login: {
        Args: { p_email: string };
        Returns: undefined;
      };
      record_successful_login: {
        Args: { p_user_id: string };
        Returns: undefined;
      };
      create_sale: {
        Args: {
          p_employee_id: string;
          p_employee_name: string;
          p_note: string | null;
          p_items: Json;
        };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
  };
}
