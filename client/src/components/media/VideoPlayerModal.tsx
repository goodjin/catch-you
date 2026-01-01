import React, { useEffect, useRef } from 'react';
import Hls from 'hls.js';
import { X, Download } from 'lucide-react';
import { api } from '../../api/client';

interface VideoPlayerModalProps {
  src: string;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ src, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isM3u8 = src.includes('.m3u8') || src.includes('.mpd');

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | null = null;

    if (isM3u8 && Hls.isSupported()) {
      hls = new Hls();
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      video.play().catch(() => {});
    } else {
      video.src = src;
      video.play().catch(() => {});
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src, isM3u8]);

  const handleDownload = () => {
    if (isM3u8) {
      window.open(api.getDownloadUrl(src, 'video_merged'), '_blank');
    } else {
      const a = document.createElement('a');
      a.href = src;
      a.download = 'video.mp4';
      a.click();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4" onClick={onClose}>
      <div 
        className="relative w-full max-w-4xl bg-black rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[300px]">
             <button
                onClick={onClose}
                className="absolute top-4 right-4 text-white/70 hover:text-white z-10 p-2 bg-black/50 rounded-full"
            >
                <X size={24} />
            </button>
            <video
                ref={videoRef}
                controls
                className="w-full h-full max-h-[70vh] object-contain"
            />
        </div>
        
        <div className="p-4 bg-gray-900 flex justify-between items-center border-t border-gray-800">
          <div className="text-white truncate flex-1 mr-4 text-sm font-mono opacity-70">
            {src}
          </div>
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors"
          >
            <Download size={16} />
            {isM3u8 ? 'Download Merged MP4' : 'Download Video'}
          </button>
        </div>
      </div>
    </div>
  );
};
