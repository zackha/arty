export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      chat_message_attachments: {
        Row: {
          created_at: string;
          id: string;
          message_id: string;
          mime: string | null;
          name: string;
          org_id: string;
          path: string;
          size: number;
          thread_id: string;
          uploader_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          message_id: string;
          mime?: string | null;
          name: string;
          org_id: string;
          path: string;
          size: number;
          thread_id: string;
          uploader_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message_id?: string;
          mime?: string | null;
          name?: string;
          org_id?: string;
          path?: string;
          size?: number;
          thread_id?: string;
          uploader_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_message_attachments_message_fkey";
            columns: ["org_id", "thread_id", "message_id"];
            isOneToOne: false;
            referencedRelation: "chat_messages";
            referencedColumns: ["org_id", "thread_id", "id"];
          },
          {
            foreignKeyName: "chat_message_attachments_thread_fkey";
            columns: ["org_id", "thread_id"];
            isOneToOne: false;
            referencedRelation: "chat_threads";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "chat_message_attachments_uploader_fkey";
            columns: ["org_id", "uploader_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      chat_messages: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          deleted_at: string | null;
          edited_at: string | null;
          id: string;
          org_id: string;
          reactions: Json;
          read_by: Json;
          reply_to_id: string | null;
          thread_id: string;
        };
        Insert: {
          author_id: string;
          body?: string;
          created_at?: string;
          deleted_at?: string | null;
          edited_at?: string | null;
          id?: string;
          org_id: string;
          reactions?: Json;
          read_by?: Json;
          reply_to_id?: string | null;
          thread_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          deleted_at?: string | null;
          edited_at?: string | null;
          id?: string;
          org_id?: string;
          reactions?: Json;
          read_by?: Json;
          reply_to_id?: string | null;
          thread_id?: string;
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
          {
            foreignKeyName: "chat_messages_reply_fkey";
            columns: ["org_id", "thread_id", "reply_to_id"];
            isOneToOne: false;
            referencedRelation: "chat_messages";
            referencedColumns: ["org_id", "thread_id", "id"];
          },
        ];
      };
      chat_participants: {
        Row: {
          joined_at: string;
          last_read_at: string | null;
          org_id: string;
          thread_id: string;
          user_id: string;
        };
        Insert: {
          joined_at?: string;
          last_read_at?: string | null;
          org_id: string;
          thread_id: string;
          user_id: string;
        };
        Update: {
          joined_at?: string;
          last_read_at?: string | null;
          org_id?: string;
          thread_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_participants_org_thread_fkey";
            columns: ["org_id", "thread_id"];
            isOneToOne: false;
            referencedRelation: "chat_threads";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "chat_participants_org_user_fkey";
            columns: ["org_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      chat_threads: {
        Row: {
          created_at: string;
          created_by: string;
          icon_path: string | null;
          id: string;
          last_message_at: string | null;
          last_message_id: string | null;
          org_id: string;
          title: string | null;
        };
        Insert: {
          created_at?: string;
          created_by: string;
          icon_path?: string | null;
          id?: string;
          last_message_at?: string | null;
          last_message_id?: string | null;
          org_id: string;
          title?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          icon_path?: string | null;
          id?: string;
          last_message_at?: string | null;
          last_message_id?: string | null;
          org_id?: string;
          title?: string | null;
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
          ai_brief_enabled: boolean;
          created_at: string;
          id: string;
          inbound_email_token: string | null;
          inbound_token_user_id: string | null;
          logo_path: string | null;
          name: string;
          paddle_customer_id: string | null;
          paddle_next_billed_at: string | null;
          paddle_plan: string | null;
          paddle_price_id: string | null;
          paddle_seats: number | null;
          paddle_subscription_id: string | null;
          paddle_subscription_status: string | null;
        };
        Insert: {
          ai_brief_enabled?: boolean;
          created_at?: string;
          id?: string;
          inbound_email_token?: string | null;
          inbound_token_user_id?: string | null;
          logo_path?: string | null;
          name: string;
          paddle_customer_id?: string | null;
          paddle_next_billed_at?: string | null;
          paddle_plan?: string | null;
          paddle_price_id?: string | null;
          paddle_seats?: number | null;
          paddle_subscription_id?: string | null;
          paddle_subscription_status?: string | null;
        };
        Update: {
          ai_brief_enabled?: boolean;
          created_at?: string;
          id?: string;
          inbound_email_token?: string | null;
          inbound_token_user_id?: string | null;
          logo_path?: string | null;
          name?: string;
          paddle_customer_id?: string | null;
          paddle_next_billed_at?: string | null;
          paddle_plan?: string | null;
          paddle_price_id?: string | null;
          paddle_seats?: number | null;
          paddle_subscription_id?: string | null;
          paddle_subscription_status?: string | null;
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
          is_default: boolean;
          name: string;
          org_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_default?: boolean;
          name: string;
          org_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_default?: boolean;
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
            foreignKeyName: "ticket_attachments_uploader_fkey";
            columns: ["org_id", "uploader_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      ticket_briefs: {
        Row: {
          attempts: number;
          brief: Json | null;
          claimed_at: string | null;
          error: string | null;
          model: string | null;
          org_id: string;
          prompt_version: number | null;
          source_at: string | null;
          stale_at: string | null;
          stale_since: string | null;
          ticket_id: string;
          updated_at: string;
        };
        Insert: {
          attempts?: number;
          brief?: Json | null;
          claimed_at?: string | null;
          error?: string | null;
          model?: string | null;
          org_id: string;
          prompt_version?: number | null;
          source_at?: string | null;
          stale_at?: string | null;
          stale_since?: string | null;
          ticket_id: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          brief?: Json | null;
          claimed_at?: string | null;
          error?: string | null;
          model?: string | null;
          org_id?: string;
          prompt_version?: number | null;
          source_at?: string | null;
          stale_at?: string | null;
          stale_since?: string | null;
          ticket_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_briefs_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["org_id", "id"];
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
        ];
      };
      ticket_mentions: {
        Row: {
          comment_id: string | null;
          created_at: string;
          id: string;
          org_id: string;
          ticket_id: string;
          user_id: string;
        };
        Insert: {
          comment_id?: string | null;
          created_at?: string;
          id?: string;
          org_id: string;
          ticket_id: string;
          user_id: string;
        };
        Update: {
          comment_id?: string | null;
          created_at?: string;
          id?: string;
          org_id?: string;
          ticket_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_mentions_comment_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "ticket_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ticket_mentions_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "ticket_mentions_user_fkey";
            columns: ["org_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      ticket_reactions: {
        Row: {
          comment_id: string | null;
          created_at: string;
          id: string;
          org_id: string;
          reaction: string;
          ticket_id: string;
          user_id: string;
        };
        Insert: {
          comment_id?: string | null;
          created_at?: string;
          id?: string;
          org_id: string;
          reaction: string;
          ticket_id: string;
          user_id: string;
        };
        Update: {
          comment_id?: string | null;
          created_at?: string;
          id?: string;
          org_id?: string;
          reaction?: string;
          ticket_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_reactions_comment_fkey";
            columns: ["org_id", "ticket_id", "comment_id"];
            isOneToOne: false;
            referencedRelation: "ticket_comments";
            referencedColumns: ["org_id", "ticket_id", "id"];
          },
          {
            foreignKeyName: "ticket_reactions_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "ticket_reactions_user_fkey";
            columns: ["org_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      ticket_views: {
        Row: {
          org_id: string;
          ticket_id: string;
          user_id: string;
          viewed_at: string;
        };
        Insert: {
          org_id: string;
          ticket_id: string;
          user_id: string;
          viewed_at?: string;
        };
        Update: {
          org_id?: string;
          ticket_id?: string;
          user_id?: string;
          viewed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ticket_views_org_ticket_fkey";
            columns: ["org_id", "ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["org_id", "id"];
          },
          {
            foreignKeyName: "ticket_views_org_user_fkey";
            columns: ["org_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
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
          number: number;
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
      user_devices: {
        Row: {
          app_version: string | null;
          brand: string | null;
          created_at: string;
          id: string;
          install_id: string;
          last_seen_at: string;
          model: string | null;
          org_id: string;
          os_version: string | null;
          platform: string;
          push_token: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          app_version?: string | null;
          brand?: string | null;
          created_at?: string;
          id?: string;
          install_id: string;
          last_seen_at?: string;
          model?: string | null;
          org_id: string;
          os_version?: string | null;
          platform: string;
          push_token?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          app_version?: string | null;
          brand?: string | null;
          created_at?: string;
          id?: string;
          install_id?: string;
          last_seen_at?: string;
          model?: string | null;
          org_id?: string;
          os_version?: string | null;
          platform?: string;
          push_token?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_devices_org_user_fkey";
            columns: ["org_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["org_id", "auth_user_id"];
          },
        ];
      };
      users: {
        Row: {
          assigned_ticket_notifications: boolean;
          auth_user_id: string;
          avatar_path: string | null;
          brief_email_notifications: boolean;
          brief_email_sent_on: string | null;
          created_at: string;
          deactivated_at: string | null;
          description: string | null;
          email: string;
          first_name: string;
          last_name: string;
          last_seen_at: string | null;
          mention_notifications: boolean;
          org_id: string;
          role: string;
          supervised_team_notifications: Json;
        };
        Insert: {
          assigned_ticket_notifications?: boolean;
          auth_user_id: string;
          avatar_path?: string | null;
          brief_email_notifications?: boolean;
          brief_email_sent_on?: string | null;
          created_at?: string;
          deactivated_at?: string | null;
          description?: string | null;
          email: string;
          first_name: string;
          last_name: string;
          last_seen_at?: string | null;
          mention_notifications?: boolean;
          org_id: string;
          role?: string;
          supervised_team_notifications?: Json;
        };
        Update: {
          assigned_ticket_notifications?: boolean;
          auth_user_id?: string;
          avatar_path?: string | null;
          brief_email_notifications?: boolean;
          brief_email_sent_on?: string | null;
          created_at?: string;
          deactivated_at?: string | null;
          description?: string | null;
          email?: string;
          first_name?: string;
          last_name?: string;
          last_seen_at?: string | null;
          mention_notifications?: boolean;
          org_id?: string;
          role?: string;
          supervised_team_notifications?: Json;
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
      [_ in never]: never;
    };
    Functions: {
      add_chat_participant: {
        Args: { p_thread_id: string; p_user_id: string };
        Returns: undefined;
      };
      add_ticket_attachments: {
        Args: { p_attachments: Json; p_ticket_id: string };
        Returns: {
          created_at: string;
          id: string;
          mime: string;
          name: string;
          path: string;
          size: number;
          uploader_id: string;
        }[];
      };
      add_ticket_comment_attachments: {
        Args: { p_attachments: Json; p_comment_id: string; p_ticket_id: string };
        Returns: {
          id: string;
          mime: string;
          name: string;
          path: string;
          size: number;
        }[];
      };
      brief_email_input: { Args: { p_user: string }; Returns: Json };
      can_access_ticket: { Args: { p_ticket_id: string }; Returns: boolean };
      can_join_screen_channel: { Args: { p_topic: string }; Returns: boolean };
      claim_brief_emails: {
        Args: { p_limit: number; p_today: string };
        Returns: {
          auth_user_id: string;
          email: string;
        }[];
      };
      claim_stale_ticket_briefs: {
        Args: { p_limit: number; p_prompt_version: number };
        Returns: {
          attempts: number;
          brief: Json | null;
          claimed_at: string | null;
          error: string | null;
          model: string | null;
          org_id: string;
          prompt_version: number | null;
          source_at: string | null;
          stale_at: string | null;
          stale_since: string | null;
          ticket_id: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "ticket_briefs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      create_chat_thread: {
        Args: { p_participant_ids: string[]; p_title?: string };
        Returns: {
          reused: boolean;
          thread_id: string;
        }[];
      };
      create_note: {
        Args: { p_body: string; p_color?: string };
        Returns: {
          body: string;
          color: string;
          id: string;
          updated_at: string;
        }[];
      };
      create_team: {
        Args: {
          p_member_ids?: string[];
          p_name: string;
          p_supervisor_ids?: string[];
        };
        Returns: string;
      };
      create_ticket: {
        Args: {
          p_assigned_to: string;
          p_description: string;
          p_priority?: string;
          p_title: string;
        };
        Returns: {
          assigned_to: string;
          description: string;
          id: string;
          number: number;
          priority: string;
          status: string;
          title: string;
        }[];
      };
      create_ticket_comment: {
        Args: { p_body: string; p_ticket_id: string };
        Returns: string;
      };
      create_ticket_inbound: {
        Args: {
          p_description: string;
          p_from_email: string;
          p_title: string;
          p_to_email: string;
          p_token: string;
        };
        Returns: string;
      };
      deactivate_org_user: {
        Args: { p_reassign_to: string; p_user_id: string };
        Returns: {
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
        }[];
        SetofOptions: {
          from: "*";
          to: "tickets";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      delete_chat_message: {
        Args: { p_message_id: string; p_thread_id: string };
        Returns: {
          attachment_paths: string[];
        }[];
      };
      delete_chat_thread: {
        Args: { p_thread_id: string };
        Returns: {
          attachment_paths: string[];
          icon_path: string;
        }[];
      };
      delete_note: { Args: { p_id: string }; Returns: undefined };
      delete_team: { Args: { p_team_id: string }; Returns: undefined };
      delete_ticket: {
        Args: { p_ticket_id: string };
        Returns: {
          storage_path: string;
        }[];
      };
      delete_ticket_attachment: {
        Args: { p_attachment_id: string; p_ticket_id: string };
        Returns: {
          storage_path: string;
        }[];
      };
      delete_ticket_comment: {
        Args: { p_comment_id: string; p_ticket_id: string };
        Returns: {
          storage_path: string;
        }[];
      };
      delete_ticket_comment_attachment: {
        Args: {
          p_attachment_id: string;
          p_comment_id: string;
          p_ticket_id: string;
        };
        Returns: {
          storage_path: string;
        }[];
      };
      get_current_org_id: { Args: never; Returns: string };
      get_me: {
        Args: never;
        Returns: {
          assigned_ticket_notifications: boolean;
          auth_user_id: string;
          avatar_path: string;
          brief_email_notifications: boolean;
          description: string;
          email: string;
          first_name: string;
          last_name: string;
          last_seen_at: string;
          mention_notifications: boolean;
          org_id: string;
          organization: Json;
          role: string;
          supervised_team_notifications: Json;
        }[];
      };
      get_ticket: {
        Args: { p_ticket_id: string };
        Returns: {
          assigned_to: string;
          attachments: Json;
          comment_attachments: Json;
          comments: Json;
          created_at: string;
          created_by: string;
          description: string;
          events: Json;
          id: string;
          number: number;
          priority: string;
          reactions: Json;
          status: string;
          title: string;
          updated_at: string;
          views: Json;
        }[];
      };
      get_workspace: {
        Args: never;
        Returns: {
          organization: Json;
          users: Json;
        }[];
      };
      is_current_user_manager: { Args: never; Returns: boolean };
      is_thread_participant: {
        Args: { p_thread_id: string; p_user_id?: string };
        Returns: boolean;
      };
      list_chat_messages: {
        Args: { p_thread_id: string };
        Returns: {
          attachments: Json;
          author_id: string;
          body: string;
          created_at: string;
          deleted_at: string;
          edited_at: string;
          id: string;
          reactions: Json;
          read_by: Json;
          reply_to_id: string;
        }[];
      };
      list_notes: {
        Args: never;
        Returns: {
          body: string;
          color: string;
          id: string;
          updated_at: string;
        }[];
      };
      list_teams: {
        Args: never;
        Returns: {
          created_at: string;
          id: string;
          is_default: boolean;
          members: Json;
          name: string;
          supervisors: Json;
        }[];
      };
      list_threads: {
        Args: never;
        Returns: {
          created_at: string;
          created_by: string;
          display_title: string;
          icon_path: string;
          id: string;
          last_message_at: string;
          last_message_body: string;
          participant_user_ids: string[];
          title: string;
          unread_count: number;
        }[];
      };
      list_tickets: {
        Args: {
          p_assignee_ids?: string[];
          p_closed_after_id?: string;
          p_closed_after_updated_at?: string;
          p_closed_limit?: number;
          p_creator_ids?: string[];
          p_keep_ids?: string[];
          p_number?: number;
          p_priorities?: string[];
          p_search?: string;
          p_statuses?: string[];
          p_team_ids?: string[];
          p_unread?: boolean;
        };
        Returns: {
          assigned_to: string;
          assigned_to_user: Json;
          created_at: string;
          created_by: string;
          created_by_user: Json;
          description: string;
          group_total: number;
          id: string;
          is_unread: boolean;
          last_event: Json;
          my_viewed_at: string;
          number: number;
          priority: string;
          sort_group: number;
          status: string;
          title: string;
          updated_at: string;
        }[];
      };
      mark_chat_thread_read: {
        Args: { p_thread_id: string };
        Returns: undefined;
      };
      queue_org_ticket_briefs: {
        Args: { p_org_id: string };
        Returns: undefined;
      };
      reactivate_org_user: { Args: { p_user_id: string }; Returns: undefined };
      register_device: {
        Args: {
          p_app_version?: string;
          p_brand?: string;
          p_install_id: string;
          p_model?: string;
          p_os_version?: string;
          p_platform: string;
          p_push_token?: string;
        };
        Returns: undefined;
      };
      remove_chat_participant: {
        Args: { p_thread_id: string; p_user_id: string };
        Returns: {
          attachment_paths: string[];
          icon_path: string;
          thread_deleted: boolean;
        }[];
      };
      remove_team_assignment: {
        Args: { p_relation: string; p_team_id: string; p_user_id: string };
        Returns: undefined;
      };
      send_chat_message: {
        Args: {
          p_attachments?: Json;
          p_body?: string;
          p_id?: string;
          p_reply_to_id?: string;
          p_thread_id: string;
        };
        Returns: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          reactions: Json;
          read_by: Json;
          reply_to_id: string;
        }[];
      };
      set_chat_reaction: {
        Args: { p_message_id: string; p_reaction?: string; p_thread_id: string };
        Returns: undefined;
      };
      set_ticket_reaction: {
        Args: {
          p_comment_id?: string;
          p_on: boolean;
          p_reaction: string;
          p_ticket_id: string;
        };
        Returns: undefined;
      };
      show_limit: { Args: never; Returns: number };
      show_trgm: { Args: { "": string }; Returns: string[] };
      sign_out_device: { Args: { p_install_id: string }; Returns: undefined };
      supervised_user_ids: { Args: never; Returns: string[] };
      ticket_activity: {
        Args: { p_created_by: string; p_ticket_id: string };
        Returns: {
          is_unread: boolean;
          last_event: Json;
          my_viewed_at: string;
        }[];
      };
      touch_last_seen: { Args: never; Returns: undefined };
      update_chat_message: {
        Args: { p_body: string; p_message_id: string; p_thread_id: string };
        Returns: {
          author_id: string;
          body: string;
          created_at: string;
          edited_at: string;
          id: string;
          read_by: Json;
        }[];
      };
      update_me: {
        Args: {
          p_avatar_path?: string;
          p_description?: string;
          p_first_name: string;
          p_last_name: string;
        };
        Returns: undefined;
      };
      update_note: {
        Args: { p_body?: string; p_color?: string; p_id: string };
        Returns: {
          body: string;
          color: string;
          id: string;
          updated_at: string;
        }[];
      };
      update_notifications: {
        Args: {
          p_assigned_ticket_notifications: boolean;
          p_brief_email_notifications?: boolean;
          p_mention_notifications: boolean;
          p_supervised_team_notifications: Json;
        };
        Returns: undefined;
      };
      update_organization: {
        Args: { p_logo_path?: string; p_name: string };
        Returns: undefined;
      };
      update_team: {
        Args: { p_name: string; p_team_id: string };
        Returns: undefined;
      };
      update_ticket: {
        Args: {
          p_assigned_to?: string;
          p_description?: string;
          p_priority?: string;
          p_status?: string;
          p_ticket_id: string;
          p_title?: string;
        };
        Returns: {
          created_by: string;
          event_types: string[];
          old_assigned_to: string;
          old_description: string;
          old_priority: string;
          old_status: string;
          old_title: string;
          ticket_number: number;
        }[];
      };
      update_ticket_comment: {
        Args: { p_body: string; p_comment_id: string; p_ticket_id: string };
        Returns: undefined;
      };
      upsert_team_assignment: {
        Args: { p_relation: string; p_team_id: string; p_user_id: string };
        Returns: undefined;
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
