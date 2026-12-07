import { useState, useEffect } from 'react';
import { Mic, Square, RotateCcw, Send, X, Sparkles } from 'lucide-react';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import type { FamilyRole, StoryTopic } from '../types/archive';

interface VoiceRecorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  topic: StoryTopic;
  promptText: string;
  targetName?: string | null;
  senderRole: FamilyRole;
  onSaveAudio: (audioBlob: Blob, durationSec: number, customPrompt: string) => Promise<void>;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export function VoiceRecorderModal({
  isOpen,
  onClose,
  topic,
  promptText,
  targetName,
  senderRole,
  onSaveAudio,
}: VoiceRecorderModalProps) {
  const {
    isRecording,
    durationSec,
    audioBlob,
    previewUrl,
    error,
    startRecording,
    stopRecording,
    useSimulatedVoice,
    resetRecording,
  } = useVoiceRecorder();

  const [editablePrompt, setEditablePrompt] = useState(promptText);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setEditablePrompt(promptText);
  }, [promptText, isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isRecording) stopRecording();
    resetRecording();
    onClose();
  };

  const handleSave = async () => {
    if (!audioBlob) return;
    setIsSubmitting(true);
    try {
      await onSaveAudio(audioBlob, durationSec, editablePrompt);
      resetRecording();
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyimpan rekaman suara');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/60 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-cream p-6 shadow-2xl sm:rounded-3xl border border-charcoal/10">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-charcoal/10 pb-4">
          <div>
            <span className="inline-block rounded-full bg-sage/15 px-3 py-1 text-xs font-semibold text-sage">
              {topic}
            </span>
            {targetName && (
              <p className="mt-1 text-xs text-charcoal/70">
                Untuk: <strong className="text-charcoal">{targetName}</strong>
              </p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="rounded-full p-2 text-charcoal/60 hover:bg-paper hover:text-charcoal"
            aria-label="Tutup"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Kartu Pertanyaan / Topik */}
        <div className="mt-4 rounded-2xl bg-paper p-4">
          <label className="block text-xs font-medium uppercase tracking-wider text-charcoal/60">
            {senderRole === 'eyang' ? 'Topik Cerita Eyang' : 'Pesan / Pertanyaan untuk Eyang'}
          </label>
          <textarea
            rows={2}
            value={editablePrompt}
            onChange={(e) => setEditablePrompt(e.target.value)}
            className="mt-1 w-full resize-none bg-transparent text-base font-medium text-charcoal focus:outline-none"
            placeholder="Tulis judul singkat cerita..."
          />
        </div>

        {/* Area Kontrol Rekam */}
        <div className="mt-6 flex flex-col items-center text-center">
          <div className="font-mono text-4xl font-bold tracking-wider text-charcoal">
            {formatTimer(durationSec)}
          </div>
          <p className="mt-1 text-sm text-charcoal/70">
            {isRecording
              ? 'Sedang mendengarkan... Bicaralah dengan santai'
              : audioBlob
                ? 'Rekaman siap disimpan ke ruang keluarga'
                : 'Tekan tombol merah di bawah untuk mulai bercerita'}
          </p>

          {error && (
            <div className="mt-3 rounded-xl bg-terracotta/10 p-3 text-xs text-terracotta">
              {error}
            </div>
          )}

          {/* Tombol Mikrofon Utama */}
          {!audioBlob && (
            <div className="mt-6 flex flex-col items-center gap-3">
              {!isRecording ? (
                <button
                  onClick={startRecording}
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-terracotta text-white shadow-lg transition hover:scale-105 active:scale-95"
                  aria-label="Mulai Rekam"
                >
                  <Mic className="h-10 w-10" />
                </button>
              ) : (
                <button
                  onClick={stopRecording}
                  className="flex h-24 w-24 animate-pulse items-center justify-center rounded-full bg-charcoal text-white shadow-lg"
                  aria-label="Berhenti Rekam"
                >
                  <Square className="h-9 w-9 fill-current" />
                </button>
              )}

              {!isRecording && (
                <button
                  type="button"
                  onClick={useSimulatedVoice}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-charcoal/20 bg-paper px-4 py-2 text-xs font-medium text-charcoal/80 hover:bg-charcoal/5"
                >
                  <Sparkles className="h-3.5 w-3.5 text-terracotta" />
                  Gunakan Simulasi Suara (Demo Kelas)
                </button>
              )}
            </div>
          )}

          {/* Pratinjau & Simpan Rekaman */}
          {audioBlob && previewUrl && (
            <div className="mt-5 w-full space-y-4">
              <audio controls src={previewUrl} className="w-full rounded-xl" />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={resetRecording}
                  disabled={isSubmitting}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-charcoal/20 bg-paper py-3.5 text-sm font-semibold text-charcoal hover:bg-charcoal/5"
                >
                  <RotateCcw className="h-4 w-4" />
                  Ulangi
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSubmitting}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-sage py-3.5 text-sm font-semibold text-white shadow-md hover:bg-sage/90 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Cerita'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}