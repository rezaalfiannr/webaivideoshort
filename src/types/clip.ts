export type AppPage = 'upload' | 'results' | 'editor';

export type SubtitleBackgroundMode = 'none' | 'solid' | 'translucent' | 'pill-word';

export interface SubtitleStyle {
  fontFamily: string;
  fontSize: number; // in px relative to 360px preview width (scaled on export)
  textColor: string;
  highlightColor: string;
  backgroundMode: SubtitleBackgroundMode;
  backgroundColor: string;
  backgroundOpacity: number; // 0 to 1
  verticalPosition: number; // 10 to 88 (% from top)
  uppercase: boolean;
  strokeEnabled: boolean;
  maxWordsPerChunk: number;
}

export interface TranscriptSegment {
  id: string;
  start: number; // seconds relative to clip start (0..clipDuration)
  end: number; // seconds relative to clip start
  text: string;
}

export interface ClipItem {
  id: string;
  title: string;
  viralityScore: number; // 0 - 100
  viralityReason: string;
  duration: number; // full extracted segment duration in seconds
  trimStart: number; // interactive trim in-point (seconds)
  trimEnd: number; // interactive trim out-point (seconds)
  sourceOffset: number; // offset inside source video if uploaded MP4
  posterUrl: string;
  videoUrl?: string; // ObjectURL if user uploaded a real MP4
  category: string;
  segments: TranscriptSegment[];
  subtitleStyle: SubtitleStyle;
}

export interface VideoSource {
  title: string;
  originType: 'file' | 'url' | 'sample';
  urlOrName: string;
  totalDuration: number; // seconds
  fileObjectUrl?: string;
}

export interface SubtitlePreset {
  id: string;
  name: string;
  style: Partial<SubtitleStyle>;
}
