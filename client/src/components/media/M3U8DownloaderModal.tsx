import React, { useEffect, useState, useRef } from 'react';
import { X, Loader2, Download, AlertTriangle, CheckCircle } from 'lucide-react';
import { api } from '../../api/client';

interface M3U8DownloaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  m3u8Url: string;
  filename?: string;
  referer?: string;
}

export const M3U8DownloaderModal: React.FC<M3U8DownloaderModalProps> = ({ 
  isOpen, 
  onClose, 
  m3u8Url, 
  filename = 'video',
  referer
}) => {
  const [segments, setSegments] = useState<string[]>([]);
  const [downloadedCount, setDownloadedCount] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'parsing' | 'downloading' | 'merging' | 'completed'>('idle');
  
  // New state for download mode
  const [downloadMode, setDownloadMode] = useState<'client' | 'server'>('client');
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const chunksRef = useRef<Uint8Array[]>([]);

  useEffect(() => {
    if (isOpen && m3u8Url) {
      // Don't auto-start. Let user choose mode.
      // startDownloadProcess();
      // Actually, existing behavior was auto-start. 
      // Let's keep auto-start for client mode (default), OR show a selection screen?
      // User asked for "format conversion function".
      // Let's NOT auto-start, but show options first.
      resetState();
    } else {
      resetState();
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [isOpen, m3u8Url]);

  const resetState = () => {
    setSegments([]);
    setDownloadedCount(0);
    setIsDownloading(false);
    setError(null);
    setStatus('idle');
    chunksRef.current = [];
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  const downloadMerged = async (filename: string) => {
    // 3. Merge
    setStatus('merging');
    // Simple binary concatenation for TS files
    const totalLength = chunksRef.current.reduce((acc, chunk) => acc + (chunk ? chunk.length : 0), 0);
    const mergedArray = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunksRef.current) {
      if (chunk) {
        mergedArray.set(chunk, offset);
        offset += chunk.length;
      }
    }

    // 4. Download Trigger
    const blob = new Blob([mergedArray], { type: 'video/mp2t' });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `${filename}.ts`; // TS format is safer for direct concat
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);

    setStatus('completed');
    setIsDownloading(false);
  };

  const startDownloadProcess = async () => {
    // 1. Setup AbortController for this specific run
    const controller = new AbortController();
    
    // Abort previous run if exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = controller;

    setSegments([]);
    setDownloadedCount(0);
    setError(null);
    setStatus('parsing');
    setIsDownloading(true);
    chunksRef.current = [];

    try {
      // 1. Get Segments
      const res = await api.getM3u8Segments(m3u8Url);
      
      if (controller.signal.aborted) return;

      if (!res.success || !res.data) {
        throw new Error(res.error || "Failed to parse M3U8");
      }
      
      const segmentUrls = res.data;
      setSegments(segmentUrls);
      setStatus('downloading');
      
      // 2. Download Segments
      chunksRef.current = new Array(segmentUrls.length);
      
      const BATCH_SIZE = 3;
      for (let i = 0; i < segmentUrls.length; i += BATCH_SIZE) {
        if (controller.signal.aborted) return;
        
        const batch = segmentUrls.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map(async (url, idx) => {
          if (controller.signal.aborted) return;
          
          const globalIdx = i + idx;
          try {
            const proxyUrl = api.getProxyUrl(url, referer);
            const response = await fetch(proxyUrl, { signal: controller.signal });
            if (!response.ok) {
              throw new Error(`Failed to fetch segment ${globalIdx}: ${response.status} ${response.statusText}`);
            }
            const buffer = await response.arrayBuffer();
            chunksRef.current[globalIdx] = new Uint8Array(buffer);
            setDownloadedCount(prev => prev + 1);
          } catch (e) {
             if ((e as Error).name !== 'AbortError') {
               console.error(e);
               throw e;
             }
          }
        }));
      }

      if (controller.signal.aborted) return;
      await downloadMerged(filename);
      
    } catch (err: any) {
      if (controller.signal.aborted || err.name === 'AbortError') return;
      setError(err.message || "Download failed");
      setIsDownloading(false);
    }
  };

  const handleServerDownload = () => {
    const downloadUrl = api.getDownloadUrl(m3u8Url, filename) + (referer ? `&referer=${encodeURIComponent(referer)}` : '');
    const a = document.createElement('a');
    a.href = downloadUrl;
    // Backend handles attachment
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onClose();
  };

  if (!isOpen) return null;

  const progress = segments.length > 0 ? (downloadedCount / segments.length) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-semibold text-lg text-gray-900">Download Video</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full text-gray-500">
            <X size={20} />
          </button>
        </div>

        {/* Mode Selection State */}
        {!isDownloading && status === 'idle' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Select download format:</p>
            
            <button 
              onClick={() => {
                setDownloadMode('client');
                startDownloadProcess();
              }}
              className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
            >
              <div className="flex flex-col items-start">
                <span className="font-medium text-gray-900 group-hover:text-blue-700">TS Format (Fast)</span>
                <span className="text-xs text-gray-500">Direct download, best compatibility with VLC.</span>
              </div>
              <Download size={20} className="text-gray-400 group-hover:text-blue-600" />
            </button>

            <button 
              onClick={() => {
                setDownloadMode('server');
                handleServerDownload();
              }}
              className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-all group"
            >
              <div className="flex flex-col items-start">
                <span className="font-medium text-gray-900 group-hover:text-purple-700">MP4 Format (Converted)</span>
                <span className="text-xs text-gray-500">Converted by server. Compatible with most players.</span>
              </div>
              <div className="flex items-center gap-2">
                 <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">BETA</span>
                 <Download size={20} className="text-gray-400 group-hover:text-purple-600" />
              </div>
            </button>
          </div>
        )}

        {/* Downloading State (Client Mode) */}
        {(isDownloading || status === 'completed') && (
          <>
            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-2">
                <AlertTriangle size={16} />
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>{status === 'parsing' ? 'Parsing playlist...' : status === 'merging' ? 'Merging files...' : status === 'completed' ? 'Download Ready!' : 'Downloading segments...'}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${status === 'completed' ? 'bg-green-500' : 'bg-blue-500'}`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="text-xs text-gray-400 text-center">
                {downloadedCount} / {segments.length} segments
              </div>

              {status === 'completed' && (
                <div className="flex flex-col items-center gap-2 mt-4 text-green-600 animate-in slide-in-from-bottom-2">
                  <CheckCircle size={32} />
                  <span className="font-medium">Download Started!</span>
                  <p className="text-xs text-gray-500 text-center">Your file has been merged and the download should begin automatically.</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              {isDownloading && (
                <button 
                  onClick={() => {
                    if (abortControllerRef.current) abortControllerRef.current.abort();
                    onClose();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 text-gray-700"
                >
                  Cancel
                </button>
              )}
              {status === 'completed' && (
                <button 
                  onClick={onClose}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
