import { useState } from 'react';
import { Mic, Users, BookHeart, LogOut, Sparkles } from 'lucide-react';
import type { Participant, StoryTopic, VoiceStory } from '../types/archive';
import { uploadAndSaveVoiceStory, submitStoryCorrection } from '../lib/matchmaker';
import { VoiceRecorderModal } from '../components/VoiceRecorderModal';
import { AudioPlayerCard } from '../components/AudioPlayerCard';

interface FamilyFeedProps {
  participant: Participant;
  familyName: string;
  members: Participant[];
  stories: VoiceStory[];
  onLeave: () => void;
  onStorySaved: () => void;
}

export function FamilyFeed({
  participant,
  familyName,
  members,
  stories,
  onLeave,
  onStorySaved,
}: FamilyFeedProps) {
  const [activeTab, setActiveTab] = useState<'feed' | 'tree'>('feed');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTopic, setModalTopic] = useState<StoryTopic>('Tanya Eyang');
  const [modalPrompt, setModalPrompt] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);

  const eyangMember = members.find(
    (m) => m.role === 'eyang' && !m.display_name.includes('(Contoh Arsip)')
  );

  const openAskEyangModal = () => {
    setModalTopic('Tanya Eyang');
    setModalPrompt('Eyang, ceritakan pengalaman paling berkesan waktu muda dulu...');
    setReplyParentId(null);
    setModalOpen(true);
  };

  const handleReplyClick = (story: VoiceStory) => {
    setModalTopic('Balasan');
    setModalPrompt(`Balasan untuk cerita "${story.question_prompt || story.topic}"`);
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
      senderRole: participant.role,
      targetName: eyangMember?.display_name || 'Eyang',
      topic: modalTopic,
      questionPrompt: customPrompt,
      audioBlob,
      durationSec,
      parentStoryId: replyParentId,
    });
    onStorySaved();
  };

  const handleCorrectionSubmit = async (storyId: string, note: string) => {
    await submitStoryCorrection(storyId, note);
    onStorySaved();
  };

  const rootStories = stories.filter((s) => !s.parent_story_id);
  const visibleMembers = members.filter((m) => !m.display_name.includes('(Contoh Arsip)'));

  return (
    <div className="mx-auto min-h-screen max-w-md px-5 pb-16 pt-6">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/15 px-3 py-1 text-xs font-semibold text-sage">
            <Users className="h-3.5 w-3.5" />
            {familyName} • {participant.role === 'anak' ? 'Gen 2 (Anak)' : 'Gen 3 (Cucu)'}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-charcoal">
            Selamat sore, {participant.display_name}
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

      {/* Kartu Ajakan Tanya Eyang */}
      <section className="mt-5 rounded-3xl border border-sage/25 bg-sage/10 p-5">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sage">
          <Sparkles className="h-4 w-4" />
          <span>Ruang Interaksi Lintas Generasi</span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-charcoal/85">
          {eyangMember
            ? `${eyangMember.display_name} terhubung di ruang keluarga ini. Kirim pertanyaan suara untuk memancing cerita baru.`
            : 'Kirim pertanyaan suara untuk Eyang, atau dengarkan arsip suara keluarga di bawah.'}
        </p>
        <button
          type="button"
          onClick={openAskEyangModal}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-sage px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sage/90"
        >
          <Mic className="h-4 w-4" />
          <span>Tanyakan Sesuatu ke Eyang</span>
        </button>
      </section>

      {/* Navigasi Tab Buku Kenangan vs Pohon Keluarga */}
      <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-paper p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
            activeTab === 'feed' ? 'bg-charcoal text-cream' : 'text-charcoal/70 hover:text-charcoal'
          }`}
        >
          <BookHeart className="h-4 w-4" />
          <span>Buku Kenangan ({rootStories.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('tree')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
            activeTab === 'tree' ? 'bg-charcoal text-cream' : 'text-charcoal/70 hover:text-charcoal'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Pohon Keluarga ({visibleMembers.length})</span>
        </button>
      </div>

      {/* Konten Tab */}
      {activeTab === 'feed' ? (
        <section className="mt-5 space-y-4">
          {rootStories.map((story) => (
            <AudioPlayerCard
              key={story.id}
              story={story}
              replies={stories.filter((r) => r.parent_story_id === story.id)}
              currentRole={participant.role}
              currentUserName={participant.display_name}
              onReplyClick={handleReplyClick}
              onCorrectionSubmit={handleCorrectionSubmit}
            />
          ))}
        </section>
      ) : (
        <section className="mt-5 space-y-3">
          {(['eyang', 'anak', 'cucu'] as const).map((genRole) => {
            const genMembers = visibleMembers.filter((m) => m.role === genRole);
            const genLabel =
              genRole === 'eyang'
                ? 'Generasi 1 • Tetua / Eyang'
                : genRole === 'anak'
                  ? 'Generasi 2 • Anak'
                  : 'Generasi 3 • Cucu';

            return (
              <div
                key={genRole}
                className="rounded-3xl border border-charcoal/10 bg-paper p-4"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-terracotta">
                  {genLabel}
                </p>
                {genMembers.length === 0 ? (
                  <p className="mt-2 text-xs text-charcoal/55">
                    Menunggu anggota generasi ini memindai QR...
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {genMembers.map((m) => (
                      <span
                        key={m.id}
                        className="rounded-full bg-cream px-3.5 py-1.5 text-xs font-semibold text-charcoal border border-charcoal/10"
                      >
                        {m.display_name} {m.id === participant.id ? '(Anda)' : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      <VoiceRecorderModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        topic={modalTopic}
        promptText={modalPrompt}
        targetName={eyangMember?.display_name || 'Eyang'}
        senderRole={participant.role}
        onSaveAudio={handleSaveAudio}
      />
    </div>
  );
}