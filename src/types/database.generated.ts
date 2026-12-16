export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.5';
  };

  public: {
    Tables: {
      assignments: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          due_at: string | null;
          id: string;
          mode: string;
          note: string | null;
          opponent: string | null;
          scenario_ids: string[];
          team_id: string;
          tendencies: string[];
          title: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          due_at?: string | null;
          id?: string;
          mode?: string;
          note?: string | null;
          opponent?: string | null;
          scenario_ids: string[];
          team_id: string;
          tendencies?: string[];
          title: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          due_at?: string | null;
          id?: string;
          mode?: string;
          note?: string | null;
          opponent?: string | null;
          scenario_ids?: string[];
          team_id?: string;
          tendencies?: string[];
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assignments_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assignments_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      attempts: {
        Row: {
          answered_at: string;
          assignment_id: string | null;
          category: string;
          choice_id: string | null;
          client_id: string;
          created_at: string;
          id: string;
          mode: string;
          quality: Database['public']['Enums']['answer_quality'];
          response_ms: number | null;
          scenario_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answered_at: string;
          assignment_id?: string | null;
          category: string;
          choice_id?: string | null;
          client_id: string;
          created_at?: string;
          id?: string;
          mode?: string;
          quality: Database['public']['Enums']['answer_quality'];
          response_ms?: number | null;
          scenario_id: string;
          user_id: string;
        };
        Update: {
          answered_at?: string;
          assignment_id?: string | null;
          category?: string;
          choice_id?: string | null;
          client_id?: string;
          created_at?: string;
          id?: string;
          mode?: string;
          quality?: Database['public']['Enums']['answer_quality'];
          response_ms?: number | null;
          scenario_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'attempts_assignment_id_fkey';
            columns: ['assignment_id'];
            isOneToOne: false;
            referencedRelation: 'assignments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attempts_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      billing_customers: {
        Row: {
          created_at: string;
          owner_key: string;
          stripe_customer_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          owner_key: string;
          stripe_customer_id: string;
        };
        Update: {
          created_at?: string;
          owner_key?: string;
          stripe_customer_id?: string;
        };
        Relationships: [];
      };
      drill_sessions: {
        Row: {
          best_streak: number;
          created_at: string;
          current_streak: number;
          id: string;
          scenarios_mastered: number;
          total_attempts: number;
          total_correct: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          best_streak?: number;
          created_at?: string;
          current_streak?: number;
          id?: string;
          scenarios_mastered?: number;
          total_attempts?: number;
          total_correct?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          best_streak?: number;
          created_at?: string;
          current_streak?: number;
          id?: string;
          scenarios_mastered?: number;
          total_attempts?: number;
          total_correct?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'drill_sessions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string | null;
          expires_at: string;
          id: string;
          invited_by: string;
          organization_id: string;
          revoked_at: string | null;
          role: Database['public']['Enums']['club_role'];
          team_id: string | null;
          token: string;
          use_count: number;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string | null;
          expires_at?: string;
          id?: string;
          invited_by: string;
          organization_id: string;
          revoked_at?: string | null;
          role: Database['public']['Enums']['club_role'];
          team_id?: string | null;
          token: string;
          use_count?: number;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string | null;
          expires_at?: string;
          id?: string;
          invited_by?: string;
          organization_id?: string;
          revoked_at?: string | null;
          role?: Database['public']['Enums']['club_role'];
          team_id?: string | null;
          token?: string;
          use_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'invites_accepted_by_fkey';
            columns: ['accepted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      organization_members: {
        Row: {
          joined_at: string;
          organization_id: string;
          role: Database['public']['Enums']['club_role'];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          joined_at?: string;
          organization_id: string;
          role?: Database['public']['Enums']['club_role'];
          user_id: string;
        };
        Update: {
          joined_at?: string;
          organization_id?: string;
          role?: Database['public']['Enums']['club_role'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organization_members_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'organization_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          owner_id: string;
          sport: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          owner_id: string;
          sport?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          sport?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organizations_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      parent_link_codes: {
        Row: {
          child_id: string;
          code: string;
          created_at: string;
          expires_at: string;
        };
        ComputedFields: never;
        Insert: {
          child_id: string;
          code: string;
          created_at?: string;
          expires_at: string;
        };
        Update: {
          child_id?: string;
          code?: string;
          created_at?: string;
          expires_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'parent_link_codes_child_id_fkey';
            columns: ['child_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      parent_link_tries: {
        Row: {
          id: number;
          tried_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          tried_at?: string;
          user_id: string;
        };
        Update: {
          id?: never;
          tried_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'parent_link_tries_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      parent_links: {
        Row: {
          child_id: string;
          created_at: string;
          parent_id: string;
        };
        ComputedFields: never;
        Insert: {
          child_id: string;
          created_at?: string;
          parent_id: string;
        };
        Update: {
          child_id?: string;
          created_at?: string;
          parent_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'parent_links_child_id_fkey';
            columns: ['child_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'parent_links_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      practice_plans: {
        Row: {
          archived_at: string | null;
          blocks: NonNullable<Json>;
          created_at: string;
          created_by: string | null;
          duration_min: number;
          focus: string[];
          followup_assignment_id: string | null;
          id: string;
          note: string | null;
          practice_date: string | null;
          source: string;
          status: string;
          team_id: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          blocks?: NonNullable<Json>;
          created_at?: string;
          created_by?: string | null;
          duration_min: number;
          focus?: string[];
          followup_assignment_id?: string | null;
          id?: string;
          note?: string | null;
          practice_date?: string | null;
          source?: string;
          status?: string;
          team_id: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          blocks?: NonNullable<Json>;
          created_at?: string;
          created_by?: string | null;
          duration_min?: number;
          focus?: string[];
          followup_assignment_id?: string | null;
          id?: string;
          note?: string | null;
          practice_date?: string | null;
          source?: string;
          status?: string;
          team_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'practice_plans_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'practice_plans_followup_assignment_id_fkey';
            columns: ['followup_assignment_id'];
            isOneToOne: false;
            referencedRelation: 'assignments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'practice_plans_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          email: string;
          id: string;
          is_premium: boolean;
          onboarding_completed: boolean;
          organization: string | null;
          role: Database['public']['Enums']['user_role'] | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          email: string;
          id: string;
          is_premium?: boolean;
          onboarding_completed?: boolean;
          organization?: string | null;
          role?: Database['public']['Enums']['user_role'] | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          email?: string;
          id?: string;
          is_premium?: boolean;
          onboarding_completed?: boolean;
          organization?: string | null;
          role?: Database['public']['Enums']['user_role'] | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      scenario_progress: {
        Row: {
          correct: number;
          created_at: string;
          ease: number;
          id: string;
          incorrect: number;
          interval_days: number;
          last_answer: Database['public']['Enums']['answer_quality'] | null;
          last_shown: string | null;
          next_due: string;
          partial: number;
          repetitions: number;
          scenario_id: string;
          session_id: string;
          timeouts: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          correct?: number;
          created_at?: string;
          ease?: number;
          id?: string;
          incorrect?: number;
          interval_days?: number;
          last_answer?: Database['public']['Enums']['answer_quality'] | null;
          last_shown?: string | null;
          next_due?: string;
          partial?: number;
          repetitions?: number;
          scenario_id: string;
          session_id: string;
          timeouts?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          correct?: number;
          created_at?: string;
          ease?: number;
          id?: string;
          incorrect?: number;
          interval_days?: number;
          last_answer?: Database['public']['Enums']['answer_quality'] | null;
          last_shown?: string | null;
          next_due?: string;
          partial?: number;
          repetitions?: number;
          scenario_id?: string;
          session_id?: string;
          timeouts?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'scenario_progress_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'drill_sessions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scenario_progress_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean;
          current_period_end: string | null;
          organization_id: string | null;
          plan: string;
          status: string;
          stripe_customer_id: string;
          stripe_subscription_id: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cancel_at_period_end?: boolean;
          current_period_end?: string | null;
          organization_id?: string | null;
          plan: string;
          status: string;
          stripe_customer_id: string;
          stripe_subscription_id: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          cancel_at_period_end?: boolean;
          current_period_end?: string | null;
          organization_id?: string | null;
          plan?: string;
          status?: string;
          stripe_customer_id?: string;
          stripe_subscription_id?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'subscriptions_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'subscriptions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      team_join_requests: {
        Row: {
          id: string;
          requested_at: string;
          responded_at: string | null;
          status: string;
          team_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          requested_at?: string;
          responded_at?: string | null;
          status?: string;
          team_id: string;
          user_id: string;
        };
        Update: {
          id?: string;
          requested_at?: string;
          responded_at?: string | null;
          status?: string;
          team_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'team_join_requests_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_join_requests_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      team_members: {
        Row: {
          id: string;
          joined_at: string;
          role: Database['public']['Enums']['team_role'];
          team_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          joined_at?: string;
          role?: Database['public']['Enums']['team_role'];
          team_id: string;
          user_id: string;
        };
        Update: {
          id?: string;
          joined_at?: string;
          role?: Database['public']['Enums']['team_role'];
          team_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'team_members_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      teams: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          id: string;
          level: string | null;
          max_members: number;
          name: string;
          organization_id: string | null;
          owner_id: string;
          require_approval: boolean;
          season: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          level?: string | null;
          max_members?: number;
          name: string;
          organization_id?: string | null;
          owner_id: string;
          require_approval?: boolean;
          season?: string | null;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          level?: string | null;
          max_members?: number;
          name?: string;
          organization_id?: string | null;
          owner_id?: string;
          require_approval?: boolean;
          season?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'teams_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'teams_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      leaderboard_stats: {
        Row: {
          accuracy_pct: number | null;
          best_streak: number;
          display_name: string | null;
          scenarios_mastered: number;
          total_attempts: number;
          user_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'drill_sessions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      team_leaderboard_stats: {
        Row: {
          accuracy_pct: number | null;
          best_streak: number;
          display_name: string | null;
          joined_at: string;
          role: Database['public']['Enums']['team_role'];
          scenarios_mastered: number;
          team_id: string;
          total_attempts: number;
          user_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'drill_sessions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_members_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      accept_invite: { Args: { p_token: string }; Returns: Json };
      admin_list_teams: {
        Args: Record<PropertyKey, never>;
        Returns: {
          code: string;
          created_at: string;
          id: string;
          member_count: number;
          name: string;
          owner_id: string;
          owner_name: string;
          require_approval: boolean;
        }[];
      };
      admin_list_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          is_premium: boolean;
          onboarding_completed: boolean;
          role: Database['public']['Enums']['user_role'];
        }[];
      };
      admin_set_user_premium: {
        Args: { p_is_premium: boolean; p_user_id: string };
        Returns: undefined;
      };
      admin_set_user_role: {
        Args: { p_role: Database['public']['Enums']['user_role']; p_user_id: string };
        Returns: undefined;
      };
      archive_assignment: { Args: { p_assignment_id: string }; Returns: undefined };
      archive_practice_plan: { Args: { p_plan_id: string }; Returns: undefined };
      create_assignment: {
        Args: {
          p_due_at?: string;
          p_mode: string;
          p_note?: string;
          p_opponent?: string;
          p_scenario_ids: string[];
          p_team_id: string;
          p_tendencies?: string[];
          p_title: string;
        };
        Returns: string;
      };
      create_club: { Args: { p_name: string; p_sport?: string }; Returns: string };
      create_club_team: {
        Args: { p_level?: string; p_name: string; p_org_id: string; p_season?: string };
        Returns: string;
      };
      create_invite: {
        Args: {
          p_email?: string;
          p_org_id: string;
          p_role: Database['public']['Enums']['club_role'];
          p_team_id: string;
        };
        Returns: {
          expires_at: string;
          invite_id: string;
          token: string;
        }[];
      };
      create_parent_code: {
        Args: Record<PropertyKey, never>;
        Returns: {
          code: string;
          expires_at: string;
        }[];
      };
      generate_team_code: { Args: Record<PropertyKey, never>; Returns: string };
      get_assignment_results: {
        Args: { p_assignment_id: string };
        Returns: {
          answered: number;
          bad: number;
          best: number;
          display_name: string;
          last_answered_at: string;
          ok: number;
          timeouts: number;
          total: number;
          user_id: string;
        }[];
      };
      get_child_assignments: {
        Args: { p_child_id: string };
        Returns: {
          answered_ids: string[];
          best: number;
          created_at: string;
          due_at: string;
          id: string;
          mode: string;
          scenario_ids: string[];
          team_name: string;
          title: string;
        }[];
      };
      get_child_category_stats: {
        Args: { p_child_id: string; p_days?: number };
        Returns: {
          answers: number;
          bad: number;
          best: number;
          category: string;
          ok: number;
          timeouts: number;
        }[];
      };
      get_club_members: {
        Args: { p_org_id: string };
        Returns: {
          display_name: string;
          email: string;
          joined_at: string;
          role: Database['public']['Enums']['club_role'];
          team_names: string;
          user_id: string;
        }[];
      };
      get_club_teams: {
        Args: { p_org_id: string };
        Returns: {
          coach_names: string;
          level: string;
          my_team_role: Database['public']['Enums']['team_role'];
          player_count: number;
          season: string;
          team_code: string;
          team_id: string;
          team_name: string;
        }[];
      };
      get_invite: { Args: { p_token: string }; Returns: Json };
      get_my_assignments: {
        Args: Record<PropertyKey, never>;
        Returns: {
          answered_ids: string[];
          best: number;
          created_at: string;
          due_at: string;
          id: string;
          mode: string;
          note: string;
          opponent: string;
          scenario_ids: string[];
          team_id: string;
          team_name: string;
          tendencies: string[];
          title: string;
        }[];
      };
      get_my_billing: {
        Args: Record<PropertyKey, never>;
        Returns: {
          cancel_at_period_end: boolean;
          club_name: string;
          current_period_end: string;
          organization_id: string;
          plan: string;
          status: string;
        }[];
      };
      get_my_children: {
        Args: Record<PropertyKey, never>;
        Returns: {
          answers_7d: number;
          best_7d: number;
          child_id: string;
          display_name: string;
          last_answered_at: string;
          linked_at: string;
        }[];
      };
      get_my_clubs: {
        Args: Record<PropertyKey, never>;
        Returns: {
          club_id: string;
          club_name: string;
          member_count: number;
          my_role: Database['public']['Enums']['club_role'];
          sport: string;
          team_count: number;
        }[];
      };
      get_my_parents: {
        Args: Record<PropertyKey, never>;
        Returns: {
          display_name: string;
          linked_at: string;
          parent_id: string;
        }[];
      };
      get_my_plan: {
        Args: Record<PropertyKey, never>;
        Returns: {
          club_plan: boolean;
          coach_plan: boolean;
          via: string;
        }[];
      };
      get_my_players: {
        Args: Record<PropertyKey, never>;
        Returns: {
          accuracy_pct: number;
          display_name: string;
          player_id: string;
          scenarios_mastered: number;
          team_name: string;
          total_attempts: number;
        }[];
      };
      get_my_teams: {
        Args: Record<PropertyKey, never>;
        Returns: {
          member_count: number;
          owner_name: string;
          team_code: string;
          team_id: string;
          team_name: string;
          user_role: Database['public']['Enums']['team_role'];
        }[];
      };
      get_player_answers: {
        Args: { p_limit?: number; p_team_id: string; p_user_id: string };
        Returns: {
          answered_at: string;
          category: string;
          id: string;
          quality: Database['public']['Enums']['answer_quality'];
          response_ms: number;
          scenario_id: string;
        }[];
      };
      get_practice_plan: {
        Args: { p_plan_id: string };
        Returns: {
          blocks: Json;
          created_at: string;
          created_by_name: string;
          duration_min: number;
          focus: string[];
          followup_assignment_id: string;
          id: string;
          note: string;
          practice_date: string;
          source: string;
          status: string;
          team_id: string;
          team_name: string;
          title: string;
          updated_at: string;
        }[];
      };
      get_team_answer_summary: {
        Args: { p_days?: number; p_team_id: string };
        Returns: {
          answers: number;
          avg_response_ms: number;
          bad: number;
          best: number;
          display_name: string;
          last_answered_at: string;
          ok: number;
          team_role: Database['public']['Enums']['team_role'];
          timeouts: number;
          user_id: string;
        }[];
      };
      get_team_assignments: {
        Args: { p_team_id: string };
        Returns: {
          created_at: string;
          due_at: string;
          id: string;
          mode: string;
          note: string;
          opponent: string;
          players: number;
          players_finished: number;
          players_started: number;
          scenario_ids: string[];
          tendencies: string[];
          title: string;
        }[];
      };
      get_team_category_stats: {
        Args: { p_days?: number; p_team_id: string };
        Returns: {
          answers: number;
          bad: number;
          best: number;
          category: string;
          ok: number;
          timeouts: number;
          user_id: string;
        }[];
      };
      get_team_join_requests: {
        Args: { p_team_id: string };
        Returns: {
          display_name: string;
          email: string;
          id: string;
          requested_at: string;
          responded_at: string;
          status: string;
          team_id: string;
          user_id: string;
        }[];
      };
      get_team_leaderboard: {
        Args: { p_team_id: string };
        Returns: {
          accuracy_pct: number | null;
          best_streak: number;
          display_name: string | null;
          joined_at: string;
          role: Database['public']['Enums']['team_role'];
          scenarios_mastered: number;
          team_id: string;
          total_attempts: number;
          user_id: string;
        }[];
        SetofOptions: {
          from: '*';
          to: 'team_leaderboard_stats';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_team_plan_inputs: {
        Args: { p_days?: number; p_team_id: string };
        Returns: {
          answers: number;
          bad: number;
          best: number;
          category: string;
          field_position: string;
          ok: number;
          players: number;
          players_missed: number;
          scenario_id: string;
          timeouts: number;
          weight: number;
          weighted_miss: number;
        }[];
      };
      get_team_practice_plans: {
        Args: { p_team_id: string };
        Returns: {
          block_count: number;
          created_at: string;
          created_by_name: string;
          duration_min: number;
          focus: string[];
          followup_assignment_id: string;
          id: string;
          practice_date: string;
          source: string;
          status: string;
          title: string;
          updated_at: string;
        }[];
      };
      get_team_roster: {
        Args: { p_team_id: string };
        Returns: {
          display_name: string;
          email: string;
          id: string;
          joined_at: string;
          role: Database['public']['Enums']['team_role'];
          team_id: string;
          user_id: string;
        }[];
      };
      join_team_by_code: { Args: { p_code: string }; Returns: Json };
      link_child: {
        Args: { p_code: string };
        Returns: {
          child_id: string;
          display_name: string;
        }[];
      };
      list_club_invites: {
        Args: { p_org_id: string };
        Returns: {
          created_at: string;
          email: string;
          expires_at: string;
          invite_id: string;
          invited_by_name: string;
          role: Database['public']['Enums']['club_role'];
          team_id: string;
          team_name: string;
          token: string;
          use_count: number;
        }[];
      };
      record_answers: {
        Args: { p_answers: Json };
        Returns: {
          client_id: string;
          quality: Database['public']['Enums']['answer_quality'];
          status: string;
        }[];
      };
      refresh_leaderboard: { Args: Record<PropertyKey, never>; Returns: undefined };
      refresh_team_leaderboard: { Args: Record<PropertyKey, never>; Returns: undefined };
      remove_club_member: { Args: { p_org_id: string; p_user_id: string }; Returns: undefined };
      remove_parent_link: { Args: { p_other_id: string }; Returns: undefined };
      revoke_invite: { Args: { p_invite_id: string }; Returns: undefined };
      save_practice_plan: {
        Args: {
          p_blocks: Json;
          p_duration_min: number;
          p_focus: string[];
          p_followup_assignment_id?: string;
          p_note?: string;
          p_plan_id?: string;
          p_practice_date?: string;
          p_source?: string;
          p_status?: string;
          p_team_id: string;
          p_title: string;
        };
        Returns: string;
      };
      set_club_member_role: {
        Args: {
          p_org_id: string;
          p_role: Database['public']['Enums']['club_role'];
          p_user_id: string;
        };
        Returns: undefined;
      };
      uuid_generate_v1: { Args: Record<PropertyKey, never>; Returns: string };
      uuid_generate_v1mc: { Args: Record<PropertyKey, never>; Returns: string };
      uuid_generate_v3: { Args: { name: string; namespace: string }; Returns: string };
      uuid_generate_v4: { Args: Record<PropertyKey, never>; Returns: string };
      uuid_generate_v5: { Args: { name: string; namespace: string }; Returns: string };
      uuid_nil: { Args: Record<PropertyKey, never>; Returns: string };
      uuid_ns_dns: { Args: Record<PropertyKey, never>; Returns: string };
      uuid_ns_oid: { Args: Record<PropertyKey, never>; Returns: string };
      uuid_ns_url: { Args: Record<PropertyKey, never>; Returns: string };
      uuid_ns_x500: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      answer_quality: 'best' | 'ok' | 'bad' | 'timeout';
      club_role: 'admin' | 'coach' | 'player';
      team_role: 'owner' | 'admin' | 'member';
      user_role: 'player' | 'coach' | 'admin' | 'parent';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      answer_quality: ['best', 'ok', 'bad', 'timeout'],
      club_role: ['admin', 'coach', 'player'],
      team_role: ['owner', 'admin', 'member'],
      user_role: ['player', 'coach', 'admin', 'parent'],
    },
  },
} as const;
