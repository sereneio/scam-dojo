import type { SpriteKey } from '../components/PixelSprites';
import type { RedFlagTag } from '../data/seedScenarios';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ScamChannel =
  | 'WhatsApp'
  | 'SMS'
  | 'Phone Call'
  | 'UPI App'
  | 'Telegram/Job Portal'
  | 'Email';

export type PublicChoiceRow = {
  id: string;
  turn_id: string;
  text: string;
};

export type TurnPayload = {
  id: string;
  scenario_id: string;
  turn_order: number;
  scammer_message: string;
  is_final: boolean;
  choices: PublicChoiceRow[];
};

export type GameSessionRow = {
  id: string;
  user_id: string;
  scenario_id: string;
  money: number;
  lives: number;
  pressure: number;
  xp: number;
  current_turn_id: string | null;
  status: 'active' | 'won' | 'lost';
  started_at: string;
  finished_at: string | null;
};

export type StartSessionResponse = {
  session: GameSessionRow;
  first_turn: TurnPayload;
};

export type SubmitChoiceResponse = {
  is_trap: boolean;
  feedback: string;
  red_flag_tag: RedFlagTag;
  money_delta: number;
  xp_delta: number;
  new_money: number;
  new_lives: number;
  new_pressure: number;
  new_xp: number;
  next_turn: TurnPayload | null;
  status: 'active' | 'won' | 'lost';
};

export type LeaderboardEntry = {
  user_id: string;
  nickname: string;
  best_money_saved: number;
  total_xp: number;
  ranked: number;
};

export type CommunityScamReport = {
  id: string;
  masked_message: string;
  channel: ScamChannel;
  created_at: string;
};

export type ProfileRow = {
  id: string;
  nickname: string;
  total_xp: number;
  created_at: string;
};

export type ScenarioRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: 1 | 2 | 3;
  scam_type: string;
  sprite_key: SpriteKey & ('banker' | 'cop' | 'recruiter' | 'lottery' | 'upi');
  order_index: number;
  lang: string;
  is_active: boolean;
};

export type TurnRow = {
  id: string;
  scenario_id: string;
  turn_order: number;
  scammer_message: string;
  is_final: boolean;
};

export type SessionChoiceRow = {
  id: string;
  session_id: string;
  turn_id: string;
  choice_id: string;
  created_at: string;
};

export type ScamReportRow = {
  id: string;
  user_id: string;
  message: string;
  channel: ScamChannel;
  created_at: string;
  status: 'pending' | 'reviewed' | 'published';
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          nickname: string;
          total_xp?: number;
          created_at?: string;
        };
        Update: {
          nickname?: string;
        };
        Relationships: [];
      };
      scenarios: {
        Row: ScenarioRow;
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description: string;
          difficulty: 1 | 2 | 3;
          scam_type: string;
          sprite_key: string;
          order_index: number;
          lang?: string;
          is_active?: boolean;
        };
        Update: {
          is_active?: boolean;
        };
        Relationships: [];
      };
      turns: {
        Row: TurnRow;
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      game_sessions: {
        Row: GameSessionRow;
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      session_choices: {
        Row: SessionChoiceRow;
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      scam_reports: {
        Row: ScamReportRow;
        Insert: {
          user_id: string;
          message: string;
          channel: ScamChannel;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: {
      public_choices: {
        Row: PublicChoiceRow;
        Relationships: [];
      };
      leaderboard: {
        Row: LeaderboardEntry;
        Relationships: [];
      };
    };
    Functions: {
      start_session: {
        Args: { p_scenario_id: string };
        Returns: Json;
      };
      submit_choice: {
        Args: { p_session_id: string; p_choice_id: string };
        Returns: Json;
      };
      update_nickname: {
        Args: { p_nickname: string };
        Returns: ProfileRow;
      };
      ensure_my_profile: {
        Args: Record<string, never>;
        Returns: ProfileRow;
      };
      get_community_scam_reports: {
        Args: { p_limit?: number };
        Returns: CommunityScamReport[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
