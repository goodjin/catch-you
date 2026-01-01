import React, { useEffect, useState } from 'react';
import { X, ExternalLink, Loader2, FileText } from 'lucide-react';
import { api } from '../../api/client';

interface SegmentListModalProps {
  isOpen: boolean;
  onClose: () => void;
  m3u8Url: string;
}

export const SegmentListModal: React.FC<SegmentListModalProps> = ({ isOpen, onClose, m3u8Url }) => {
  const [segments, setSegments] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && m3u8Url) {
      setLoading(true);
      setError(null);
      api.getM3u8Segments(m3u8Url)
        .then(res => {
          if (res.success && res.data) {
            setSegments(res.data);
          } else {
            setError(res.error || 'Failed to load segments');
          }
        })
        .catch(err => {
          setError(err.message || "Unknown error");
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setSegments([]);
    }
  }, [isOpen, m3u8Url]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col border border-gray-200">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div className="flex items-center gap-2 text-gray-800">
            <FileText className="text-blue-500" size={20} />
            <h3 className="font-semibold text-lg">M3U8 Segments</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-500">
              <Loader2 className="animate-spin text-blue-500" size={32} />
              <p className="text-sm">Parsing playlist...</p>
            </div>
          )}
          
          {error && (
            <div className="text-red-600 bg-red-50 p-4 rounded-lg text-sm border border-red-100">
              {error}
            </div>
          )}

          {!loading && !error && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-gray-500 mb-3 flex justify-between items-center px-1">
                <span>FOUND {segments.length} SEGMENTS</span>
                <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px]">{m3u8Url}</span>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm divide-y divide-gray-100">
                {segments.map((url, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm p-2.5 hover:bg-gray-50 transition-colors group">
                    <span className="text-gray-400 font-mono text-xs w-8 text-right shrink-0">{i + 1}</span>
                    <div className="flex-1 truncate font-mono text-xs text-gray-600 select-all" title={url}>
                      {url}
                    </div>
                    <a 
                      href={url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all opacity-0 group-hover:opacity-100"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-white flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-200 text-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
