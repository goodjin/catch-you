import React, { useState, useEffect } from 'react';
import { Search, ArrowRight } from 'lucide-react';

interface AddressBarProps {
  currentUrl: string;
  isLoading: boolean;
  onNavigate: (url: string, historyItem?: any, forceRefetch?: boolean) => void;
  onAbort?: () => void;
}

export const AddressBar: React.FC<AddressBarProps> = ({ currentUrl, isLoading, onNavigate, onAbort }) => {
  const [inputUrl, setInputUrl] = useState(currentUrl);

  useEffect(() => {
    setInputUrl(currentUrl);
  }, [currentUrl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLoading && onAbort) {
      onAbort();
      return;
    }

    let url = inputUrl.trim();
    if (url) {
      if (!/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      setInputUrl(url); // Update UI to reflect the change
      onNavigate(url, undefined, true);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          placeholder="Enter URL to catch..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={isLoading}
        />
      </div>
      <button
        type="submit"
        className={`px-6 py-2 rounded-lg flex items-center gap-2 transition-all whitespace-nowrap font-medium ${
          isLoading 
            ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' 
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
      >
        {isLoading ? (
          <>
            <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
            Stop
          </>
        ) : (
          <>
            Go <ArrowRight size={18} />
          </>
        )}
      </button>
    </form>
  );
};
