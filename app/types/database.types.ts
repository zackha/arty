export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1";
  };
  public: {
    Tables: {
      chat_messages: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          org_id: string;
          thread_id: string;
          updated_at: string | null;
        };
        Insert: {
          author_id: string;
          body: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          org_id: string;
          thread_id: string;
          updated_at?: string | null;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          org_id?: string;
          thread_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "chat_messages_org_author_fkey";
            columns: ["org_id", "author_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "chat_messages_org_thread_fkey";
            columns: ["org_id", "thread_id"];
            isOneToOne: false;
            referencedRelation: "chat_threads";
            referencedColumns: ["org_id", "id"];
          },
        ];
      };
      chat_participants: {
        Row: {
          joined_at: string;
          last_read_at: string | null;
          thread_id: string;
          user_id: string;
        };
        Insert: {
          joined_at?: string;
          last_read_at?: string | null;
          thread_id: string;
          user_id: string;
        };
        Update: {
          joined_at?: string;
          last_read_at?: string | null;
          thread_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_participants_thread_id_fkey";
            columns: ["thread_id"];
            isOneToOne: false;
            referencedRelation: "chat_threads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chat_participants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["auth_user_id"];
          },
        ];
      };
      chat_threads: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          last_message_at: string | null;
          org_id: string;
          title: string | null;
          type: string;
        };
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          last_message_at?: string | null;
          org_id: string;
          title?: string | null;
          type?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          last_message_at?: string | null;
          org_id?: string;
          title?: string | null;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_threads_org_created_by_fkey";
            columns: ["org_id", "created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "chat_threads_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      notes: {
        Row: {
          body: string;
          color: string;
          created_at: string;
          id: string;
          org_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          body?: string;
          color?: string;
          created_at?: string;
          id?: string;
          org_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string;
          color?: string;
          created_at?: string;
          id?: string;
          org_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notes_org_user_fkey";
            columns: ["org_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          id: string;
          logo_path: string | null;
          name: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          logo_path?: string | null;
          name: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          logo_path?: string | null;
          name?: string;
        };
        Relationships: [];
      };
      team_assignments: {
        Row: {
          created_at: string;
          org_id: string;
          relation: string;
          team_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          org_id: string;
          relation: string;
          team_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          org_id?: string;
          relation?: string;
          team_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_assignments_team_fkey";
            columns: ["org_id", "team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "team_assignments_user_fkey";
            columns: ["org_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      teams: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          org_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          org_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          org_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teams_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      ticket_attachments: {
        Row: {
          created_at: string;
          id: string;
          mime: string | null;
          name: string;
          org_id: string;
          path: string;
          size: number;
          ticket_id: string;
          uploader_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          mime?: string | null;
          name: string;
          org_id: string;
          path: string;
          size: number;
          ticket_id: string;
          uploader_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          mime?: string | null;
          name?: string;
          org_id?: string;
          path?: string;
          size?: number;
          ticket_id?: string;
          uploader_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_attachments_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "ticket_attachments_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets_with_counts";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "ticket_attachments_uploader_fkey";
            columns: ["org_id", "uploader_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      ticket_comment_attachments: {
        Row: {
          comment_id: string;
          created_at: string;
          id: string;
          mime: string | null;
          name: string;
          org_id: string;
          path: string;
          size: number;
          ticket_id: string;
          uploader_id: string;
        };
        Insert: {
          comment_id: string;
          created_at?: string;
          id?: string;
          mime?: string | null;
          name: string;
          org_id: string;
          path: string;
          size: number;
          ticket_id: string;
          uploader_id: string;
        };
        Update: {
          comment_id?: string;
          created_at?: string;
          id?: string;
          mime?: string | null;
          name?: string;
          org_id?: string;
          path?: string;
          size?: number;
          ticket_id?: string;
          uploader_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_comment_attachments_comment_fkey";
            columns: ["org_id", "ticket_id", "comment_id"];
            isOneToOne: false;
            referencedRelation: "ticket_comments";
            referencedColumns: ["org_id", "ticket_id", "id"];
          },
          {
            foreignKeyName: "ticket_comment_attachments_uploader_fkey";
            columns: ["org_id", "uploader_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      ticket_comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          org_id: string;
          ticket_id: string;
          updated_at: string | null;
        };
        Insert: {
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
          org_id: string;
          ticket_id: string;
          updated_at?: string | null;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          org_id?: string;
          ticket_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_comments_author_fkey";
            columns: ["org_id", "author_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "ticket_comments_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "ticket_comments_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets_with_counts";
            referencedColumns: ["org_id", "id"];
          },
        ];
      };
      ticket_events: {
        Row: {
          actor_id: string;
          created_at: string;
          id: string;
          org_id: string;
          payload: Json | null;
          ticket_id: string;
          type: string;
        };
        Insert: {
          actor_id: string;
          created_at?: string;
          id?: string;
          org_id: string;
          payload?: Json | null;
          ticket_id: string;
          type: string;
        };
        Update: {
          actor_id?: string;
          created_at?: string;
          id?: string;
          org_id?: string;
          payload?: Json | null;
          ticket_id?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_events_actor_fkey";
            columns: ["org_id", "actor_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "ticket_events_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "ticket_events_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets_with_counts";
            referencedColumns: ["org_id", "id"];
          },
        ];
      };
      ticket_seen: {
        Row: {
          seen_at: string;
          ticket_id: string;
          user_id: string;
        };
        Insert: {
          seen_at?: string;
          ticket_id: string;
          user_id: string;
        };
        Update: {
          seen_at?: string;
          ticket_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_seen_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ticket_seen_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets_with_counts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ticket_seen_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["auth_user_id"];
          },
        ];
      };
      tickets: {
        Row: {
          assigned_to: string;
          created_at: string;
          created_by: string;
          description: string;
          id: string;
          number: number;
          org_id: string;
          priority: string;
          status: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          assigned_to: string;
          created_at?: string;
          created_by: string;
          description: string;
          id?: string;
          number?: number;
          org_id: string;
          priority?: string;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          assigned_to?: string;
          created_at?: string;
          created_by?: string;
          description?: string;
          id?: string;
          number?: number;
          org_id?: string;
          priority?: string;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tickets_org_assigned_to_fkey";
            columns: ["org_id", "assigned_to"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "tickets_org_created_by_fkey";
            columns: ["org_id", "created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "tickets_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          auth_user_id: string;
          avatar_path: string | null;
          created_at: string;
          description: string | null;
          email: string;
          first_name: string;
          last_name: string;
          last_seen_at: string | null;
          org_id: string;
          role: string;
        };
        Insert: {
          auth_user_id: string;
          avatar_path?: string | null;
          created_at?: string;
          description?: string | null;
          email: string;
          first_name: string;
          last_name: string;
          last_seen_at?: string | null;
          org_id: string;
          role?: string;
        };
        Update: {
          auth_user_id?: string;
          avatar_path?: string | null;
          created_at?: string;
          description?: string | null;
          email?: string;
          first_name?: string;
          last_name?: string;
          last_seen_at?: string | null;
          org_id?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: "users_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      tickets_with_counts: {
        Row: {
          assigned_to: string | null;
          attachment_count: number | null;
          comment_count: number | null;
          created_at: string | null;
          created_by: string | null;
          description: string | null;
          id: string | null;
          number: number | null;
          org_id: string | null;
          priority: string | null;
          status: string | null;
          title: string | null;
          updated_at: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tickets_org_assigned_to_fkey";
            columns: ["org_id", "assigned_to"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "tickets_org_created_by_fkey";
            columns: ["org_id", "created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
          {
            foreignKeyName: "tickets_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      current_org_id: { Args: never; Returns: string };
      is_manager: { Args: never; Returns: boolean };
      is_thread_participant: {
        Args: { p_thread_id: string; p_user_id?: string };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
