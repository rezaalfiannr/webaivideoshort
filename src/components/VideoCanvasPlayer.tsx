import {useEffect, useMemo, useRef, useState} from 'react';
import {Film} from 'lucide-react';
import {ClipItem} from '../types/clip';
import {getActiveSubtitleDisplay} from '../utils/time';

interface VideoCanvasPlayerProps {
  clip: ClipItem;
  currentTime: number;
  isPlaying: boolean;
  muted?: boolean;
  showSafeZone?: boolean;
  compact?: boolean;
  onTogglePlay?: () => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) {
    return `rgba(9, 10, 13, ${alpha})`;
  }
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function VideoCanvasPlayer({
  clip,
  currentTime,
  isPlaying,
  muted = true,
  showSafeZone = false,
  compact = false,
  onTogglePlay,
}: VideoCanvasPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  // Sync uploaded real MP4 playback with timeline clock
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !clip.videoUrl) return;

    const targetTime = clip.sourceOffset + currentTime;
    if (Math.abs(vid.currentTime - targetTime) > 0.25) {
      vid.currentTime = targetTime;
    }

    if (isPlaying && vid.paused) {
      vid.play().catch(() => {
        // Autoplay restriction fallback handled silently
      });
    } else if (!isPlaying && !vid.paused) {
      vid.pause();
    }
  }, [clip.videoUrl, clip.sourceOffset, currentTime, isPlaying]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = muted;
  }, [muted]);

  const {words} = useMemo(
    () =>
      getActiveSubtitleDisplay(
        clip.segments,
        currentTime,
        clip.subtitleStyle.maxWordsPerChunk
      ),
    [clip.segments, currentTime, clip.subtitleStyle.maxWordsPerChunk]
  );

  // Subtle Ken Burns camera motion driven by playback timestamp
  const motionScale = 1.02 + Math.sin(currentTime * 0.45) * 0.025;
  const motionX = Math.sin(currentTime * 0.3) * 1.1;
  const motionY = Math.cos(currentTime * 0.25) * 0.8;

  const {subtitleStyle} = clip;
  const scaleFactor = compact ? 0.62 : 1;
  const computedFontSize = Math.round(subtitleStyle.fontSize * scaleFactor);

  const containerBgStyle =
    subtitleStyle.backgroundMode === 'solid'
      ? hexToRgba(subtitleStyle.backgroundColor, Math.max(0.85, subtitleStyle.backgroundOpacity))
      : subtitleStyle.backgroundMode === 'translucent'
        ? hexToRgba(subtitleStyle.backgroundColor, subtitleStyle.backgroundOpacity)
        : 'transparent';

  return (
    <div
      onClick={onTogglePlay}
      className={`relative aspect-[9/16] w-full overflow-hidden bg-[#0D0F14] select-none ${
        onTogglePlay ? 'cursor-pointer' : ''
      }`}
    >
      {/* Visual Layer: Real uploaded video OR animated 9:16 studio frame */}
      {clip.videoUrl ? (
        <video
          ref={videoRef}
          src={clip.videoUrl}
          playsInline
          muted={muted}
          className="h-full w-full object-cover"
        />
      ) : !imgFailed ? (
        <img
          src={clip.posterUrl}
          alt={clip.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={{
            transform: `scale(${motionScale.toFixed(4)}) translate3d(${motionX.toFixed(2)}%, ${motionY.toFixed(2)}%, 0)`,
          }}
          className="h-full w-full object-cover transition-transform duration-100 ease-linear will-change-transform"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#161922] via-[#101218] to-[#090A0D] p-6 text-center">
          <Film className="mb-3 h-10 w-10 text-zinc-500" aria-hidden="true" />
          <p className="text-sm font-medium text-zinc-300">{clip.title}</p>
        </div>
      )}

      {/* Measured contrast scrim for readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25"
      />

      {/* Audio cadence bars on bottom-left corner when playing */}
      {isPlaying && !compact && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-3 flex items-end gap-[3px] rounded-md bg-black/50 px-2 py-1.5 backdrop-blur-xs"
        >
          {[0.4, 0.9, 0.6, 1.0, 0.5].map((mult, idx) => {
            const h = 4 + Math.abs(Math.sin(currentTime * 9 + idx * 1.4)) * 10 * mult;
            return (
              <span
                key={idx}
                style={{height: `${h.toFixed(1)}px`}}
                className="w-[2.5px] rounded-full bg-white/90"
              />
            );
          })}
        </div>
      )}

      {/* TikTok / Reels / Shorts Safe Zone Guides */}
      {showSafeZone && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {/* Top safe bar */}
          <div className="absolute inset-x-0 top-0 h-[11%] border-b border-dashed border-sky-400/50 bg-sky-500/5" />
          {/* Right interaction icons zone */}
          <div className="absolute bottom-[16%] right-2 flex w-10 flex-col items-center gap-3 rounded-lg border border-dashed border-sky-400/50 bg-sky-500/5 py-3">
            <div className="h-5 w-5 rounded-full border border-sky-300/60" />
            <div className="h-5 w-5 rounded-full border border-sky-300/60" />
            <div className="h-5 w-5 rounded-full border border-sky-300/60" />
          </div>
          {/* Bottom caption zone */}
          <div className="absolute inset-x-0 bottom-0 h-[16%] border-t border-dashed border-sky-400/50 bg-sky-500/5 px-3 pt-2">
            <span className="text-[10px] font-medium text-sky-300/80">
              Area aman UI Shorts / Reels
            </span>
          </div>
        </div>
      )}

      {/* Live Synchronized Subtitle Overlay */}
      {words.length > 0 && (
        <div
          style={{
            top: `${subtitleStyle.verticalPosition}%`,
            transform: 'translateY(-50%)',
          }}
          className="pointer-events-none absolute inset-x-3 z-20 flex justify-center px-1"
        >
          <div
            style={{
              backgroundColor:
                subtitleStyle.backgroundMode === 'pill-word' ? 'transparent' : containerBgStyle,
              fontFamily: `"${subtitleStyle.fontFamily}", sans-serif`,
              fontSize: `${computedFontSize}px`,
              lineHeight: 1.25,
            }}
            className={`max-w-full text-center font-extrabold tracking-tight transition-all duration-75 ${
              subtitleStyle.backgroundMode === 'solid' ||
              subtitleStyle.backgroundMode === 'translucent'
                ? compact
                  ? 'rounded-md px-2 py-1'
                  : 'rounded-lg px-3.5 py-2'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-center gap-x-[0.28em] gap-y-1">
              {words.map((word, idx) => {
                const displayWord = subtitleStyle.uppercase
                  ? word.text.toUpperCase()
                  : word.text;
                const isPillWord = subtitleStyle.backgroundMode === 'pill-word';

                return (
                  <span
                    key={`${idx}-${word.text}`}
                    style={{
                      color: word.isActive
                        ? isPillWord
                          ? '#FFFFFF'
                          : subtitleStyle.highlightColor
                        : subtitleStyle.textColor,
                      backgroundColor:
                        isPillWord && word.isActive
                          ? hexToRgba(
                              subtitleStyle.backgroundColor,
                              Math.max(0.75, subtitleStyle.backgroundOpacity)
                            )
                          : isPillWord
                            ? 'rgba(0,0,0,0.45)'
                            : 'transparent',
                      textShadow: subtitleStyle.strokeEnabled
                        ? '0 2px 6px rgba(0,0,0,0.95), -1px -1px 0 rgba(0,0,0,0.9), 1px -1px 0 rgba(0,0,0,0.9), -1px 1px 0 rgba(0,0,0,0.9), 1px 1px 0 rgba(0,0,0,0.9)'
                        : '0 2px 6px rgba(0,0,0,0.55)',
                      transform: word.isActive ? 'scale(1.06)' : 'scale(1)',
                    }}
                    className={`inline-block transition-transform duration-75 ${
                      isPillWord ? (compact ? 'rounded px-1.5 py-0.5' : 'rounded-md px-2 py-0.5') : ''
                    }`}
                  >
                    {displayWord}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
