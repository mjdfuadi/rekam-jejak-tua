import { useState, useMemo } from 'react';
import {
  Mic,
  Compass,
  BookOpen,
  HelpCircle,
  Feather,
  Users,
  LogOut,
  Sparkles,
} from 'lucide-react';
import type { Participant, StoryTopic, VoiceStory } from '../types/archive';
import { TOPIC_PROMPTS, uploadAndSaveVoiceStory } from '../lib/matchmaker';
import { VoiceRecorderModal } from '../components/VoiceRecorderModal';
import { AudioPlayerCard } from '../components/AudioPlayerCard';

interface EyangHomeProps {
  participant: Participant;
  familyName: string;
  members: Participant[];
  stories: VoiceStory[];
  onLeave: () => void;
  onStorySaved: () => void;
}

const TOPIC_CARDS: {
  topic: Exclude<StoryTopic, 'Balasan'>;
  desc: string;
  icon: typeof Compass;
}[] = [
  {
    topic: 'Perjalanan Eyang',
    desc: 'Kampung halaman & masa muda',
    icon: Compass,
  },
  {
    topic: 'Pelajaran Hidup',
    desc: 'Petuah & nilai untuk anak cucu',
    icon: BookOpen,
  },
  {
    topic: 'Tanya Eyang',
    desc: 'Jawab rasa penasaran keluarga',
    icon: HelpCircle,
  },
  {
    topic: 'Cerita Bebas',
    desc: 'Kenangan apa saja hari ini',
    icon: Feather,
  },
];

export function EyangHome({
  participant,
  familyName,
  members,
  stories,
  onLeave,
  onStorySaved,
}: EyangHomeProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTopic, setActiveTopic] = useState<StoryTopic>('Cerita Bebas');
  const [activePrompt, setActivePrompt] = useState('');
  const [activeTargetName, setActiveTargetName] = useState<string | null>(null);
  const [replyParentId, setReplyParentId] = useState<string | null>(null);

  const youngerMembers = useMemo(
    () => members.filter((m) => m.role !== 'eyang' && !m.display_name.includes('(Contoh Arsip)')),
    [members]
  );

  // Pilih satu cucu/anak secara acak di keluarga ini sebagai penerima cerita utama
  const featuredYounger = useMemo(() => {
    if (youngerMembers.length === 0) return null;
    return youngerMembers[Math.floor(Math.random() * youngerMembers.length)];
  }, [youngerMembers]);

  const openNewStoryModal = (
    topic: Exclude<StoryTopic, 'Balasan'>,
    customPrompt?: string,
    target?: string | null
  ) => {
    const prompts = TOPIC_PROMPTS[topic];
    const pickedPrompt =
      customPrompt || prompts[Math.floor(Math.random() * prompts.length)];

    setActiveTopic(topic);
    setActivePrompt(pickedPrompt);
    setActiveTargetName(target !== undefined ? target : featuredYounger?.display_name || null);
    setReplyParentId(null);
    setModalOpen(true);
  };

  const handleReplyClick = (story: VoiceStory) => {
    setActiveTopic('Balasan');
    setActivePrompt(`Tanggapan untuk ${story.sender_name}: ${story.question_prompt || ''}`);
    setActiveTargetName(story.sender_name);
    setReplyParentId(story.id);
    setModalOpen(true);
  };

  const handleSaveAudio = async (
    audioBlob: Blob,
    durationSec: number,
    customPrompt: string
  ) => {
    await uploadAndSaveVoiceStory({
      familyId: participant.family_id,
      senderId: participant.id,
      senderName: participant.display_name,
      senderRole: 'eyang',
      targetName: activeTargetName,
      topic: activeTopic,
      questionPrompt: customPrompt,
      audioBlob,
      durationSec,
      parentStoryId: replyParentId,
    });
    onStorySaved();
  };

  const rootStories = stories.filter((s) => !s.parent_story_id);

  return (
    <div className="mx-auto min-h-screen max-w-md px-5 pb-16 pt-6">
      {/* Header Ruang Keluarga */}
      <header className="flex items-center justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/15 px-3 py-1 text-xs font-semibold text-sage">
            <Users className="h-3.5 w-3.5" />
            {familyName} ({members.filter((m) => !m.display_name.includes('(Contoh Arsip)')).length}{' '}
            anggota)
          </span>
          <h1 className="mt-2 text-2xl font-bold text-charcoal">
            Selamat pagi, {participant.display_name}
          </h1>
        </div>
        <button
          onClick={onLeave}
          className="rounded-full border border-charcoal/15 bg-paper p-2.5 text-charcoal/60 hover:text-charcoal"
          title="Keluar / Ganti Peran"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      {/* Kartu Pertanyaan Acak dari Anak / Cucu */}
      <section className="mt-5 rounded-3xl border border-terracotta/25 bg-terracotta/10 p-5">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta">
          <Sparkles className="h-4 w-4" />
          <span>
            {featuredYounger
              ? `${featuredYounger.role === 'cucu' ? 'Cucu' : 'Anak'} ${featuredYounger.display_name} bertanya:`
              : 'Pertanyaan Pembuka untuk Eyang:'}
          </span>
        </div>
        <p className="mt-2 text-lg font-bold leading-snug text-charcoal">
          “Di mana Eyang tumbuh waktu kecil dan permainan apa yang paling Eyang sukai?”
        </p>
        <button
          type="button"
          onClick={() =>
            openNewStoryModal(
              'Tanya Eyang',
              'Di mana Eyang tumbuh waktu kecil dan permainan apa yang paling Eyang sukai?',
              featuredYounger?.display_name || 'Anak & Cucu'
            )
          }
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-terracotta/90"
        >
          <Mic className="h-4 w-4" />
          <span>Jawab Pertanyaan Ini</span>
        </button>
      </section>

      {/* Tombol Utama Mulai Bercerita */}
      <div className="mt-5">
        <button
          type="button"
          onClick={() => openNewStoryModal('Cerita Bebas')}
          className="flex w-full items-center justify-center gap-3 rounded-3xl bg-charcoal py-4 text-base font-bold text-cream shadow-md transition hover:bg-charcoal/90"
        >
          <Mic className="h-5 w-5 text-terracotta" />
          <span>Mulai Bercerita Bebas</span>
        </button>
      </div>

      {/* Pilihan Topik Cerita (Sesuai Wireframe) */}
      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal/70">
          Pilih Topik Cerita
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {TOPIC_CARDS.map(({ topic, desc, icon: Icon }) => (
            <button
              key={topic}
              type="button"
              onClick={() => openNewStoryModal(topic)}
              className="flex flex-col items-start rounded-3xl border border-charcoal/10 bg-paper p-4 text-left transition hover:border-terracotta/40 hover:bg-paper/80"
            >
              <div className="rounded-2xl bg-cream p-2.5 text-terracotta shadow-xs">
                <Icon className="h-5 w-5" />
              </div>
              <span className="mt-3 text-sm font-bold text-charcoal">{topic}</span>
              <span className="mt-0.5 text-xs leading-snug text-charcoal/65">{desc}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Daftar Rekaman Cerita & Balasan Keluarga */}
      <section className="mt-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal/70">
          Cerita Eyang & Balasan Keluarga ({rootStories.length})
        </h2>
        <div className="mt-3 space-y-4">
          {rootStories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-charcoal/20 p-6 text-center text-sm text-charcoal/60">
              Belum ada rekaman suara. Tekan tombol <strong>Mulai Bercerita</strong> di atas untuk
              mengirim suara pertama Eyang ke ponsel anak cucu.
            </div>
          ) : (
            rootStories.map((story) => (
              <AudioPlayerCard
                key={story.id}
                story={story}
                replies={stories.filter((r) => r.parent_story_id === story.id)}
                currentRole="eyang"
                currentUserName={participant.display_name}
                onReplyClick={handleReplyClick}
                onCorrectionSubmit={async () => {}}
              />
            ))
          )}
        </div>
      </section>

      <VoiceRecorderModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        topic={activeTopic}
        promptText={activePrompt}
        targetName={activeTargetName}
        senderRole="eyang"
        onSaveAudio={handleSaveAudio}
      />
    </div>
  );
}