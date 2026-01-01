import React from 'react';
import { X, ExternalLink } from 'lucide-react';

interface LightboxProps {
  src: string;
  alt?: string;
  onClose: () => void;
}

export const Lightbox: React.FC<LightboxProps> = ({ src, alt, onClose }) => {
  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white/70 hover:text-white p-2 z-50"
      >
        <X size={32} />
      </button>
      
      <div 
        className="max-w-full max-h-full overflow-auto relative flex flex-col items-center"
        onClick={e => e.stopPropagation()}
      >
        <img 
          src={src} 
          alt={alt} 
          className="max-w-full max-h-[85vh] object-contain rounded-md shadow-2xl"
        />
        <div className="mt-4 bg-black/60 text-white px-4 py-2 rounded-full text-sm backdrop-blur-md flex items-center gap-2 max-w-[90vw]">
          <span className="truncate">{alt || "Image Preview"}</span>
          <a href={src} target="_blank" rel="noopener noreferrer" className="hover:text-blue-300 flex-shrink-0">
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
};
