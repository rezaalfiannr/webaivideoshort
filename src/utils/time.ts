import {TranscriptSegment} from '../types/clip';

export function formatTimecode(seconds: number, showDecimals = true): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return showDecimals ? `${mm}:${ss}.${tenths}` : `${mm}:${ss}`;
}

export function formatSrtTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe % 1) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function generateSrtContent(
  segments: TranscriptSegment[],
  trimStart = 0,
  trimEnd = Infinity
): string {
  const active = segments
    .filter((seg) => seg.end > trimStart && seg.start < trimEnd)
    .map((seg) => ({
      ...seg,
      start: Math.max(0, seg.start - trimStart),
      end: Math.max(0.1, Math.min(trimEnd, seg.end) - trimStart),
    }));

  return active
    .map(
      (seg, index) =>
        `${index + 1}\n${formatSrtTimestamp(seg.start)} --> ${formatSrtTimestamp(seg.end)}\n${seg.text.trim()}\n`
    )
    .join('\n');
}

export interface WordChunkDisplay {
  words: {
    text: string;
    isActive: boolean;
    isPast: boolean;
  }[];
  activeSegmentId: string | null;
}

/**
 * Computes which subtitle chunk and which specific word is currently active
 * at a given playback timestamp for realistic karaoke-style synchronization.
 */
export function getActiveSubtitleDisplay(
  segments: TranscriptSegment[],
  currentTime: number,
  maxWordsPerChunk = 4
): WordChunkDisplay {
  const seg = segments.find((s) => currentTime >= s.start && currentTime <= s.end);
  if (!seg) {
    return {words: [], activeSegmentId: null};
  }

  const rawWords = seg.text.trim().split(/\s+/).filter(Boolean);
  if (rawWords.length === 0) {
    return {words: [], activeSegmentId: seg.id};
  }

  const segDuration = Math.max(0.2, seg.end - seg.start);
  const progress = Math.min(0.999, Math.max(0, (currentTime - seg.start) / segDuration));

  // Weight word timings slightly by character length for natural speech cadence
  const weights = rawWords.map((w) => Math.max(2, w.length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cumulative = 0;
  let activeWordIdx = 0;
  for (let i = 0; i < rawWords.length; i++) {
    cumulative += weights[i] / totalWeight;
    if (progress <= cumulative) {
      activeWordIdx = i;
      break;
    }
  }

  const chunkSize = Math.max(1, maxWordsPerChunk);
  const chunkIndex = Math.floor(activeWordIdx / chunkSize);
  const startIdx = chunkIndex * chunkSize;
  const endIdx = Math.min(rawWords.length, startIdx + chunkSize);

  const words = rawWords.slice(startIdx, endIdx).map((text, offset) => {
    const globalIdx = startIdx + offset;
    return {
      text,
      isActive: globalIdx === activeWordIdx,
      isPast: globalIdx < activeWordIdx,
    };
  });

  return {
    words,
    activeSegmentId: seg.id,
  };
}
