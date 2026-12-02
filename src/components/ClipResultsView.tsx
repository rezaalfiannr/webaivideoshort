import {useEffect, useState} from 'react';
import {Pause, Play, Scissors, SlidersHorizontal} from 'lucide-react';
import {ClipItem, VideoSource} from '../types/clip';
import {formatTimecode} from '../utils/time';
import {VideoCanvasPlayer} from './VideoCanvasPlayer';

interface ClipResultsViewProps {
  source: VideoSource;
  clips: ClipItem[];
  onEditClip: (clipId: string) => void;
}

type ClipFilter = 'all' | 'top' | 'short';

export function ClipResultsView({source, clips, onEditClip}: ClipResultsViewProps) {
  const [filter, setFilter] = useState<ClipFilter>('all');
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const [previewTimes, setPreviewTimes] = useState<Record<string, number>>({});

  // Lightweight playback clock for whichever card preview is currently playing
  useEffect(() => {
    if (!playingClipId) return;
    const activeClip = clips.find((c) => c.id === playingClipId);
    if (!activeClip) return;

    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;

      setPreviewTimes((prev) => {
        const current = prev[playingClipId] ?? activeClip.trimStart;
        let next = current + dt;
        if (next >= activeClip.trimEnd) {
          next = activeClip.trimStart;
        }
        return {...prev, [playingClipId]: next};
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playingClipId, clips]);

  const filteredClips = clips.filter((clip) => {
    const effectiveDur = clip.trimEnd - clip.trimStart;
    if (filter === 'top') return clip.viralityScore >= 90;
    if (filter === 'short') return effectiveDur <= 30;
    return true;
  });

  const toggleCardPlay = (clip: ClipItem) => {
    if (playingClipId === clip.id) {
      setPlayingClipId(null);
    } else {
      setPreviewTimes((prev) => ({
        ...prev,
        [clip.id]: prev[clip.id] ?? clip.trimStart,
      }));
      setPlayingClipId(clip.id);
    }
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      {/* Header & Filter Bar */}
      <div className="mb-8 flex flex-col gap-4 border-b border-white/8 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-zinc-400">
            Hasil pemotongan AI · {clips.length} klip vertikal siap edit
          </p>
          <h1 className="mt-1 truncate font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {source.title}
          </h1>
        </div>

        {/* Interactive segmented filter control */}
        <div className="flex items-center gap-1 self-start rounded-lg border border-white/10 bg-[#12141A] p-1 shrink-0">
          {[
            {id: 'all' as const, label: `Semua (${clips.length})`},
            {id: 'top' as const, label: 'Skor 90+'},
            {id: 'short' as const, label: 'Durasi ≤ 30d'},
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty filter state */}
      {filteredClips.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#12141A] py-16 text-center">
          <SlidersHorizontal className="mb-3 h-8 w-8 text-zinc-500" aria-hidden="true" />
          <p className="text-sm font-medium text-zinc-200">
            Tidak ada klip pada filter ini
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-4 rounded-lg bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 cursor-pointer"
          >
            Tampilkan Semua Klip
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredClips.map((clip) => {
            const isPlaying = playingClipId === clip.id;
            const effectiveDuration = Math.max(1, clip.trimEnd - clip.trimStart);
            const currentPreviewTime = previewTimes[clip.id] ?? clip.trimStart + 1.2;

            return (
              <article
                key={clip.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#12141A] transition-colors hover:border-white/20"
              >
                {/* 9:16 Video Preview Frame */}
                <div className="relative overflow-hidden bg-black">
                  <VideoCanvasPlayer
                    clip={clip}
                    currentTime={currentPreviewTime}
                    isPlaying={isPlaying}
                    compact
                    onTogglePlay={() => toggleCardPlay(clip)}
                  />

                  {/* Interactive Play/Pause Overlay Button */}
                  <button
                    type="button"
                    aria-label={isPlaying ? `Jeda preview ${clip.title}` : `Putar preview ${clip.title}`}
                    onClick={() => toggleCardPlay(clip)}
                    className={`absolute bottom-3 right-3 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur-xs transition-transform hover:scale-105 hover:bg-[#3B82F6] cursor-pointer ${
                      isPlaying ? 'opacity-90' : 'opacity-100'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Card Details */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    {/* Clean unboxed metadata row */}
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                      <span className="font-medium text-emerald-400 font-mono-time">
                        Skor Viralitas {clip.viralityScore}/100
                      </span>
                      <span className="font-mono-time text-zinc-300">
                        {formatTimecode(effectiveDuration, false)} · 9:16
                      </span>
                    </div>

                    {/* Virality progress hairline */}
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/8">
                      <div
                        style={{width: `${clip.viralityScore}%`}}
                        className="h-full rounded-full bg-emerald-500"
                      />
                    </div>

                    {/* Hook Title */}
                    <h2 className="mt-3 font-display text-base font-semibold leading-snug text-white line-clamp-2">
                      {clip.title}
                    </h2>

                    {/* Short insight */}
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                      {clip.viralityReason}
                    </p>
                  </div>

                  {/* Primary Action */}
                  <button
                    type="button"
                    onClick={() => {
                      setPlayingClipId(null);
                      onEditClip(clip.id);
                    }}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#1C202B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3B82F6] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <Scissors className="h-4 w-4" aria-hidden="true" />
                    <span>Edit Subtitle &amp; Export</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
