import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {SUBTITLE_FONT_OPTIONS, SUBTITLE_PRESETS} from '../data/mockClips';
import {ClipItem, SubtitleBackgroundMode, SubtitleStyle, TranscriptSegment} from '../types/clip';
import {formatTimecode, getActiveSubtitleDisplay} from '../utils/time';
import {VideoCanvasPlayer} from './VideoCanvasPlayer';

interface ClipEditorWorkspaceProps {
  clip: ClipItem;
  onUpdateClip: (updated: ClipItem) => void;
  onResetClip: (clipId: string) => void;
  onBackToResults: () => void;
}

const TEXT_SWATCHES = ['#FFFFFF', '#F8FAFC', '#FDE047', '#38BDF8', '#E2E8F0'];
const HIGHLIGHT_SWATCHES = ['#FACC15', '#3B82F6', '#34D399', '#FB923C', '#F43F5E'];
const BG_SWATCHES = ['#090A0D', '#18181B', '#1E3A8A', '#064E3B', '#7C2D12'];

export function ClipEditorWorkspace({
  clip,
  onUpdateClip,
  onResetClip,
  onBackToResults,
}: ClipEditorWorkspaceProps) {
  const [currentTime, setCurrentTime] = useState<number>(clip.trimStart);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [segmentQuery, setSegmentQuery] = useState('');
  const [dragMode, setDragMode] = useState<'playhead' | 'trimStart' | 'trimEnd' | null>(null);

  const timelineRef = useRef<HTMLDivElement | null>(null);

  // Keep currentTime inside trim bounds whenever user switches clip
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(clip.trimStart);
  }, [clip.id]);

  // Frame-accurate playback clock
  useEffect(() => {
    if (!isPlaying) return;
    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= clip.trimEnd) {
          return clip.trimStart;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, clip.trimStart, clip.trimEnd]);

  // Spacebar shortcut to toggle play/pause when not typing in inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeSegmentId = useMemo(() => {
    return getActiveSubtitleDisplay(
      clip.segments,
      currentTime,
      clip.subtitleStyle.maxWordsPerChunk
    ).activeSegmentId;
  }, [clip.segments, currentTime, clip.subtitleStyle.maxWordsPerChunk]);

  const updateStyle = (patch: Partial<SubtitleStyle>) => {
    onUpdateClip({
      ...clip,
      subtitleStyle: {
        ...clip.subtitleStyle,
        ...patch,
      },
    });
  };

  const updateSegmentText = (segId: string, newText: string) => {
    onUpdateClip({
      ...clip,
      segments: clip.segments.map((s) => (s.id === segId ? {...s, text: newText} : s)),
    });
  };

  const nudgeSegmentTiming = (segId: string, field: 'start' | 'end', delta: number) => {
    onUpdateClip({
      ...clip,
      segments: clip.segments.map((s) => {
        if (s.id !== segId) return s;
        if (field === 'start') {
          const nextStart = Math.max(0, Math.min(s.end - 0.4, Number((s.start + delta).toFixed(1))));
          return {...s, start: nextStart};
        }
        const nextEnd = Math.min(
          clip.duration,
          Math.max(s.start + 0.4, Number((s.end + delta).toFixed(1)))
        );
        return {...s, end: nextEnd};
      }),
    });
  };

  const splitSegment = (seg: TranscriptSegment) => {
    const words = seg.text.trim().split(/\s+/).filter(Boolean);
    if (words.length < 2) return;
    const midWord = Math.ceil(words.length / 2);
    const midTime = Number(((seg.start + seg.end) / 2).toFixed(1));

    const first: TranscriptSegment = {
      ...seg,
      end: midTime,
      text: words.slice(0, midWord).join(' '),
    };
    const second: TranscriptSegment = {
      id: `${seg.id}-split-${Date.now()}`,
      start: midTime,
      end: seg.end,
      text: words.slice(midWord).join(' '),
    };

    const idx = clip.segments.findIndex((s) => s.id === seg.id);
    const nextSegments = [...clip.segments];
    nextSegments.splice(idx, 1, first, second);
    onUpdateClip({...clip, segments: nextSegments});
  };

  const deleteSegment = (segId: string) => {
    if (clip.segments.length <= 1) return;
    onUpdateClip({
      ...clip,
      segments: clip.segments.filter((s) => s.id !== segId),
    });
  };

  const addNewSegment = () => {
    const lastSeg = clip.segments[clip.segments.length - 1];
    const start = lastSeg ? Math.min(clip.duration - 1.5, lastSeg.end) : 0;
    const end = Math.min(clip.duration, Number((start + 3).toFixed(1)));
    const newSeg: TranscriptSegment = {
      id: `seg-${Date.now()}`,
      start: Number(start.toFixed(1)),
      end: Math.max(Number((start + 0.8).toFixed(1)), end),
      text: 'Teks subtitle baru di sini...',
    };
    onUpdateClip({
      ...clip,
      segments: [...clip.segments, newSeg],
    });
    setCurrentTime(newSeg.start + 0.1);
  };

  // Interactive timeline pointer scrubbing & trimming
  const handleTimelinePointer = useCallback(
    (clientX: number, mode: 'playhead' | 'trimStart' | 'trimEnd') => {
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const targetSec = Number((ratio * clip.duration).toFixed(1));

      if (mode === 'playhead') {
        const clamped = Math.min(clip.trimEnd, Math.max(clip.trimStart, targetSec));
        setCurrentTime(clamped);
      } else if (mode === 'trimStart') {
        const nextStart = Math.min(clip.trimEnd - 2, Math.max(0, targetSec));
        onUpdateClip({...clip, trimStart: nextStart});
        if (currentTime < nextStart) setCurrentTime(nextStart);
      } else if (mode === 'trimEnd') {
        const nextEnd = Math.max(clip.trimStart + 2, Math.min(clip.duration, targetSec));
        onUpdateClip({...clip, trimEnd: nextEnd});
        if (currentTime > nextEnd) setCurrentTime(nextEnd);
      }
    },
    [clip, currentTime, onUpdateClip]
  );

  useEffect(() => {
    if (!dragMode) return;
    const onMove = (e: PointerEvent) => handleTimelinePointer(e.clientX, dragMode);
    const onUp = () => setDragMode(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragMode, handleTimelinePointer]);

  // Deterministic waveform bars for timeline visualization
  const waveformBars = useMemo(() => {
    return Array.from({length: 68}, (_, i) => {
      const val = Math.abs(Math.sin(i * 0.65 + 1.3) * 0.65 + Math.cos(i * 1.45) * 0.35);
      return Math.max(18, Math.min(95, Math.round(val * 100)));
    });
  }, []);

  const filteredSegments = useMemo(() => {
    const q = segmentQuery.trim().toLowerCase();
    if (!q) return clip.segments;
    return clip.segments.filter((s) => s.text.toLowerCase().includes(q));
  }, [clip.segments, segmentQuery]);

  const effectiveDuration = Math.max(0.5, clip.trimEnd - clip.trimStart);
  const playheadPct = (currentTime / clip.duration) * 100;
  const trimStartPct = (clip.trimStart / clip.duration) * 100;
  const trimEndPct = (clip.trimEnd / clip.duration) * 100;

  return (
    <div className="flex flex-col bg-[#090A0D] lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
      {/* Compact Workspace Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 bg-[#0E1015] px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onBackToResults();
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/8 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hasil Klip</span>
          </button>

          <span className="text-zinc-700" aria-hidden="true">
            /
          </span>

          <input
            type="text"
            aria-label="Judul klip"
            value={clip.title}
            onChange={(e) => onUpdateClip({...clip, title: e.target.value})}
            className="min-w-[180px] max-w-[380px] truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-white hover:border-white/10 focus:border-[#3B82F6] focus:bg-[#141720] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="hidden sm:inline font-mono-time">
            9:16 · 1080×1920 · Durasi {formatTimecode(effectiveDuration, false)}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onResetClip(clip.id);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#141720] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Editan</span>
          </button>
        </div>
      </div>

      {/* Main 3-Panel Studio Grid */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 lg:overflow-hidden">
        {/* PANEL KIRI: Transcript Segments List */}
        <aside className="flex flex-col border-b border-white/8 bg-[#101218] lg:col-span-4 xl:col-span-3 lg:border-b-0 lg:border-r lg:overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                Segmen Transkrip
              </h2>
              <p className="text-[11px] text-zinc-400">
                Klik timestamp untuk lompat, ketik untuk ubah teks
              </p>
            </div>
            <button
              type="button"
              onClick={addNewSegment}
              className="inline-flex items-center gap-1 rounded-md bg-white/8 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#3B82F6] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Segmen</span>
            </button>
          </div>

          {/* Segment Search */}
          <div className="border-b border-white/8 px-4 py-2.5">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={segmentQuery}
                onChange={(e) => setSegmentQuery(e.target.value)}
                placeholder="Cari kata di transkrip..."
                className="w-full rounded-md border border-white/8 bg-[#090A0D] py-1.5 pl-8 pr-3 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          {/* Scrollable Segments */}
          <div className="flex-1 space-y-2 overflow-y-auto p-3 max-h-[420px] lg:max-h-none">
            {filteredSegments.map((seg) => {
              const isActive = activeSegmentId === seg.id;
              const isTrimmedOut = seg.end <= clip.trimStart || seg.start >= clip.trimEnd;

              return (
                <div
                  key={seg.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    isActive
                      ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                      : isTrimmedOut
                        ? 'border-white/5 bg-[#0B0C10] opacity-50'
                        : 'border-white/8 bg-[#141720] hover:border-white/15'
                  }`}
                >
                  {/* Timestamp Row & Quick Actions */}
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentTime(
                          Math.min(clip.trimEnd, Math.max(clip.trimStart, seg.start + 0.05))
                        );
                      }}
                      className={`font-mono-time text-xs font-medium transition-colors cursor-pointer ${
                        isActive ? 'text-[#60A5FA]' : 'text-zinc-400 hover:text-white'
                      }`}
                      title="Klik untuk memutar dari waktu ini"
                    >
                      {formatTimecode(seg.start)} – {formatTimecode(seg.end)}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Mundurkan mulai -0.2 detik"
                        onClick={() => nudgeSegmentTiming(seg.id, 'start', -0.2)}
                        className="rounded px-1.5 py-0.5 text-[10px] font-mono-time text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        -0.2s
                      </button>
                      <button
                        type="button"
                        title="Majukan akhir +0.2 detik"
                        onClick={() => nudgeSegmentTiming(seg.id, 'end', 0.2)}
                        className="rounded px-1.5 py-0.5 text-[10px] font-mono-time text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        +0.2s
                      </button>
                      <button
                        type="button"
                        title="Pisah segmen menjadi dua"
                        onClick={() => splitSegment(seg)}
                        className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <Scissors className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        title="Hapus segmen"
                        disabled={clip.segments.length <= 1}
                        onClick={() => deleteSegment(seg.id)}
                        className="rounded p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Editable Textarea */}
                  <textarea
                    rows={2}
                    value={seg.text}
                    aria-label={`Teks segmen ${formatTimecode(seg.start)}`}
                    onFocus={() => setCurrentTime(Math.max(clip.trimStart, seg.start + 0.05))}
                    onChange={(e) => updateSegmentText(seg.id, e.target.value)}
                    className="w-full resize-none rounded-md border border-white/8 bg-[#090A0D] px-2.5 py-1.5 text-sm leading-snug text-zinc-100 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </aside>

        {/* PANEL TENGAH: 9:16 Video Canvas + Transport + Interactive Trim Timeline */}
        <section className="flex flex-col justify-between bg-[#090A0D] lg:col-span-5 xl:col-span-6 lg:overflow-hidden">
          {/* Canvas Preview Area */}
          <div className="flex flex-1 flex-col items-center justify-center p-4 sm:p-5 overflow-hidden">
            <div className="relative w-full max-w-[260px] sm:max-w-[290px] xl:max-w-[310px] overflow-hidden rounded-xl border border-white/12 bg-black shadow-2xl">
              <VideoCanvasPlayer
                clip={clip}
                currentTime={currentTime}
                isPlaying={isPlaying}
                muted={isMuted}
                showSafeZone={showSafeZone}
                onTogglePlay={() => setIsPlaying((p) => !p)}
              />
            </div>

            {/* Playback Transport Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-4">
              <button
                type="button"
                aria-label="Mundur 5 detik"
                onClick={() =>
                  setCurrentTime((t) => Math.max(clip.trimStart, Number((t - 5).toFixed(1))))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#141720] text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label={isPlaying ? 'Jeda video' : 'Putar video'}
                onClick={() => setIsPlaying((p) => !p)}
                className="flex h-10 w-12 items-center justify-center rounded-lg bg-[#3B82F6] text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                aria-label="Maju 5 detik"
                onClick={() =>
                  setCurrentTime((t) => Math.min(clip.trimEnd, Number((t + 5).toFixed(1))))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#141720] text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="mx-1 font-mono-time text-xs text-zinc-300">
                <span className="text-white font-semibold">{formatTimecode(currentTime)}</span>
                <span className="text-zinc-600"> / </span>
                <span>{formatTimecode(clip.duration)}</span>
              </div>

              <button
                type="button"
                aria-label={isMuted ? 'Aktifkan suara' : 'Bisukan suara'}
                onClick={() => setIsMuted((m) => !m)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#141720] text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowSafeZone((s) => !s)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  showSafeZone
                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#60A5FA]'
                    : 'border-white/10 bg-[#141720] text-zinc-300 hover:text-white'
                }`}
              >
                {showSafeZone ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Safe Zone</span>
              </button>
            </div>
          </div>

          {/* Interactive Timeline & Clip Trimming Bar */}
          <div className="border-t border-white/8 bg-[#101218] px-4 py-3 sm:px-5">
            <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
              <div className="flex items-center gap-3 font-mono-time">
                <span>Potong Awal: {formatTimecode(clip.trimStart)}</span>
                <span aria-hidden="true">·</span>
                <span>Potong Akhir: {formatTimecode(clip.trimEnd)}</span>
              </div>
              <span className="font-mono-time font-medium text-zinc-200">
                Durasi Aktif: {formatTimecode(effectiveDuration)}
              </span>
            </div>

            {/* Interactive Scrub + Trim Track */}
            <div
              ref={timelineRef}
              onPointerDown={(e) => {
                setDragMode('playhead');
                handleTimelinePointer(e.clientX, 'playhead');
              }}
              className="relative h-16 w-full select-none overflow-hidden rounded-lg border border-white/10 bg-[#090A0D] cursor-pointer"
            >
              {/* Waveform Layer */}
              <div className="absolute inset-x-0 top-1.5 bottom-6 flex items-center justify-between gap-[2px] px-1 opacity-75">
                {waveformBars.map((heightPct, idx) => (
                  <span
                    key={idx}
                    style={{height: `${heightPct}%`}}
                    className="flex-1 rounded-full bg-zinc-600/70"
                  />
                ))}
              </div>

              {/* Transcript Segment Track */}
              <div className="absolute inset-x-0 bottom-1 h-4">
                {clip.segments.map((seg) => {
                  const left = (seg.start / clip.duration) * 100;
                  const width = Math.max(1.5, ((seg.end - seg.start) / clip.duration) * 100);
                  const isActive = seg.id === activeSegmentId;
                  return (
                    <div
                      key={seg.id}
                      style={{left: `${left}%`, width: `${width}%`}}
                      title={seg.text}
                      className={`absolute top-0 h-full rounded-[3px] border px-1 text-[9px] leading-4 truncate ${
                        isActive
                          ? 'border-[#60A5FA] bg-[#3B82F6]/35 text-white'
                          : 'border-white/10 bg-white/10 text-zinc-300'
                      }`}
                    >
                      {seg.text}
                    </div>
                  );
                })}
              </div>

              {/* Dimmed Trimmed-Out Zones */}
              <div
                style={{width: `${trimStartPct}%`}}
                className="pointer-events-none absolute inset-y-0 left-0 bg-black/70"
              />
              <div
                style={{width: `${100 - trimEndPct}%`}}
                className="pointer-events-none absolute inset-y-0 right-0 bg-black/70"
              />

              {/* Active Trim Frame Border */}
              <div
                style={{
                  left: `${trimStartPct}%`,
                  width: `${Math.max(1, trimEndPct - trimStartPct)}%`,
                }}
                className="pointer-events-none absolute inset-y-0 border-y-2 border-[#3B82F6]/80"
              />

              {/* Draggable Trim In Handle */}
              <div
                role="slider"
                aria-label="Titik potong awal"
                aria-valuemin={0}
                aria-valuemax={clip.trimEnd - 2}
                aria-valuenow={clip.trimStart}
                tabIndex={0}
                style={{left: `${trimStartPct}%`}}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDragMode('trimStart');
                }}
                className="absolute inset-y-0 z-20 flex w-3 -translate-x-1/2 cursor-ew-resize items-center justify-center bg-[#3B82F6]"
              >
                <span className="h-5 w-[2px] rounded-full bg-white" />
              </div>

              {/* Draggable Trim Out Handle */}
              <div
                role="slider"
                aria-label="Titik potong akhir"
                aria-valuemin={clip.trimStart + 2}
                aria-valuemax={clip.duration}
                aria-valuenow={clip.trimEnd}
                tabIndex={0}
                style={{left: `${trimEndPct}%`}}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDragMode('trimEnd');
                }}
                className="absolute inset-y-0 z-20 flex w-3 -translate-x-1/2 cursor-ew-resize items-center justify-center bg-[#3B82F6]"
              >
                <span className="h-5 w-[2px] rounded-full bg-white" />
              </div>

              {/* Playhead Needle */}
              <div
                style={{left: `${playheadPct}%`}}
                className="pointer-events-none absolute inset-y-0 z-30 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
              >
                <div className="mx-auto -mt-0.5 h-2.5 w-2.5 -translate-x-[4px] rotate-45 bg-white" />
              </div>
            </div>
          </div>
        </section>

        {/* PANEL KANAN: Subtitle Style Controls */}
        <aside className="flex flex-col border-t border-white/8 bg-[#101218] lg:col-span-3 lg:border-t-0 lg:border-l lg:overflow-hidden">
          <div className="border-b border-white/8 px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-white">Gaya Subtitle</h2>
            <p className="text-[11px] text-zinc-400">
              Pratinjau langsung pada canvas 9:16
            </p>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {/* Quick Presets */}
            <div>
              <span className="mb-2 block text-xs font-medium text-zinc-300">Preset Cepat</span>
              <div className="grid grid-cols-2 gap-2">
                {SUBTITLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateStyle(preset.style)}
                    className="rounded-lg border border-white/10 bg-[#141720] px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:border-[#3B82F6] hover:text-white cursor-pointer"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-white/8" />

            {/* Font Family & Size */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="subtitle-font-select"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Jenis Font
                </label>
                <select
                  id="subtitle-font-select"
                  value={clip.subtitleStyle.fontFamily}
                  onChange={(e) => updateStyle({fontFamily: e.target.value})}
                  className="w-full rounded-lg border border-white/10 bg-[#090A0D] px-3 py-2 text-xs font-medium text-white focus:border-[#3B82F6] focus:outline-none cursor-pointer"
                >
                  {SUBTITLE_FONT_OPTIONS.map((font) => (
                    <option key={font.value} value={font.value}>
                      {font.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">Ukuran Teks</span>
                  <span className="font-mono-time text-zinc-400">
                    {clip.subtitleStyle.fontSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={36}
                  step={1}
                  value={clip.subtitleStyle.fontSize}
                  onChange={(e) => updateStyle({fontSize: Number(e.target.value)})}
                  className="studio-slider w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateStyle({uppercase: !clip.subtitleStyle.uppercase})}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    clip.subtitleStyle.uppercase
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                      : 'border-white/10 bg-[#090A0D] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  HURUF KAPITAL
                </button>
                <button
                  type="button"
                  onClick={() => updateStyle({strokeEnabled: !clip.subtitleStyle.strokeEnabled})}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    clip.subtitleStyle.strokeEnabled
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                      : 'border-white/10 bg-[#090A0D] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Garis Tepi
                </button>
              </div>
            </div>

            <div className="h-px bg-white/8" />

            {/* Colors: Primary & Active Word Highlight */}
            <div className="space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">Warna Teks Utama</span>
                  <span className="font-mono-time text-zinc-400">
                    {clip.subtitleStyle.textColor.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {TEXT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Pilih warna teks ${hex}`}
                      onClick={() => updateStyle({textColor: hex})}
                      style={{backgroundColor: hex}}
                      className={`h-7 w-7 rounded-md border transition-transform cursor-pointer ${
                        clip.subtitleStyle.textColor.toLowerCase() === hex.toLowerCase()
                          ? 'scale-110 border-[#3B82F6] ring-2 ring-[#3B82F6]/50'
                          : 'border-white/20'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Warna teks kustom"
                    value={clip.subtitleStyle.textColor}
                    onChange={(e) => updateStyle({textColor: e.target.value})}
                    className="h-7 w-8 cursor-pointer rounded border border-white/15 bg-transparent p-0"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">Sorotan Kata Aktif</span>
                  <span className="font-mono-time text-zinc-400">
                    {clip.subtitleStyle.highlightColor.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {HIGHLIGHT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Pilih warna sorotan ${hex}`}
                      onClick={() => updateStyle({highlightColor: hex})}
                      style={{backgroundColor: hex}}
                      className={`h-7 w-7 rounded-md border transition-transform cursor-pointer ${
                        clip.subtitleStyle.highlightColor.toLowerCase() === hex.toLowerCase()
                          ? 'scale-110 border-white ring-2 ring-white/40'
                          : 'border-white/20'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Warna sorotan kustom"
                    value={clip.subtitleStyle.highlightColor}
                    onChange={(e) => updateStyle({highlightColor: e.target.value})}
                    className="h-7 w-8 cursor-pointer rounded border border-white/15 bg-transparent p-0"
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-white/8" />

            {/* Background Mode */}
            <div className="space-y-3">
              <span className="block text-xs font-medium text-zinc-300">
                Latar Belakang Teks
              </span>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#090A0D] p-1 border border-white/8">
                {(
                  [
                    {id: 'none', label: 'Tanpa Latar'},
                    {id: 'translucent', label: 'Transparan'},
                    {id: 'solid', label: 'Kotak Solid'},
                    {id: 'pill-word', label: 'Sorot Kata'},
                  ] as {id: SubtitleBackgroundMode; label: string}[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => updateStyle({backgroundMode: mode.id})}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      clip.subtitleStyle.backgroundMode === mode.id
                        ? 'bg-[#1D202A] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {clip.subtitleStyle.backgroundMode !== 'none' && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-2">
                    {BG_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Pilih warna latar ${hex}`}
                        onClick={() => updateStyle({backgroundColor: hex})}
                        style={{backgroundColor: hex}}
                        className={`h-6 w-6 rounded border cursor-pointer ${
                          clip.subtitleStyle.backgroundColor.toLowerCase() === hex.toLowerCase()
                            ? 'border-white ring-1 ring-white'
                            : 'border-white/20'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Warna latar kustom"
                      value={clip.subtitleStyle.backgroundColor}
                      onChange={(e) => updateStyle({backgroundColor: e.target.value})}
                      className="h-6 w-7 cursor-pointer rounded border border-white/15 bg-transparent p-0"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-zinc-400">Opasitas Latar</span>
                      <span className="font-mono-time text-zinc-300">
                        {Math.round(clip.subtitleStyle.backgroundOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={clip.subtitleStyle.backgroundOpacity}
                      onChange={(e) =>
                        updateStyle({backgroundOpacity: Number(e.target.value)})
                      }
                      className="studio-slider w-full"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="h-px bg-white/8" />

            {/* Vertical Position & Words per chunk */}
            <div className="space-y-4 pb-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">Posisi Vertikal</span>
                  <span className="font-mono-time text-zinc-400">
                    {clip.subtitleStyle.verticalPosition}%
                  </span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={86}
                  step={1}
                  value={clip.subtitleStyle.verticalPosition}
                  onChange={(e) => updateStyle({verticalPosition: Number(e.target.value)})}
                  className="studio-slider w-full"
                />
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {[
                    {label: 'Atas', value: 20, Icon: ChevronUp},
                    {label: 'Tengah', value: 50, Icon: null},
                    {label: 'Bawah', value: 76, Icon: ChevronDown},
                  ].map((pos) => (
                    <button
                      key={pos.label}
                      type="button"
                      onClick={() => updateStyle({verticalPosition: pos.value})}
                      className={`inline-flex items-center justify-center gap-1 rounded-md border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        Math.abs(clip.subtitleStyle.verticalPosition - pos.value) <= 4
                          ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                          : 'border-white/10 bg-[#090A0D] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {pos.Icon && <pos.Icon className="h-3 w-3" aria-hidden="true" />}
                      <span>{pos.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">Maks. Kata per Tampilan</span>
                  <span className="font-mono-time text-zinc-400">
                    {clip.subtitleStyle.maxWordsPerChunk} kata
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={6}
                  step={1}
                  value={clip.subtitleStyle.maxWordsPerChunk}
                  onChange={(e) => updateStyle({maxWordsPerChunk: Number(e.target.value)})}
                  className="studio-slider w-full"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
