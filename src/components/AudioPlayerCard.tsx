import { useState } from 'react';
import { MessageCircle, Edit3, CheckCircle2, UserCheck, Send } from 'lucide-react';
import type { FamilyRole, VoiceStory } from '../types/archive';

interface AudioPlayerCardProps {
  story: VoiceStory;
  replies: VoiceStory[];
  currentRole: FamilyRole;
  currentUserName: string;
  onReplyClick: (story: VoiceStory) => void;
  onCorrectionSubmit: (storyId: string, note: string) => Promise<void>;
}

const ROLE_BADGE: Record<FamilyRole, string> = {
  eyang: 'Gen 1 • Eyang',
  anak: 'Gen 2 • Anak',
  cucu: 'Gen 3 • Cucu',
};

export function AudioPlayerCard({
  story,
  replies,
  currentRole,
  currentUserName,
  onReplyClick,
  onCorrectionSubmit,
}: AudioPlayerCardProps) {
  const [showCorrectionInput, setShowCorrectionInput] = useState(false);
  const [correctionText, setCorrectionText] = useState('');
  const [isSendingCorrection, setIsSendingCorrection] = useState(false);

  const handleCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionText.trim()) return;
    setIsSendingCorrection(true);
    try {
      await onCorrectionSubmit(story.id, `${currentUserName}: ${correctionText.trim()}`);
      setCorrectionText('');
      setShowCorrectionInput(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengirim usulan koreksi');
    } finally {
      setIsSendingCorrection(false);
    }
  };

  return (
    <article className="rounded-3xl border border-charcoal/10 bg-paper/70 p-5 shadow-sm">
      {/* Header Pengirim & Topik */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-terracotta/15 px-3 py-1 text-xs font-semibold text-terracotta">
            {story.topic}
          </span>
          <span className="text-xs text-charcoal/60">{ROLE_BADGE[story.sender_role]}</span>
        </div>

        {story.target_name && (
          <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-2.5 py-1 text-xs font-medium text-sage">
            <UserCheck className="h-3.5 w-3.5" />
            Untuk {story.target_name}
          </span>
        )}
      </div>

      {/* Nama Penutur & Judul Pertanyaan */}
      <div className="mt-3">
        <p className="text-xs font-medium text-charcoal/70">{story.sender_name}</p>
        <h3 className="mt-0.5 text-lg font-bold leading-snug text-charcoal">
          {story.question_prompt || 'Cerita Kenangan Keluarga'}
        </h3>
      </div>

      {/* Pemutar Audio */}
      <div className="mt-4 rounded-2xl bg-cream p-3 border border-charcoal/10">
        <audio controls src={story.audio_url} className="h-10 w-full" />
        <p className="mt-1.5 text-right text-[11px] text-charcoal/50">
          Durasi rekaman: {story.duration_sec} detik
        </p>
      </div>

      {/* Catatan Koreksi Keluarga (Jika Ada) */}
      {story.correction_note && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-sage/15 p-3 text-xs text-charcoal">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
          <div>
            <span className="font-semibold text-sage">Usulan Koreksi Keluarga: </span>
            <span>{story.correction_note}</span>
          </div>
        </div>
      )}

      {/* Tombol Aksi Interaksi Lambat (Tanpa Likes) */}
      <div className="mt-4 flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onReplyClick(story)}
          className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-semibold text-cream transition hover:bg-charcoal/85"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          {currentRole === 'eyang' ? 'Tanggapi Balasan' : 'Balas Cerita Eyang'}
        </button>

        {currentRole !== 'eyang' && (
          <button
            type="button"
            onClick={() => setShowCorrectionInput((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-charcoal/20 bg-cream px-4 py-2 text-xs font-medium text-charcoal hover:bg-paper"
          >
            <Edit3 className="h-3.5 w-3.5 text-terracotta" />
            Usulkan Koreksi
          </button>
        )}
      </div>

      {/* Form Input Koreksi Sejarah */}
      {showCorrectionInput && (
        <form onSubmit={handleCorrection} className="mt-3 rounded-2xl bg-cream p-3 border border-charcoal/15">
          <label className="block text-xs font-medium text-charcoal/80">
            Usulkan koreksi tahun, tempat, atau nama tokoh:
          </label>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={correctionText}
              onChange={(e) => setCorrectionText(e.target.value)}
              placeholder="Contoh: Eyang berangkat tahun 1971, bukan 1972"
              className="flex-1 rounded-xl border border-charcoal/20 bg-paper px-3 py-2 text-xs text-charcoal focus:border-sage focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSendingCorrection}
              className="inline-flex items-center gap-1 rounded-xl bg-terracotta px-3 py-2 text-xs font-semibold text-white hover:bg-terracotta/90 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Kirim
            </button>
          </div>
        </form>
      )}

      {/* Daftar Balasan Suara Lintas Generasi */}
      {replies.length > 0 && (
        <div className="mt-4 space-y-2.5 border-l-2 border-sage/40 pl-3.5">
          <p className="text-xs font-semibold text-sage">
            Balasan Suara Keluarga ({replies.length})
          </p>
          {replies.map((reply) => (
            <div key={reply.id} className="rounded-2xl bg-cream p-3 border border-charcoal/10">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-charcoal">{reply.sender_name}</span>
                <span className="text-[11px] text-charcoal/60">{ROLE_BADGE[reply.sender_role]}</span>
              </div>
              {reply.question_prompt && (
                <p className="mt-1 text-xs text-charcoal/80">{reply.question_prompt}</p>
              )}
              <audio controls src={reply.audio_url} className="mt-2 h-8 w-full" />
            </div>
          ))}
        </div>
      )}
    </article>
  );
}