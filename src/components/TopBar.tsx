import {Download, Plus, Sparkles} from 'lucide-react';
import {AppPage} from '../types/clip';

interface TopBarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  hasClips: boolean;
  onPrimaryAction: () => void;
}

export function TopBar({
  currentPage,
  onNavigate,
  hasClips,
  onPrimaryAction,
}: TopBarProps) {
  const navItems: {id: AppPage; label: string; disabled?: boolean}[] = [
    {id: 'upload', label: 'Upload'},
    {id: 'results', label: 'Hasil Klip', disabled: !hasClips},
    {id: 'editor', label: 'Editor Subtitle', disabled: !hasClips},
  ];

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-white/8 bg-[#090A0D]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
        >
          ClipKilat AI
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-6 sm:gap-8 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded ${
                  isActive
                    ? 'text-white'
                    : item.disabled
                      ? 'text-zinc-600 cursor-not-allowed'
                      : 'text-zinc-400 hover:text-zinc-100 cursor-pointer'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[#3B82F6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          {currentPage === 'editor' ? (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090A0D]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export MP4</span>
            </button>
          ) : currentPage === 'results' ? (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090A0D]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Video Baru</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090A0D]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Buka Demo Klip</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
