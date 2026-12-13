import type { FamilyRole, StoryTopic, VoiceStory } from '../types/archive';

export const APP_NAME = 'Tutur';
export const APP_TAGLINE = 'cerita yang diwariskan';

/** Chip topik di layar rekam Eyang. Disimpan sebagai `tag`, dipetakan ke topik database. */
export interface TopicChip {
  id: string;
  label: string;
  topic: StoryTopic;
  prompt: string;
}

export const STORY_TOPIC_CHIPS: TopicChip[] = [
  { id: 'masa-kecil', label: 'Masa kecil', topic: 'Perjalanan Eyang', prompt: 'Ceritakan tempat Eyang tumbuh besar.' },
  { id: 'sekolah', label: 'Sekolah', topic: 'Perjalanan Eyang', prompt: 'Bagaimana masa sekolah Eyang dulu?' },
  { id: 'pekerjaan', label: 'Pekerjaan', topic: 'Perjalanan Eyang', prompt: 'Apa pekerjaan pertama Eyang, dan bagaimana rasanya?' },
  { id: 'pernikahan', label: 'Pernikahan', topic: 'Perjalanan Eyang', prompt: 'Bagaimana Eyang pertama kali bertemu pasangan Eyang?' },
  { id: 'masa-sulit', label: 'Masa sulit', topic: 'Pelajaran Hidup', prompt: 'Ceritakan masa sulit yang pernah Eyang lewati.' },
];

export const FREE_STORY_PROMPT = 'Ceritakan kenangan apa saja yang sedang Eyang ingat.';

/** Nilai hidup untuk layar Pelajaran. Disimpan sebagai `tag` pada rekaman. */
export interface ValueChip {
  id: string;
  label: string;
  prompt: string;
}

export const VALUE_CHIPS: ValueChip[] = [
  { id: 'sabar', label: 'Sabar', prompt: 'Ceritakan saat Eyang belajar untuk sabar.' },
  { id: 'kerja-keras', label: 'Kerja keras', prompt: 'Ceritakan saat Eyang bekerja keras untuk sesuatu.' },
  { id: 'keluarga', label: 'Keluarga', prompt: 'Apa arti keluarga bagi Eyang?' },
  { id: 'iman', label: 'Iman', prompt: 'Ceritakan saat iman menguatkan Eyang.' },
  { id: 'gotong-royong', label: 'Gotong royong', prompt: 'Ceritakan saat orang-orang saling menolong di sekitar Eyang.' },
];

export function labelForTag(tag: string | null | undefined): string | null {
  if (!tag) return null;
  return (
    STORY_TOPIC_CHIPS.find((c) => c.id === tag)?.label ??
    VALUE_CHIPS.find((c) => c.id === tag)?.label ??
    null
  );
}

/** Dekade yang bisa dipilih Eyang setelah merekam. */
export const DECADES = [1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

/** 1970 → "1970an" (dipilih sebagai dekade); 1972 → "1972". */
export function formatYear(year: number): string {
  return year % 10 === 0 ? `${year}an` : `${year}`;
}

export function decadePrompt(decade: number): string {
  return `Bagaimana kehidupan Eyang di tahun ${formatYear(decade)}?`;
}

export const ROLE_NOUN: Record<FamilyRole, string> = {
  eyang: 'Eyang',
  anak: 'Anak',
  cucu: 'Cucu',
};

/** Judul cerita untuk ditampilkan: pertanyaan/judul, atau label topik. */
export function storyTitle(story: VoiceStory): string {
  return story.question_prompt?.trim() || labelForTag(story.tag) || story.topic;
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  if (sec < 60) return `${sec} detik`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m} menit` : `${m} menit ${s} detik`;
}

export function greetingForNow(date = new Date()): string {
  const h = date.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${Math.floor(diff / 86400)} hari lalu`;
}

/**
 * Cerita Eyang yang masuk Linimasa & Buku Kenangan:
 * semua rekaman Eyang kecuali koreksi/tanggapan atas rekaman Eyang sendiri.
 */
export function eyangJournalStories(stories: VoiceStory[]): VoiceStory[] {
  const eyangIds = new Set(stories.filter((s) => s.sender_role === 'eyang').map((s) => s.id));
  return stories.filter(
    (s) =>
      s.sender_role === 'eyang' && !(s.parent_story_id && eyangIds.has(s.parent_story_id))
  );
}
