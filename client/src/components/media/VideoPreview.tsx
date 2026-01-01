
import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';

interface VideoPreviewProps {
  url: string;
  isM3u8?: boolean;
  className?: string;
}

export const VideoPreview: React.FC<VideoPreviewProps> = ({ url, isM3u8, className }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true; // Force mute for auto-play policy
    
    // We need a robust montage loop.
    // 1. Play.
    // 2. Timeout 3s -> Pause. Seek +3min. Play.
    let montageTimer: ReturnType<typeof setTimeout>;
    
    const runMontage = () => {
      if (!video) return;
      
      // Play for 3 seconds
      video.play().catch(() => {});
      
      montageTimer = setTimeout(() => {
        if (!video) return;
        
        // Check if we are at end
        if (video.duration && video.currentTime + 180 >= video.duration) {
          video.currentTime = 0; // Loop back
        } else {
          // If duration is Infinity (live stream or unknown m3u8), just seek forward?
          // For M3U8 without known duration, seeking might be limited to buffered.
          // Let's try to seek.
          video.currentTime += 180; 
        }
        
        // Recursively run montage
        runMontage();
      }, 3000);
    };

    if (isM3u8) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          startFragPrefetch: true,
          // Low latency for preview
          maxBufferLength: 10, 
        });
        hlsRef.current = hls;
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
           runMontage();
        });
        hls.on(Hls.Events.ERROR, () => setError(true));
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url;
        video.addEventListener('loadedmetadata', runMontage);
      } else {
        setError(true);
      }
    } else {
      video.src = url;
      video.addEventListener('loadedmetadata', runMontage);
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
      clearTimeout(montageTimer);
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [url, isM3u8]);

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 text-gray-400 text-xs ${className}`}>
        Preview Unavailable
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      className={`object-cover bg-black ${className}`}
      muted
      playsInline
      loop // Fallback
    />
  );
};
