import React, { useState } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { AddressBar } from "./components/layout/AddressBar";
import { ResourceTabs } from "./components/resources/ResourceTabs";
import { Lightbox } from "./components/media/Lightbox";
import { VideoPlayerModal } from "./components/media/VideoPlayerModal";
import { api } from "./api/client";
import type { PageInfo, Resource, HistoryItem } from "./types";
import { Layout, Filter, Settings, XCircle } from "lucide-react";
import { SettingsModal } from "./components/common/SettingsModal";

function App() {
  const [currentUrl, setCurrentUrl] = useState<string>("");
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionHistory, setSessionHistory] = useState<{ info: PageInfo; timestamp: number }[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<'links' | 'images' | 'videos'>('links');

  // Interaction State
  const [filterText, setFilterText] = useState("");
  const [previewImage, setPreviewImage] = useState<Resource | null>(null);
  const [previewVideo, setPreviewVideo] = useState<Resource | null>(null);

  const handleAbort = async () => {
    try {
      await api.abort();
      setLoading(false);
      setError("Navigation aborted by user");
    } catch (e) {
      console.error("Failed to abort:", e);
    }
  };

  const handleNavigate = async (url: string, historyItem?: HistoryItem, forceRefetch: boolean = false) => {
    if (!url) return;
    
    // Normalize URL
    const normalizedUrl = url.replace(/\/$/, "");
    
    // Reset state for new navigation
    setError(null);
    // Update address bar immediately for better feedback
    setCurrentUrl(url);

    // 1. If we have history item (from history sidebar), use it directly
    if (!forceRefetch && historyItem && historyItem.info && historyItem.info.resources) {
      setPageInfo(historyItem.info);
      setLoading(false);
      // Restore the tab that was active when this item was recorded
      if (historyItem.lastTab) {
        setActiveTab(historyItem.lastTab as any);
      }
      return;
    }

    // 2. Check if the URL is already in current session history (Cache Hit)
    if (!forceRefetch) {
      const cachedItem = sessionHistory.find(item => {
        const cachedUrl = item.info.url.replace(/\/$/, "");
        return cachedUrl === normalizedUrl;
      });

      if (cachedItem && cachedItem.info.resources) {
        setPageInfo(cachedItem.info);
        setLoading(false);
        return;
      }
    }
    
    // 3. Otherwise, fetch from backend
    setLoading(true);
    setPageInfo(null);
    setActiveTab('links'); // Reset to links for new page
    
    const referer = pageInfo?.url || "";
    
    try {
      const config = await api.getConfig();
      
      // Merge browser headers with user config (user config takes precedence)
      const mergedHeaders = {
        'User-Agent': navigator.userAgent,
        'Accept-Language': navigator.language,
        ...config.headers
      };

      const res = await api.navigate({ 
        url, 
        referer, 
        headers: mergedHeaders 
      });

      if (res.success && res.data) {
        setPageInfo(res.data);
        // Update currentUrl to final URL (in case of redirects)
        setCurrentUrl(res.data.url);
        
        const newHistoryItem = { info: res.data, timestamp: Date.now(), lastTab: activeTab };
        
        // Save to backend history
        try {
          await api.addHistory(res.data, activeTab);
          setHistoryRefreshTrigger(prev => prev + 1); // Trigger sidebar refresh
        } catch (e) {
          console.error("Failed to save history:", e);
        }

        // Add to session history
        setSessionHistory(prev => {
          // De-dupe based on URL
          const filtered = prev.filter(item => item.info.url !== res.data!.url);
          return [newHistoryItem, ...filtered];
        });
      } else {
        setError(res.error?.message || "Failed to analyze page. Please check the URL and try again.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: 'links' | 'images' | 'videos') => {
     setActiveTab(tab);
     // Update history record in background without triggering refresh
     if (pageInfo) {
       api.addHistory(pageInfo, tab).catch(() => {});
     }
   };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden text-slate-800 font-sans">
      {/* Sidebar */}
      <Sidebar 
        onSelect={(url, item) => handleNavigate(url, item)} 
        isOpen={sidebarOpen} 
        refreshTrigger={historyRefreshTrigger}
        currentUrl={currentUrl}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 p-4 shadow-sm z-20">
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
              >
                <Layout size={20} />
              </button>
              <div className="flex-1">
                <AddressBar 
                  currentUrl={currentUrl} 
                  isLoading={loading} 
                  onNavigate={handleNavigate} 
                  onAbort={handleAbort}
                />
              </div>
              <button 
                onClick={() => setSettingsOpen(true)}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
                title="Settings"
              >
                <Settings size={20} />
              </button>
            </div>
            
            {/* Filter Bar */}
            {pageInfo && (
               <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border border-gray-200">
                  <Filter size={16} className="text-gray-400 ml-2" />
                  <input 
                    type="text" 
                    placeholder="Filter resources by domain or name..." 
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    className="bg-transparent border-none focus:outline-none text-sm w-full"
                  />
               </div>
            )}
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-hidden relative">
          {error && (
            <div className="p-4 m-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
              Error: {error}
            </div>
          )}
          
          {!pageInfo && !loading && !error && (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-4">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                 <Layout size={32} className="text-gray-400" />
              </div>
              <p>Enter a URL above to start catching resources</p>
            </div>
          )}

          {loading && !pageInfo && (
             <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-4">
               <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
               <p className="animate-pulse">Analyzing page content...</p>
             </div>
          )}

          {pageInfo && (
            <ResourceTabs 
              resources={pageInfo.resources} 
              filterText={filterText}
              onNavigate={handleNavigate}
              onPreviewImage={setPreviewImage}
              onPreviewVideo={setPreviewVideo}
              pageTitle={pageInfo.title}
              pageUrl={pageInfo.url}
              activeTab={activeTab}
              onTabChange={handleTabChange}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {previewImage && (
        <Lightbox 
          src={previewImage.url} 
          alt={previewImage.title} 
          onClose={() => setPreviewImage(null)} 
        />
      )}
      
      {previewVideo && (
        <VideoPlayerModal 
          src={previewVideo.url} 
          onClose={() => setPreviewVideo(null)} 
        />
      )}
      {/* Settings Modal */}
      <SettingsModal 
        isOpen={settingsOpen} 
        onClose={() => setSettingsOpen(false)} 
      />
    </div>
  );
}

export default App;
