import { useCallback, useEffect, useRef, useState } from 'react';

/** Satu pemutar audio bersama: memutar satu rekaman pada satu waktu, ketuk lagi untuk berhenti. */
export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  const toggle = useCallback(
    (id: string, url: string) => {
      const current = audioRef.current;
      if (current && playingId === id) {
        current.pause();
        audioRef.current = null;
        setPlayingId(null);
        return;
      }

      current?.pause();
      const audio = new Audio(url);
      audio.onended = () => setPlayingId(null);
      audio.onerror = () => setPlayingId(null);
      audioRef.current = audio;
      setPlayingId(id);
      audio.play().catch(() => setPlayingId(null));
    },
    [playingId]
  );

  return { playingId, toggle };
}
