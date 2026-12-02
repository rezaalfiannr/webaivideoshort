import {ClipItem, SubtitlePreset, SubtitleStyle, VideoSource} from '../types/clip';

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontFamily: 'Montserrat',
  fontSize: 24,
  textColor: '#FFFFFF',
  highlightColor: '#FACC15',
  backgroundMode: 'translucent',
  backgroundColor: '#090A0D',
  backgroundOpacity: 0.72,
  verticalPosition: 74,
  uppercase: true,
  strokeEnabled: true,
  maxWordsPerChunk: 4,
};

export const SUBTITLE_FONT_OPTIONS = [
  {label: 'Montserrat (Tebal Modern)', value: 'Montserrat'},
  {label: 'Plus Jakarta Sans (Bersih)', value: 'Plus Jakarta Sans'},
  {label: 'Poppins (Kreator Pop)', value: 'Poppins'},
  {label: 'Oswald (Kondensasi Tajam)', value: 'Oswald'},
  {label: 'Bebas Neue (Judul Besar)', value: 'Bebas Neue'},
  {label: 'Bricolage Grotesque (Ekspresif)', value: 'Bricolage Grotesque'},
];

export const SUBTITLE_PRESETS: SubtitlePreset[] = [
  {
    id: 'sorot-kuning',
    name: 'Sorot Kuning',
    style: {
      fontFamily: 'Montserrat',
      fontSize: 24,
      textColor: '#FFFFFF',
      highlightColor: '#FACC15',
      backgroundMode: 'translucent',
      backgroundColor: '#090A0D',
      backgroundOpacity: 0.72,
      uppercase: true,
      strokeEnabled: true,
    },
  },
  {
    id: 'klasik-kontras',
    name: 'Klasik Kontras',
    style: {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 22,
      textColor: '#FFFFFF',
      highlightColor: '#60A5FA',
      backgroundMode: 'solid',
      backgroundColor: '#090A0D',
      backgroundOpacity: 0.92,
      uppercase: false,
      strokeEnabled: false,
    },
  },
  {
    id: 'minimalis-bersih',
    name: 'Minimalis Bersih',
    style: {
      fontFamily: 'Poppins',
      fontSize: 22,
      textColor: '#F8FAFC',
      highlightColor: '#34D399',
      backgroundMode: 'none',
      backgroundColor: '#000000',
      backgroundOpacity: 0,
      uppercase: false,
      strokeEnabled: true,
    },
  },
  {
    id: 'judul-tebal',
    name: 'Judul Tebal',
    style: {
      fontFamily: 'Bebas Neue',
      fontSize: 30,
      textColor: '#FFFFFF',
      highlightColor: '#FB923C',
      backgroundMode: 'pill-word',
      backgroundColor: '#2563EB',
      backgroundOpacity: 0.9,
      uppercase: true,
      strokeEnabled: true,
    },
  },
];

export const SAMPLE_VIDEO_SOURCES: {
  id: string;
  label: string;
  source: VideoSource;
}[] = [
  {
    id: 'podcast-startup',
    label: 'Podcast Tech Founder (42:18)',
    source: {
      title: 'Strategi Produk SaaS Lokal Tembus Pasar Global — Ep. 48',
      originType: 'sample',
      urlOrName: 'https://studio.clipkilat.id/watch/podcast-tech-ep48',
      totalDuration: 2538,
    },
  },
  {
    id: 'webinar-keuangan',
    label: 'Webinar Finansial & Investasi (28:45)',
    source: {
      title: 'Mengatur Cashflow Bisnis & Dana Darurat di 2026',
      originType: 'sample',
      urlOrName: 'https://studio.clipkilat.id/watch/webinar-cashflow-2026',
      totalDuration: 1725,
    },
  },
  {
    id: 'vlog-kreator',
    label: 'Bedah Setup Konten & Bisnis Kopi (19:10)',
    source: {
      title: 'Di Balik Layar Studio Konten & Roastery Mandiri',
      originType: 'sample',
      urlOrName: 'https://studio.clipkilat.id/watch/bts-studio-roastery',
      totalDuration: 1150,
    },
  },
];

export const INITIAL_MOCK_CLIPS: ClipItem[] = [
  {
    id: 'clip-1',
    title: 'Kesalahan Fatal Founder Saat Membangun Fitur Pertama',
    viralityScore: 94,
    viralityReason: 'Hook kontroversial di 3 detik pertama dengan ritme bicara padat.',
    duration: 34,
    trimStart: 0,
    trimEnd: 34,
    sourceOffset: 120,
    posterUrl: '/src/assets/images/clip_podcast_founder_1796221046801.jpg',
    category: 'Bisnis & Startup',
    subtitleStyle: {...DEFAULT_SUBTITLE_STYLE},
    segments: [
      {
        id: 'c1-s1',
        start: 0.0,
        end: 3.6,
        text: 'Banyak founder pemula salah kaprah di bulan pertama.',
      },
      {
        id: 'c1-s2',
        start: 3.6,
        end: 7.4,
        text: 'Mereka sibuk membangun dua puluh fitur sekaligus.',
      },
      {
        id: 'c1-s3',
        start: 7.4,
        end: 11.8,
        text: 'Padahal pengguna cuma butuh satu solusi yang benar-benar beres.',
      },
      {
        id: 'c1-s4',
        start: 11.8,
        end: 16.0,
        text: 'Waktu produk kami baru rilis, tampilannya sangat sederhana.',
      },
      {
        id: 'c1-s5',
        start: 16.0,
        end: 20.5,
        text: 'Tapi satu alur utamanya kami poles sampai terasa instan.',
      },
      {
        id: 'c1-s6',
        start: 20.5,
        end: 25.0,
        text: 'Hasilnya, retensi minggu pertama langsung naik tiga kali lipat.',
      },
      {
        id: 'c1-s7',
        start: 25.0,
        end: 29.4,
        text: 'Jangan kejar fitur ramai sebelum masalah intinya selesai.',
      },
      {
        id: 'c1-s8',
        start: 29.4,
        end: 34.0,
        text: 'Fokus tajam selalu mengalahkan daftar fitur yang panjang.',
      },
    ],
  },
  {
    id: 'clip-2',
    title: 'Rahasia Audio Jernih Tanpa Perlu Kamera Mahal',
    viralityScore: 92,
    viralityReason: 'Tips praktis dengan kontras kuat yang memicu simpan dan bagikan.',
    duration: 28,
    trimStart: 0,
    trimEnd: 28,
    sourceOffset: 340,
    posterUrl: '/src/assets/images/clip_creator_desk_1796221047105.jpg',
    category: 'Produksi Konten',
    subtitleStyle: {
      ...DEFAULT_SUBTITLE_STYLE,
      highlightColor: '#38BDF8',
      fontFamily: 'Poppins',
      uppercase: false,
      verticalPosition: 76,
    },
    segments: [
      {
        id: 'c2-s1',
        start: 0.0,
        end: 3.8,
        text: 'Penonton bisa memaafkan gambar yang sedikit buram.',
      },
      {
        id: 'c2-s2',
        start: 3.8,
        end: 7.5,
        text: 'Tapi mereka langsung skip kalau suaranya bergema.',
      },
      {
        id: 'c2-s3',
        start: 7.5,
        end: 11.6,
        text: 'Jadi sebelum upgrade lensa, rapikan dulu posisi mikrofon.',
      },
      {
        id: 'c2-s4',
        start: 11.6,
        end: 15.8,
        text: 'Dekatkan mic satu jengkal dari mulut dengan arah miring.',
      },
      {
        id: 'c2-s5',
        start: 15.8,
        end: 19.8,
        text: 'Tambahkan karpet atau tirai tebal untuk meredam pantulan.',
      },
      {
        id: 'c2-s6',
        start: 19.8,
        end: 24.0,
        text: 'Kualitas suara yang bersih membuat video terasa jauh lebih mahal.',
      },
      {
        id: 'c2-s7',
        start: 24.0,
        end: 28.0,
        text: 'Coba trik ini di rekaman berikutnya dan rasakan bedanya.',
      },
    ],
  },
  {
    id: 'clip-3',
    title: 'Aturan 3 Rekening Biar Omzet Bisnis Tidak Tercampur',
    viralityScore: 89,
    viralityReason: 'Kerangka angka konkret yang relevan bagi UMKM dan pekerja lepas.',
    duration: 32,
    trimStart: 0,
    trimEnd: 32,
    sourceOffset: 520,
    posterUrl: '/src/assets/images/clip_finance_host_1796221048687.jpg',
    category: 'Finansial',
    subtitleStyle: {
      ...DEFAULT_SUBTITLE_STYLE,
      fontFamily: 'Plus Jakarta Sans',
      highlightColor: '#34D399',
      backgroundMode: 'solid',
      backgroundColor: '#090A0D',
      backgroundOpacity: 0.9,
      uppercase: false,
      verticalPosition: 72,
    },
    segments: [
      {
        id: 'c3-s1',
        start: 0.0,
        end: 4.0,
        text: 'Omzet ramai tapi tabungan tetap kosong setiap akhir bulan?',
      },
      {
        id: 'c3-s2',
        start: 4.0,
        end: 8.2,
        text: 'Masalahnya hampir selalu sama: uang pribadi dan usaha nyampur.',
      },
      {
        id: 'c3-s3',
        start: 8.2,
        end: 12.5,
        text: 'Mulai hari ini, pisahkan ke dalam tiga rekening berbeda.',
      },
      {
        id: 'c3-s4',
        start: 12.5,
        end: 17.0,
        text: 'Rekening pertama khusus menampung semua pemasukan harian.',
      },
      {
        id: 'c3-s5',
        start: 17.0,
        end: 21.8,
        text: 'Rekening kedua untuk biaya operasional, stok, dan gaji tim.',
      },
      {
        id: 'c3-s6',
        start: 21.8,
        end: 26.8,
        text: 'Rekening ketiga adalah dana cadangan yang haram disentuh.',
      },
      {
        id: 'c3-s7',
        start: 26.8,
        end: 32.0,
        text: 'Dengan sistem ini, kamu langsung tahu profit bersih yang sebenarnya.',
      },
    ],
  },
  {
    id: 'clip-4',
    title: 'Kenapa Suhu Seduh Mengubah Rasa Kopi Secara Drastis',
    viralityScore: 86,
    viralityReason: 'Demonstrasi visual kuat dengan kalimat penutup yang memicu diskusi.',
    duration: 26,
    trimStart: 0,
    trimEnd: 26,
    sourceOffset: 780,
    posterUrl: '/src/assets/images/clip_coffee_craft_1796221049776.jpg',
    category: 'Kuliner & Craft',
    subtitleStyle: {
      ...DEFAULT_SUBTITLE_STYLE,
      fontFamily: 'Oswald',
      fontSize: 27,
      highlightColor: '#FB923C',
      backgroundMode: 'translucent',
      backgroundOpacity: 0.65,
      uppercase: true,
      verticalPosition: 75,
    },
    segments: [
      {
        id: 'c4-s1',
        start: 0.0,
        end: 3.6,
        text: 'Biji kopi yang sama bisa terasa pahit atau manis sekali.',
      },
      {
        id: 'c4-s2',
        start: 3.6,
        end: 7.4,
        text: 'Kuncinya ada di selisih suhu air empat derajat saja.',
      },
      {
        id: 'c4-s3',
        start: 7.4,
        end: 11.8,
        text: 'Air mendidih langsung menarik senyawa pahit terlalu cepat.',
      },
      {
        id: 'c4-s4',
        start: 11.8,
        end: 16.2,
        text: 'Untuk sangrai medium, coba turunkan ke sembilan puluh dua derajat.',
      },
      {
        id: 'c4-s5',
        start: 16.2,
        end: 21.0,
        text: 'Aroma buah dan manis karamelnya langsung keluar lebih seimbang.',
      },
      {
        id: 'c4-s6',
        start: 21.0,
        end: 26.0,
        text: 'Simpan patokan suhu ini sebelum menyeduh besok pagi.',
      },
    ],
  },
];

export function createClipsForCustomSource(source: VideoSource): ClipItem[] {
  const safeDuration = Math.max(20, Math.round(source.totalDuration || 180));
  const hasRealVideo = Boolean(source.fileObjectUrl);

  return INITIAL_MOCK_CLIPS.map((clip, idx) => {
    const offsetRatio = idx * 0.22;
    const computedOffset = hasRealVideo
      ? Math.min(Math.max(0, safeDuration - clip.duration), Math.round(safeDuration * offsetRatio))
      : clip.sourceOffset;

    const effectiveDur = hasRealVideo
      ? Math.min(clip.duration, Math.max(12, safeDuration - computedOffset))
      : clip.duration;

    return {
      ...clip,
      id: `custom-${idx + 1}-${Date.now()}`,
      videoUrl: source.fileObjectUrl,
      sourceOffset: computedOffset,
      duration: effectiveDur,
      trimStart: 0,
      trimEnd: effectiveDur,
      title:
        idx === 0 && source.title
          ? `${clip.title.split(' ')[0]}: ${source.title.slice(0, 46)}`
          : clip.title,
    };
  });
}
