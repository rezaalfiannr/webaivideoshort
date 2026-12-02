import {useEffect, useRef, useState} from 'react';
import {
  Check,
  FileVideo,
  Link2,
  Loader2,
  Scissors,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import {SAMPLE_VIDEO_SOURCES} from '../data/mockClips';
import {VideoSource} from '../types/clip';
import {formatTimecode} from '../utils/time';

interface UploadDashboardProps {
  onGenerateComplete: (source: VideoSource) => void;
}

const PROCESSING_STEPS = [
  {
    id: 1,
    title: '1. Mentranskrip audio',
    detail: 'Mengenali ucapan pembicara dan menyusun timestamp kata per kata.',
  },
  {
    id: 2,
    title: '2. Mencari momen penting',
    detail: 'Menganalisis hook pembuka, ketegangan cerita, dan skor retensi.',
  },
  {
    id: 3,
    title: '3. Memotong video',
    detail: 'Menyesuaikan bingkai vertikal 9:16 dan menyelaraskan segmen klip.',
  },
];

export function UploadDashboard({onGenerateComplete}: UploadDashboardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    sizeMb: string;
    duration: number;
    objectUrl: string;
  } | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [selectedSampleId, setSelectedSampleId] = useState<string>(SAMPLE_VIDEO_SOURCES[0].id);
  const [targetDuration, setTargetDuration] = useState<'short' | 'auto' | 'deep'>('auto');
  const [language, setLanguage] = useState<'id' | 'en' | 'mix'>('id');

  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileSelected = (file: File) => {
    setErrorMessage(null);
    if (!file.type.startsWith('video/')) {
      setErrorMessage('Format berkas belum didukung. Pilih berkas video MP4, WebM, atau MOV.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = objectUrl;

    tempVideo.onloadedmetadata = () => {
      setSelectedFile({
        name: file.name,
        sizeMb: (file.size / (1024 * 1024)).toFixed(1),
        duration: Number.isFinite(tempVideo.duration) ? tempVideo.duration : 60,
        objectUrl,
      });
      setVideoUrl('');
    };

    tempVideo.onerror = () => {
      setSelectedFile({
        name: file.name,
        sizeMb: (file.size / (1024 * 1024)).toFixed(1),
        duration: 90,
        objectUrl,
      });
      setVideoUrl('');
    };
  };

  useEffect(() => {
    if (!isGenerating) return;

    const startTime = performance.now();
    const totalMs = 2800; // Fast, responsive 3-stage pipeline preview
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setProgressPercent(pct);

      if (pct < 36) {
        setActiveStepIndex(0);
      } else if (pct < 72) {
        setActiveStepIndex(1);
      } else {
        setActiveStepIndex(2);
      }

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        const sample =
          SAMPLE_VIDEO_SOURCES.find((s) => s.id === selectedSampleId) ?? SAMPLE_VIDEO_SOURCES[0];

        let finalSource: VideoSource;
        if (selectedFile) {
          finalSource = {
            title: selectedFile.name.replace(/\.[^/.]+$/, ''),
            originType: 'file',
            urlOrName: selectedFile.name,
            totalDuration: selectedFile.duration,
            fileObjectUrl: selectedFile.objectUrl,
          };
        } else if (videoUrl.trim()) {
          finalSource = {
            title: extractTitleFromUrl(videoUrl.trim()),
            originType: 'url',
            urlOrName: videoUrl.trim(),
            totalDuration: 1840,
          };
        } else {
          finalSource = sample.source;
        }

        setIsGenerating(false);
        onGenerateComplete(finalSource);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isGenerating, onGenerateComplete, selectedFile, selectedSampleId, videoUrl]);

  const handleStartGenerate = () => {
    setErrorMessage(null);
    setProgressPercent(0);
    setActiveStepIndex(0);
    setIsGenerating(true);
  };

  const activeSample =
    SAMPLE_VIDEO_SOURCES.find((s) => s.id === selectedSampleId) ?? SAMPLE_VIDEO_SOURCES[0];

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:py-12">
      {/* Page Title */}
      <div className="mb-8 max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
          Potong video panjang jadi short vertikal siap unggah
        </h1>
        <p className="mt-3 text-base text-zinc-400 leading-relaxed">
          Unggah file MP4 atau tempel tautan video panjang Anda. ClipKilat AI menemukan momen paling
          menarik, membingkainya ke rasio 9:16, dan menyiapkan subtitle yang bebas Anda sunting.
        </p>
      </div>

      {/* Main 2-column studio workbench */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left column: Upload & URL input */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-white/10 bg-[#12141A] p-6">
          <div>
            {/* Drag and Drop MP4 Box */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => !isGenerating && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isGenerating) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isGenerating) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (isGenerating) return;
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileSelected(file);
              }}
              className={`group flex min-h-[210px] flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                isDragging
                  ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                  : selectedFile
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-white/15 bg-[#0D0F14] hover:border-white/30 hover:bg-[#151821]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelected(file);
                }}
              />

              {selectedFile ? (
                <div className="flex flex-col items-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                    <FileVideo className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-white">{selectedFile.name}</p>
                  <p className="mt-1 text-xs text-zinc-400 font-mono-time">
                    {selectedFile.sizeMb} MB · Durasi {formatTimecode(selectedFile.duration, false)}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ganti file video</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-white/5 text-zinc-300 group-hover:bg-[#3B82F6]/15 group-hover:text-[#60A5FA] transition-colors">
                    <UploadCloud className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    Seret &amp; lepas file MP4 di sini, atau klik untuk memilih
                  </p>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Mendukung MP4, MOV, dan WebM hingga resolusi 4K · Pemrosesan rasio 9:16 otomatis
                  </p>
                </>
              )}
            </div>

            {errorMessage && (
              <p className="mt-3 text-xs font-medium text-rose-400" role="alert">
                {errorMessage}
              </p>
            )}

            {/* Divider */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/8" />
              <span className="text-xs text-zinc-500">atau tempel tautan video</span>
              <div className="h-px flex-1 bg-white/8" />
            </div>

            {/* URL Input */}
            <div>
              <label htmlFor="video-url-input" className="mb-2 block text-xs font-medium text-zinc-300">
                Link URL Video (YouTube, Podcast, Google Drive)
              </label>
              <div className="relative flex items-center">
                <Link2
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  id="video-url-input"
                  type="url"
                  disabled={isGenerating}
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    if (e.target.value.trim()) setSelectedFile(null);
                  }}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-white/10 bg-[#0D0F14] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>

            {/* Quick Sample Video Selector */}
            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-zinc-400">
                Atau uji coba langsung dengan materi contoh realistis:
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_VIDEO_SOURCES.map((sample) => {
                  const selected =
                    !selectedFile && !videoUrl.trim() && selectedSampleId === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => {
                        setSelectedFile(null);
                        setVideoUrl('');
                        setSelectedSampleId(sample.id);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                          : 'border-white/10 bg-[#0D0F14] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                      }`}
                    >
                      {sample.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Preferences + Primary CTA */}
          <div className="mt-6 border-t border-white/8 pt-5">
            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Target Durasi Klip
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0D0F14] p-1 border border-white/8">
                  {[
                    {id: 'short' as const, label: '< 30d'},
                    {id: 'auto' as const, label: '30–60d'},
                    {id: 'deep' as const, label: '60–90d'},
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setTargetDuration(opt.id)}
                      className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        targetDuration === opt.id
                          ? 'bg-[#1D202A] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Bahasa Transkrip
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0D0F14] p-1 border border-white/8">
                  {[
                    {id: 'id' as const, label: 'Indonesia'},
                    {id: 'en' as const, label: 'Inggris'},
                    {id: 'mix' as const, label: 'ID + EN'},
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setLanguage(opt.id)}
                      className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        language === opt.id
                          ? 'bg-[#1D202A] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleStartGenerate}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Memproses Video ({progressPercent}%)</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Clips</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right column: 3-stage pipeline progress & source summary */}
        <aside className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-white/10 bg-[#12141A] p-6">
          <div>
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Alur Pemrosesan AI
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {isGenerating
                    ? 'Sedang mengekstrak klip vertikal 9:16...'
                    : 'Siap memproses sumber video yang dipilih'}
                </p>
              </div>
              <span className="font-mono-time text-sm font-semibold text-[#60A5FA]">
                {isGenerating ? `${progressPercent}%` : '0%'}
              </span>
            </div>

            {/* Active source summary */}
            <div className="mt-4 border-b border-white/8 pb-4">
              <span className="block text-xs text-zinc-500">Sumber aktif</span>
              <p className="mt-1 truncate text-sm font-medium text-zinc-100">
                {selectedFile
                  ? selectedFile.name
                  : videoUrl.trim()
                    ? videoUrl.trim()
                    : activeSample.source.title}
              </p>
              <p className="mt-1 text-xs text-zinc-400 font-mono-time">
                {selectedFile
                  ? `Berkas Lokal · ${selectedFile.sizeMb} MB · ${formatTimecode(selectedFile.duration, false)}`
                  : videoUrl.trim()
                    ? 'Tautan Video · Resolusi Otomatis 9:16'
                    : `Contoh Studio · ${formatTimecode(activeSample.source.totalDuration, false)}`}
              </p>
            </div>

            {/* Overall Progress Bar */}
            <div className="mt-5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                <div
                  style={{width: `${progressPercent}%`}}
                  className="h-full rounded-full bg-[#3B82F6] transition-all duration-150 ease-out"
                />
              </div>
            </div>

            {/* 3-stage pipeline breakdown */}
            <div className="mt-6 space-y-4">
              {PROCESSING_STEPS.map((step, index) => {
                const isDone = isGenerating && activeStepIndex > index;
                const isCurrent = isGenerating && activeStepIndex === index;

                return (
                  <div
                    key={step.id}
                    className={`flex items-start gap-3.5 rounded-lg border p-3.5 transition-colors ${
                      isCurrent
                        ? 'border-[#3B82F6]/50 bg-[#3B82F6]/10'
                        : isDone
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : 'border-white/8 bg-[#0D0F14]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        isDone
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : isCurrent
                            ? 'bg-[#3B82F6] text-white'
                            : 'bg-white/8 text-zinc-400'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : isCurrent ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        step.id
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          isCurrent || isDone ? 'text-white' : 'text-zinc-300'
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-400 leading-relaxed">{step.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/8 pt-4 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Scissors className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span>Output 1080×1920 (9:16)</span>
            </span>
            <span>Transkrip dapat diedit manual</span>
          </div>
        </aside>
      </div>
    </main>
  );
}

function extractTitleFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const slug = parsed.pathname.split('/').filter(Boolean).pop();
    if (slug && slug !== 'watch') {
      return slug.replace(/[-_]/g, ' ');
    }
    return `Video dari ${parsed.hostname.replace(/^www\./, '')}`;
  } catch {
    return 'Video Kustom dari Tautan';
  }
}
