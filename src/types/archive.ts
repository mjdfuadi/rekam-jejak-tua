export type FamilyRole = 'eyang' | 'anak' | 'cucu';

export type StoryTopic =
  | 'Perjalanan Eyang'
  | 'Pelajaran Hidup'
  | 'Tanya Eyang'
  | 'Cerita Bebas'
  | 'Balasan';

export interface FamilyPod {
  id: string;
  family_name: string;
  created_at: string;
}

export interface Participant {
  id: string;
  family_id: string;
  role: FamilyRole;
  display_name: string;
  created_at: string;
}

export interface VoiceStory {
  id: string;
  family_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: FamilyRole;
  target_name: string | null;
  topic: StoryTopic;
  question_prompt: string | null;
  audio_url: string;
  duration_sec: number;
  parent_story_id: string | null;
  correction_note: string | null;
  created_at: string;
  /** Kolom dari migrasi 001; bisa tidak ada bila migrasi belum dijalankan. */
  event_year?: number | null;
  tag?: string | null;
  summary?: string | null;
  summary_confirmed?: boolean | null;
}