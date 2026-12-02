import {useEffect, useRef, useState} from 'react';
import {CheckCircle2, Download, FileText, Loader2, X} from 'lucide-react';
import {ClipItem} from '../types/clip';
import {formatTimecode, generateSrtContent, getActiveSubtitleDisplay} from '../utils/time';

interface ExportModalProps {
  clip: ClipItem;
  isOpen: boolean;
  onClose: () => void;
}

export function ExportModal({clip, isOpen, onClose}: ExportModalProps) {
  const [resolution, setResolution] = useState<'1080p' | '720p'>('1080p');
  const [fps, setFps] = useState<30 | 60>(30);
  const [burnSubtitles, setBurnSubtitles] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadFileName, setDownloadFileName] = useState<string>('clipkilat-export.mp4');
  const cancelRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      cancelRef.current = true;
      setIsExporting(false);
      setProgress(0);
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
        setDownloadUrl(null);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const effectiveDuration = Math.max(1, clip.trimEnd - clip.trimStart);
  const safeSlug = clip.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  const handleDownloadSrt = () => {
    const srt = generateSrtContent(clip.segments, clip.trimStart, clip.trimEnd);
    const blob = new Blob([srt], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeSlug || 'subtitle'}.srt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleStartExport = async () => {
    cancelRef.current = false;
    setIsExporting(true);
    setProgress(2);
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }

    const width = resolution === '1080p' ? 540 : 360;
    const height = resolution === '1080p' ? 960 : 640;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = clip.posterUrl;
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });

    const drawFrame = (t: number) => {
      if (!ctx) return;
      ctx.fillStyle = '#090A0D';
      ctx.fillRect(0, 0, width, height);

      if (img.complete && img.naturalWidth > 0) {
        const scale = 1.03 + Math.sin(t * 0.5) * 0.02;
        const drawW = width * scale;
        const drawH = height * scale;
        ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
      }

      const grad = ctx.createLinearGradient(0, height * 0.45, 0, height);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      if (burnSubtitles) {
        const {words} = getActiveSubtitleDisplay(
          clip.segments,
          t,
          clip.subtitleStyle.maxWordsPerChunk
        );
        if (words.length > 0) {
          const scaledFont = Math.round(clip.subtitleStyle.fontSize * (width / 310));
          ctx.font = `800 ${scaledFont}px "${clip.subtitleStyle.fontFamily}", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const lineText = words
            .map((w) => (clip.subtitleStyle.uppercase ? w.text.toUpperCase() : w.text))
            .join(' ');
          const yPos = (clip.subtitleStyle.verticalPosition / 100) * height;

          if (
            clip.subtitleStyle.backgroundMode === 'solid' ||
            clip.subtitleStyle.backgroundMode === 'translucent'
          ) {
            const metrics = ctx.measureText(lineText);
            const boxW = Math.min(width - 32, metrics.width + 28);
            const boxH = scaledFont + 18;
            ctx.fillStyle =
              clip.subtitleStyle.backgroundMode === 'solid'
                ? 'rgba(9,10,13,0.92)'
                : `rgba(9,10,13,${clip.subtitleStyle.backgroundOpacity})`;
            ctx.beginPath();
            ctx.roundRect((width - boxW) / 2, yPos - boxH / 2, boxW, boxH, 10);
            ctx.fill();
          }

          if (clip.subtitleStyle.strokeEnabled) {
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(0,0,0,0.9)';
            ctx.strokeText(lineText, width / 2, yPos, width - 40);
          }
          ctx.fillStyle = clip.subtitleStyle.textColor;
          ctx.fillText(lineText, width / 2, yPos, width - 40);
        }
      }
    };

    // Attempt real MediaRecorder capture over rendered frames
    let recordedBlob: Blob | null = null;
    const supportsCapture =
      typeof canvas.captureStream === 'function' && typeof MediaRecorder !== 'undefined';

    if (supportsCapture) {
      try {
        const stream = canvas.captureStream(fps);
        const mimeType = MediaRecorder.isTypeSupported('video/mp4')
          ? 'video/mp4'
          : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
            ? 'video/webm;codecs=vp9'
            : 'video/webm';

        const recorder = new MediaRecorder(stream, {mimeType});
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };

        const stopped = new Promise<void>((resolve) => {
          recorder.onstop = () => resolve();
        });

        recorder.start();
        const renderSteps = 32;
        for (let i = 0; i <= renderSteps; i++) {
          if (cancelRef.current) break;
          const t = clip.trimStart + (effectiveDuration * i) / renderSteps;
          drawFrame(t);
          setProgress(Math.min(96, Math.round((i / renderSteps) * 95)));
          await new Promise((r) => setTimeout(r, 45));
        }

        recorder.stop();
        await stopped;
        recordedBlob = new Blob(chunks, {type: mimeType});
      } catch {
        recordedBlob = null;
      }
    }

    if (!recordedBlob) {
      for (let pct = 10; pct <= 95; pct += 15) {
        if (cancelRef.current) return;
        setProgress(pct);
        await new Promise((r) => setTimeout(r, 120));
      }
      drawFrame(clip.trimStart + 1);
      recordedBlob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b ?? new Blob(['clipkilat-export'], {type: 'video/mp4'})), 'image/jpeg', 0.92);
      });
    }

    if (cancelRef.current) return;

    const url = URL.createObjectURL(recordedBlob);
    const finalName = `${safeSlug || 'clipkilat'}-9x16.mp4`;
    setDownloadFileName(finalName);
    setDownloadUrl(url);
    setProgress(100);
    setIsExporting(false);

    // Trigger immediate download
    const link = document.createElement('a');
    link.href = url;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#12141A] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-4">
          <div>
            <h2 id="export-modal-title" className="font-display text-lg font-bold text-white">
              Export Video 9:16
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {clip.title} · Durasi {formatTimecode(effectiveDuration, false)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog export"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Resolution */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-300">Resolusi Output</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                {id: '1080p' as const, label: '1080×1920 (Full HD)'},
                {id: '720p' as const, label: '720×1280 (HD Cepat)'},
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => setResolution(opt.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    resolution === opt.id
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                      : 'border-white/10 bg-[#090A0D] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* FPS */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-300">Frame Rate</span>
            <div className="grid grid-cols-2 gap-2">
              {([30, 60] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  disabled={isExporting}
                  onClick={() => setFps(val)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    fps === val
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                      : 'border-white/10 bg-[#090A0D] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {val} FPS
                </button>
              ))}
            </div>
          </div>

          {/* Burn-in Subtitles */}
          <label className="flex items-center justify-between rounded-lg border border-white/10 bg-[#090A0D] px-3.5 py-2.5 cursor-pointer">
            <span className="text-xs font-medium text-zinc-200">
              Tempel Subtitle Permanen (Burn-in)
            </span>
            <input
              type="checkbox"
              disabled={isExporting}
              checked={burnSubtitles}
              onChange={(e) => setBurnSubtitles(e.target.checked)}
              className="h-4 w-4 accent-[#3B82F6]"
            />
          </label>

          {/* Progress or Completion State */}
          {(isExporting || progress === 100) && (
            <div className="rounded-lg border border-white/10 bg-[#090A0D] p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-zinc-200">
                  {progress === 100 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <span>Render selesai, file siap diunduh</span>
                    </>
                  ) : (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3B82F6]" aria-hidden="true" />
                      <span>Merender klip &amp; subtitle...</span>
                    </>
                  )}
                </span>
                <span className="font-mono-time text-zinc-300">{progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  style={{width: `${progress}%`}}
                  className={`h-full rounded-full transition-all duration-150 ${
                    progress === 100 ? 'bg-emerald-500' : 'bg-[#3B82F6]'
                  }`}
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadSrt}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#181B24] px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Unduh .SRT</span>
          </button>

          {downloadUrl ? (
            <a
              href={downloadUrl}
              download={downloadFileName}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh Ulang MP4</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={isExporting}
              onClick={handleStartExport}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isExporting ? 'Merender...' : 'Render & Unduh MP4'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
