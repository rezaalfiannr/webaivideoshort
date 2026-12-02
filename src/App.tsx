import {useState} from 'react';
import {ClipEditorWorkspace} from './components/ClipEditorWorkspace';
import {ClipResultsView} from './components/ClipResultsView';
import {ExportModal} from './components/ExportModal';
import {TopBar} from './components/TopBar';
import {UploadDashboard} from './components/UploadDashboard';
import {
  INITIAL_MOCK_CLIPS,
  SAMPLE_VIDEO_SOURCES,
  createClipsForCustomSource,
} from './data/mockClips';
import {AppPage, ClipItem, VideoSource} from './types/clip';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('upload');
  const [source, setSource] = useState<VideoSource>(SAMPLE_VIDEO_SOURCES[0].source);
  const [clips, setClips] = useState<ClipItem[]>(INITIAL_MOCK_CLIPS);
  const [baselineClips, setBaselineClips] = useState<ClipItem[]>(INITIAL_MOCK_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>(INITIAL_MOCK_CLIPS[0].id);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const selectedClip = clips.find((c) => c.id === selectedClipId) ?? clips[0];

  const handleGenerateComplete = (newSource: VideoSource) => {
    setSource(newSource);
    const nextClips =
      newSource.originType === 'sample' && newSource.urlOrName === SAMPLE_VIDEO_SOURCES[0].source.urlOrName
        ? INITIAL_MOCK_CLIPS
        : createClipsForCustomSource(newSource);

    setClips(nextClips);
    setBaselineClips(nextClips);
    setSelectedClipId(nextClips[0].id);
    setCurrentPage('results');
  };

  const handleEditClip = (clipId: string) => {
    setSelectedClipId(clipId);
    setCurrentPage('editor');
  };

  const handleUpdateClip = (updated: ClipItem) => {
    setClips((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleResetClip = (clipId: string) => {
    const original = baselineClips.find((c) => c.id === clipId);
    if (!original) return;
    setClips((prev) => prev.map((c) => (c.id === clipId ? {...original} : c)));
  };

  const handlePrimaryAction = () => {
    if (currentPage === 'editor') {
      setIsExportOpen(true);
    } else if (currentPage === 'results') {
      setCurrentPage('upload');
    } else {
      setCurrentPage('results');
    }
  };

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F4F5F7]">
      <TopBar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        hasClips={clips.length > 0}
        onPrimaryAction={handlePrimaryAction}
      />

      {currentPage === 'upload' && (
        <UploadDashboard onGenerateComplete={handleGenerateComplete} />
      )}

      {currentPage === 'results' && (
        <ClipResultsView
          source={source}
          clips={clips}
          onEditClip={handleEditClip}
        />
      )}

      {currentPage === 'editor' && selectedClip && (
        <ClipEditorWorkspace
          clip={selectedClip}
          onUpdateClip={handleUpdateClip}
          onResetClip={handleResetClip}
          onBackToResults={() => setCurrentPage('results')}
        />
      )}

      {selectedClip && (
        <ExportModal
          clip={selectedClip}
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
        />
      )}
    </div>
  );
}
