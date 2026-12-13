import { supabase } from './supabaseClient';
import type { FamilyRole, Participant, StoryTopic, VoiceStory } from '../types/archive';
import { createDemoChimeBlob } from '../hooks/useVoiceRecorder';


const FAMILY_NAMES = [
  'Keluarga Melati',
  'Keluarga Cendana',
  'Keluarga Kenanga',
  'Keluarga Anggrek',
];

export const DEFAULT_NAMES_BY_ROLE: Record<FamilyRole, string[]> = {
  eyang: ['Eyang Siti', 'Eyang Hartono', 'Eyang Ratna', 'Eyang Suryo'],
  anak: ['Budi', 'Sari', 'Andi', 'Dewi'],
  cucu: ['Rina', 'Dimas', 'Nadia', 'Fajar'],
};

export const TOPIC_PROMPTS: Record<Exclude<StoryTopic, 'Balasan'>, string[]> = {
  'Perjalanan Eyang': [
    'Ceritakan tempat Eyang tumbuh waktu kecil dan suasana kampung dulu.',
    'Bagaimana kisah perjalanan pertama kali Eyang merantau atau pindah kota?',
  ],
  'Pelajaran Hidup': [
    'Pesan atau nilai hidup apa yang paling ingin Eyang wariskan untuk anak cucu?',
    'Apa keputusan tersulit di masa muda yang membentuk diri Eyang hari ini?',
  ],
  'Tanya Eyang': [
    'Apa pekerjaan pertama Eyang dan bagaimana cara Eyang mengatur keuangan keluarga dulu?',
    'Bagaimana cerita pertemuan Eyang hingga akhirnya menikah?',
  ],
  'Cerita Bebas': [
    'Ceritakan kenangan keluarga favorit Eyang yang tidak pernah Eyang lupakan.',
  ],
};

export function getRandomDefaultName(role: FamilyRole): string {
  const list = DEFAULT_NAMES_BY_ROLE[role];
  return list[Math.floor(Math.random() * list.length)];
}

export async function joinRandomFamilyPod(
  role: FamilyRole,
  displayName: string
): Promise<{ participant: Participant; familyName: string }> {
  // 1. Ambil daftar keluarga (dengan 1x retry otomatis jika koneksi awal Supabase baru aktif)
  let famQuery = await supabase
    .from('families')
    .select('id, family_name, participants(id, role, display_name)');

  if (famQuery.error) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    famQuery = await supabase
      .from('families')
      .select('id, family_name, participants(id, role, display_name)');
  }

  if (famQuery.error) {
    throw new Error(`Koneksi database belum siap: ${famQuery.error.message}`);
  }

  const families = famQuery.data || [];

  const maxQuota: Record<FamilyRole, number> = {
    eyang: 1,
    anak: 2,
    cucu: 2,
  };

  const validFamilies = families.filter((fam) => {
    const activeMembers = fam.participants.filter(
      (p) => !p.display_name.includes('(Contoh Arsip)')
    );
    const sameRoleCount = activeMembers.filter((p) => p.role === role).length;
    return sameRoleCount < maxQuota[role];
  });

  // Prioritaskan keluarga yang sudah memiliki Eyang saat Anak/Cucu bergabung
  const prioritized =
    role === 'eyang'
      ? validFamilies
      : validFamilies.filter((fam) => fam.participants.some((p) => p.role === 'eyang'));

  const pool = prioritized.length > 0 ? prioritized : validFamilies;

  let selectedFamilyId = '';
  let selectedFamilyName = '';
  let isNewFamily = false;

  if (pool.length > 0) {
    const picked = pool[Math.floor(Math.random() * pool.length)];
    selectedFamilyId = picked.id;
    selectedFamilyName = picked.family_name;
  } else {
    isNewFamily = true;
    const baseName = FAMILY_NAMES[Math.floor(Math.random() * FAMILY_NAMES.length)];
    selectedFamilyName = `${baseName} #${families.length + 1}`;

    const { data: newFam, error } = await supabase
      .from('families')
      .insert({ family_name: selectedFamilyName })
      .select()
      .single();

    if (error || !newFam) {
      throw new Error(`Gagal membuat ruang keluarga: ${error?.message || 'Cek koneksi Supabase'}`);
    }
    selectedFamilyId = newFam.id;
  }

  const { data: participant, error: partErr } = await supabase
    .from('participants')
    .insert({
      family_id: selectedFamilyId,
      role,
      display_name: displayName.trim() || getRandomDefaultName(role),
    })
    .select()
    .single();

  if (partErr || !participant) {
    throw new Error(`Gagal bergabung ke ruang keluarga: ${partErr?.message || 'Silakan coba lagi'}`);
  }

  // 2. Buat 1 cerita contoh secara aman (tidak memblokir masuk jika bucket storage belum siap)
  if (isNewFamily && role !== 'eyang') {
    try {
      const { data: seedEyang } = await supabase
        .from('participants')
        .insert({
          family_id: selectedFamilyId,
          role: 'eyang',
          display_name: 'Eyang Siti (Contoh Arsip)',
        })
        .select()
        .single();

      if (seedEyang) {
        await uploadAndSaveVoiceStory({
          familyId: selectedFamilyId,
          senderId: seedEyang.id,
          senderName: 'Eyang Siti',
          senderRole: 'eyang',
          targetName: participant.display_name,
          topic: 'Perjalanan Eyang',
          questionPrompt: 'Pertama kali merantau ke Jakarta',
          audioBlob: createDemoChimeBlob(4),
          durationSec: 4,
          eventYear: 1972,
          tag: 'sabar',
        });
      }
    } catch (seedErr) {
      console.warn('Cerita contoh dilewati:', seedErr);
    }
  }

  return { participant, familyName: selectedFamilyName };
}

interface SaveStoryParams {
  familyId: string;
  senderId: string;
  senderName: string;
  senderRole: FamilyRole;
  targetName?: string | null;
  topic: StoryTopic;
  questionPrompt?: string | null;
  audioBlob: Blob;
  durationSec: number;
  parentStoryId?: string | null;
  /** Tahun kejadian (dekade seperti 1970, atau tahun tepat). */
  eventYear?: number | null;
  /** Id chip topik atau nilai hidup, mis. 'masa-kecil' atau 'sabar'. */
  tag?: string | null;
}

const MIGRATION_HINT =
  'Kolom baru belum ada di database. Jalankan supabase/migrations/001_tutur_story_metadata.sql di Supabase SQL Editor.';

function isMissingColumnError(message: string | undefined): boolean {
  return Boolean(message && /column|schema cache/i.test(message));
}

export async function uploadAndSaveVoiceStory(params: SaveStoryParams): Promise<VoiceStory> {
  const ext = params.audioBlob.type.includes('mp4')
    ? 'mp4'
    : params.audioBlob.type.includes('wav')
      ? 'wav'
      : 'webm';
  const filePath = `${params.familyId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('voice-notes')
    .upload(filePath, params.audioBlob, {
      contentType: params.audioBlob.type || 'audio/webm',
      upsert: false,
    });

  if (uploadError) throw new Error(`Gagal mengunggah suara: ${uploadError.message}`);

  const { data: urlData } = supabase.storage.from('voice-notes').getPublicUrl(filePath);

  const metadata: Record<string, unknown> = {};
  if (params.eventYear != null) metadata.event_year = params.eventYear;
  if (params.tag) metadata.tag = params.tag;

  const { data: story, error: dbError } = await supabase
    .from('voice_stories')
    .insert({
      ...metadata,
      family_id: params.familyId,
      sender_id: params.senderId,
      sender_name: params.senderName,
      sender_role: params.senderRole,
      target_name: params.targetName ?? null,
      topic: params.topic,
      question_prompt: params.questionPrompt ?? null,
      audio_url: urlData.publicUrl,
      duration_sec: Math.max(1, params.durationSec),
      parent_story_id: params.parentStoryId ?? null,
    })
    .select()
    .single();

  if (dbError || !story) {
    throw new Error(
      isMissingColumnError(dbError?.message) ? MIGRATION_HINT : 'Gagal menyimpan metadata cerita'
    );
  }
  return story as VoiceStory;
}

async function updateStory(storyId: string, values: Record<string, unknown>, failMessage: string) {
  const { error } = await supabase.from('voice_stories').update(values).eq('id', storyId);
  if (error) throw new Error(isMissingColumnError(error.message) ? MIGRATION_HINT : failMessage);
}

/** Keluarga memperbaiki tahun kejadian sebuah cerita. */
export function updateStoryYear(storyId: string, year: number | null): Promise<void> {
  return updateStory(storyId, { event_year: year }, 'Gagal menyimpan tahun cerita');
}

/** Keluarga menuliskan pelajaran satu kalimat; Eyang perlu memeriksanya lagi. */
export function saveLessonSummary(storyId: string, summary: string): Promise<void> {
  return updateStory(
    storyId,
    { summary: summary.trim() || null, summary_confirmed: false },
    'Gagal menyimpan pelajaran'
  );
}

/** Eyang menyatakan ringkasan pelajaran sudah benar. */
export function confirmLessonSummary(storyId: string): Promise<void> {
  return updateStory(storyId, { summary_confirmed: true }, 'Gagal menyimpan konfirmasi');
}
