import React, { useMemo, useState } from 'react';
import { Link, Image, Video, Download, Eye, ExternalLink, Link as LinkIcon, Play } from 'lucide-react';
import type { Resource } from '../../types';
import { M3U8DownloaderModal } from '../media/M3U8DownloaderModal';
import { SegmentListModal } from '../media/SegmentListModal';
import { VideoPreview } from '../media/VideoPreview';
import { formatFilename, formatSize } from '../../utils/formatting';

interface ResourceTabsProps {
  resources: Resource[];
  filterText: string;
  onNavigate: (url: string) => void;
  onPreviewImage: (resource: Resource) => void;
  onPreviewVideo: (resource: Resource) => void;
  pageTitle?: string;
  pageUrl?: string;
  activeTab?: 'links' | 'images' | 'videos';
  onTabChange?: (tab: 'links' | 'images' | 'videos') => void;
}

export const ResourceTabs: React.FC<ResourceTabsProps> = ({ 
  resources, 
  filterText,
  onNavigate,
  onPreviewImage,
  onPreviewVideo,
  pageTitle = "",
  pageUrl = "",
  activeTab: externalActiveTab,
  onTabChange
}) => {
  const [internalActiveTab, setInternalActiveTab] = useState<'links' | 'images' | 'videos'>('links');
  
  const activeTab = externalActiveTab || internalActiveTab;
  const setActiveTab = (tab: 'links' | 'images' | 'videos') => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalActiveTab(tab);
    }
  };
  const [hoveredVideo, setHoveredVideo] = useState<string | null>(null);
  
  // Modals state
  const [downloaderOpen, setDownloaderOpen] = useState(false);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  
  // Image sequential loading state
  const [loadedImageCount, setLoadedImageCount] = useState(12);

  // Split resources by type for independent rendering
  const linkResources = useMemo(() => 
    resources.filter(res => res.type === 'link' && (!filterText || res.url.toLowerCase().includes(filterText.toLowerCase()) || (res.title && res.title.toLowerCase().includes(filterText.toLowerCase()))))
  , [resources, filterText]);

  const imageResources = useMemo(() => 
    resources.filter(res => res.type === 'image' && (!filterText || res.url.toLowerCase().includes(filterText.toLowerCase()) || (res.title && res.title.toLowerCase().includes(filterText.toLowerCase()))))
  , [resources, filterText]);

  const videoResources = useMemo(() => {
    let list = resources.filter(res => res.type === 'video' && (!filterText || res.url.toLowerCase().includes(filterText.toLowerCase()) || (res.title && res.title.toLowerCase().includes(filterText.toLowerCase()))));
    
    // Sort videos
    list.sort((a, b) => {
      // 1. Sort by Size (Descending)
      const sizeA = a.meta?.size || 0;
      const sizeB = b.meta?.size || 0;
      if (sizeA !== sizeB) return sizeB - sizeA;

      // 2. Prioritize M3U8
      if (a.meta?.isM3u8 && !b.meta?.isM3u8) return -1;
      if (!a.meta?.isM3u8 && b.meta?.isM3u8) return 1;

      // 3. Sort by Segment Count (Descending)
      const segA = a.meta?.segmentCount || 0;
      const segB = b.meta?.segmentCount || 0;
      if (segA !== segB) return segB - segA;

      return 0;
    });
    return list;
  }, [resources, filterText]);

  // Reset loaded count ONLY when filter or resources change, NOT when activeTab changes
  React.useEffect(() => {
    setLoadedImageCount(12);
  }, [filterText, resources]);

  // Sequentially load more images
  React.useEffect(() => {
    if (loadedImageCount >= imageResources.length) return;

    const timer = setInterval(() => {
      setLoadedImageCount(prev => Math.min(prev + 3, imageResources.length));
    }, 200);

    return () => clearInterval(timer);
  }, [loadedImageCount, imageResources.length]);

  const filteredResources = useMemo(() => {
    switch (activeTab) {
      case 'links': return linkResources;
      case 'images': return imageResources;
      case 'videos': return videoResources;
      default: return [];
    }
  }, [activeTab, linkResources, imageResources, videoResources]);

  const counts = useMemo(() => ({
    links: linkResources.length,
    images: imageResources.length,
    videos: videoResources.length,
  }), [linkResources, imageResources, videoResources]);

  const handleSegmentList = (res: Resource) => {
    setSelectedResource(res);
    setSegmentModalOpen(true);
  };

  const handleDownloadVideo = (res: Resource) => {
    if (res.meta?.isM3u8) {
      setSelectedResource(res);
      setDownloaderOpen(true);
    } else {
      // Use backend download endpoint to handle headers and CORS
      const downloadUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/download?url=${encodeURIComponent(res.url)}&filename=${encodeURIComponent(formatFilename(res, pageTitle))}&referer=${encodeURIComponent(pageUrl)}`;
      
      const a = document.createElement('a');
      a.href = downloadUrl;
      // No download attribute needed as backend sets Content-Disposition
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const renderVideoItem = (res: Resource) => {
    const filename = formatFilename(res, pageTitle);
    const isM3u8 = res.meta?.isM3u8;
    const isHovered = hoveredVideo === res.id;

    return (
      <div 
        key={res.id} 
        className="group relative bg-white border border-gray-100 rounded-lg p-3 hover:shadow-md transition-all hover:border-blue-200"
        onMouseEnter={() => setHoveredVideo(res.id)}
        onMouseLeave={() => setHoveredVideo(null)}
      >
        <div className="flex gap-4">
          {/* Thumbnail / Preview Area */}
          <div className="w-40 h-24 bg-gray-900 rounded flex-shrink-0 relative overflow-hidden flex items-center justify-center">
            {isHovered ? (
              <VideoPreview 
                url={res.url} 
                isM3u8={isM3u8} 
                className="w-full h-full absolute inset-0"
              />
            ) : (
              <div className="text-gray-500">
                <Play size={24} />
              </div>
            )}
            
            {/* Type Badge */}
            <div className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
              {isM3u8 ? 'M3U8' : 'MP4'}
            </div>
            {/* Duration/Segments Badge */}
            {(res.meta?.duration || res.meta?.segmentCount) && (
              <div className="absolute top-1 left-1 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded backdrop-blur-sm">
                {res.meta.duration || `${res.meta.segmentCount} segs`}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium text-sm text-gray-800 truncate" title={res.title || filename}>
                  {res.title || filename}
                </h3>
                {res.meta?.size && (
                  <span className="text-xs text-gray-500 font-mono whitespace-nowrap">
                    {formatSize(res.meta.size)}
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-400 mt-1 truncate font-mono">{res.url}</div>
            </div>

            <div className="flex items-center gap-2 mt-2">
              <button 
                onClick={() => handleDownloadVideo(res)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded text-xs font-medium hover:bg-blue-100 transition-colors"
              >
                <Download size={14} /> Download
              </button>
              {isM3u8 && (
                <button 
                  onClick={() => handleSegmentList(res)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-600 rounded text-xs font-medium hover:bg-purple-100 transition-colors"
                >
                  <LinkIcon size={14} /> Segments
                </button>
              )}
              <button 
                onClick={() => onPreviewVideo(res)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 text-gray-600 rounded text-xs font-medium hover:bg-gray-100 transition-colors"
              >
                <Eye size={14} /> Preview
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex border-b border-gray-200 bg-white sticky top-0 z-10">
        {[
          { id: 'links', icon: Link, label: 'Links', count: counts.links },
          { id: 'images', icon: Image, label: 'Images', count: counts.images },
          { id: 'videos', icon: Video, label: 'Videos', count: counts.videos },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-medium transition-colors border-b-2 ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-600 bg-blue-50/50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
              {tab.count}
            </span>
          </button>
        ))}
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {activeTab === 'videos' ? (
          <div className="space-y-3">
             {filteredResources.map(res => renderVideoItem(res))}
          </div>
        ) : (
          /* Keep existing list rendering logic for other tabs, simplified for this snippet */
          <div className="grid grid-cols-1 gap-3">
             {/* ... existing implementation for links/images ... */}
             {filteredResources.map((res, idx) => {
                if (activeTab === 'images' && idx >= loadedImageCount) return null;
                
                // Existing simple render for links/images
                if (res.type === 'image') {
                    return (
                        <div key={res.id} className="bg-white p-3 rounded border border-gray-200 shadow-sm flex gap-3">
                            <div className="w-20 h-20 bg-gray-100 rounded overflow-hidden flex-shrink-0 cursor-pointer" onClick={() => onPreviewImage(res)}>
                                <img src={res.url} alt={res.title} className="w-full h-full object-cover" loading="lazy" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium truncate" title={res.title}>{res.title || "Image"}</div>
                                <div className="text-xs text-gray-400 mt-1 font-mono truncate">{res.url}</div>
                                <div className="text-xs text-gray-400 mt-1">{res.meta?.width}x{res.meta?.height}</div>
                                <div className="mt-2 flex gap-2">
                                   <button onClick={() => onPreviewImage(res)} className="p-1 hover:bg-gray-100 rounded text-gray-600"><Eye size={14}/></button>
                                   <a href={res.url} download target="_blank" className="p-1 hover:bg-gray-100 rounded text-gray-600"><Download size={14}/></a>
                                </div>
                            </div>
                        </div>
                    );
                }
                // Links
                 return (
                    <div key={res.id} className="bg-white p-3 rounded border border-gray-200 shadow-sm flex items-start gap-3">
                        <div className="mt-1 text-blue-500"><LinkIcon size={16} /></div>
                        <div className="flex-1 min-w-0">
                             <div className="text-sm font-medium truncate text-blue-600 cursor-pointer hover:underline" onClick={() => onNavigate(res.url)}>{res.title || res.url}</div>
                             <div className="text-xs text-gray-400 mt-1 font-mono truncate">{res.url}</div>
                        </div>
                        <a href={res.url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-blue-600"><ExternalLink size={14}/></a>
                    </div>
                 );
             })}
          </div>
        )}
      </div>

      {/* Modals */}
      {selectedResource && (
        <>
           <M3U8DownloaderModal 
            isOpen={downloaderOpen}
            onClose={() => setDownloaderOpen(false)}
            m3u8Url={selectedResource.url}
            filename={formatFilename(selectedResource, pageTitle)}
            referer={pageUrl}
          />
           <SegmentListModal
             isOpen={segmentModalOpen}
             onClose={() => setSegmentModalOpen(false)}
             m3u8Url={selectedResource.url}
           />
           {/* Other modals if needed */}
        </>
      )}
    </div>
  );
};
