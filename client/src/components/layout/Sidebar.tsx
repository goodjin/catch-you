import React, { useState, useEffect } from 'react';
import { Clock, Star, Calendar, Trash2, CheckSquare, Square, ArrowLeft, ArrowRight, Search, Filter } from 'lucide-react';
import type { PageInfo, HistoryItem } from '../../types';
import { api } from '../../api/client';

interface SidebarProps {
  onSelect: (url: string, item?: HistoryItem) => void;
  isOpen: boolean;
  refreshTrigger?: number; // Prop to trigger refresh from parent
  currentUrl?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ onSelect, isOpen, refreshTrigger, currentUrl }) => {
  const [activeTab, setActiveTab] = useState<'history' | 'favorites'>('history');
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);

  // Filter & Sort
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'frequency'>('date');
  const [showSortMenu, setShowSortMenu] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadItems();
    }
  }, [isOpen, activeTab, date, page, refreshTrigger, sortBy, searchText]); // Add dependencies

  const loadItems = async () => {
    setLoading(true);
    try {
      let res;
      if (activeTab === 'history') {
        res = await api.getHistory(date, page, 10, sortBy, searchText);
      } else {
        res = await api.getFavorites(page, 10, searchText);
      }
      
      if (res && Array.isArray(res.items)) {
        setItems(res.items);
        setTotal(res.total);
        setHasMore(res.total > page * 10);
      } else {
        setItems([]);
        setTotal(0);
        setHasMore(false);
      }
      // Clear selection on refresh
      setSelectedIds(new Set());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === items.length && items.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map(i => i.id)));
    }
  };

  const handleDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} items?`)) return;

    try {
      const ids = Array.from(selectedIds);
      if (activeTab === 'history') {
        await api.deleteHistory(date, ids);
      } else {
        await api.deleteFavorites(ids);
      }
      loadItems();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddToFavorites = async () => {
    if (selectedIds.size === 0) return;
    
    try {
      const selectedItems = items.filter(i => selectedIds.has(i.id));
      for (const item of selectedItems) {
        await api.addFavorite(item);
      }
      alert('Added to favorites!');
      if (activeTab === 'favorites') loadItems();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteItem = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      if (activeTab === 'history') {
        await api.deleteHistory(date, [id]);
      } else {
        await api.deleteFavorites([id]);
      }
      // Optimistic update or reload
      setItems(prev => prev.filter(i => i.id !== id));
      // Also remove from selection if selected
      if (selectedIds.has(id)) {
        const newSet = new Set(selectedIds);
        newSet.delete(id);
        setSelectedIds(newSet);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const totalPages = Math.ceil(total / 10) || 1;
  const handlePrevPage = () => {
    if (page > 1) setPage(p => p - 1);
  };
  const handleNextPage = () => {
    if (page < totalPages) setPage(p => p + 1);
  };

  if (!isOpen) return null;

  return (
    <div className="w-80 bg-white border-r border-gray-200 h-full flex flex-col shadow-lg transition-all duration-300">
      
      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => { setActiveTab('history'); setPage(1); }}
          className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${
            activeTab === 'history' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <Clock size={16} /> History
        </button>
        <button
          onClick={() => { setActiveTab('favorites'); setPage(1); }}
          className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${
            activeTab === 'favorites' ? 'text-amber-600 border-b-2 border-amber-600 bg-amber-50/50' : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <Star size={16} /> Favorites
        </button>
      </div>

      {/* Toolbar */}
      <div className="p-3 border-b border-gray-100 bg-gray-50 space-y-3">
        {/* Search & Sort */}
        <div className="flex gap-2">
            <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input 
                    type="text"
                    value={searchText}
                    onChange={(e) => { setSearchText(e.target.value); setPage(1); }}
                    placeholder="Search..."
                    className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:border-blue-500"
                />
            </div>
            
            {activeTab === 'history' && (
                <div className="relative">
                    <button 
                        onClick={() => setShowSortMenu(!showSortMenu)}
                        className={`p-1.5 border border-gray-200 rounded-md bg-white text-gray-600 hover:text-blue-600 ${showSortMenu ? 'border-blue-500 text-blue-600' : ''}`}
                        title="Sort"
                    >
                        <Filter size={14} />
                    </button>
                    
                    {showSortMenu && (
                        <div className="absolute right-0 top-full mt-1 w-32 bg-white border border-gray-200 rounded-md shadow-lg z-10 py-1">
                            <button 
                                onClick={() => { setSortBy('date'); setShowSortMenu(false); setPage(1); }}
                                className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-50 ${sortBy === 'date' ? 'text-blue-600 font-medium' : 'text-gray-700'}`}
                            >
                                Sort by Date
                            </button>
                            <button 
                                onClick={() => { setSortBy('frequency'); setShowSortMenu(false); setPage(1); }}
                                className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-50 ${sortBy === 'frequency' ? 'text-blue-600 font-medium' : 'text-gray-700'}`}
                            >
                                Sort by Freq
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>

        {activeTab === 'history' && (
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-md px-2 py-1.5">
            <Calendar size={14} className="text-gray-400" />
            <input 
              type="date" 
              value={date} 
              onChange={(e) => { setDate(e.target.value); setPage(1); }}
              className="text-xs border-none focus:ring-0 text-gray-600 w-full outline-none"
            />
          </div>
        )}
        
        <div className="flex items-center justify-between">
          <button 
            onClick={toggleSelectAll}
            className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900"
          >
            {items.length > 0 && selectedIds.size === items.length ? <CheckSquare size={14} /> : <Square size={14} />}
            Select All
          </button>
          
          <div className="flex items-center gap-2">
            {activeTab === 'history' && selectedIds.size > 0 && (
              <button 
                onClick={handleAddToFavorites}
                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded"
                title="Add to Favorites"
              >
                <Star size={14} />
              </button>
            )}
            {selectedIds.size > 0 && (
              <button 
                onClick={handleDelete}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                title="Delete Selected"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {loading && items.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">No items found</div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {items.map((item) => (
              <li key={item.id} className="group relative">
                <div 
                  className={`flex items-start gap-2 p-2 rounded-lg transition-colors ${
                    item.info.url === currentUrl 
                      ? "bg-blue-100 border-l-4 border-blue-500" 
                      : "hover:bg-gray-50 border-l-4 border-transparent"
                  }`}
                >
                  <button 
                    onClick={() => toggleSelect(item.id)}
                    className="mt-1 text-gray-400 hover:text-gray-600"
                  >
                    {selectedIds.has(item.id) ? <CheckSquare size={16} className="text-blue-500" /> : <Square size={16} />}
                  </button>
                  
                  <button 
                    onClick={() => onSelect(item.info.url, item)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="font-medium text-sm text-gray-800 truncate" title={item.info.title}>
                      {item.info.title || "Untitled"}
                    </div>
                    <div className="text-xs text-gray-500 truncate mt-0.5 font-mono opacity-80">{item.info.url}</div>
                    <div className="text-[10px] text-gray-400 mt-1 flex justify-between">
                      <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                      {item.info.resources?.length > 0 && (
                        <span className="bg-gray-100 px-1.5 rounded-full">{item.info.resources.length} res</span>
                      )}
                    </div>
                  </button>

                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1 self-center">
                    <button
                      onClick={(e) => handleDeleteItem(e, item.id)}
                      className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pagination */}
      <div className="p-3 border-t border-gray-100 flex items-center justify-between bg-gray-50">
          <button 
              onClick={handlePrevPage}
              disabled={page === 1}
              className="p-1.5 rounded hover:bg-gray-200 text-gray-500 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-gray-500 disabled:hover:bg-transparent"
          >
              <ArrowLeft size={16} />
          </button>
          <span className="text-xs text-gray-500">
              Page {page} of {totalPages}
          </span>
          <button 
              onClick={handleNextPage}
              disabled={page >= totalPages}
              className="p-1.5 rounded hover:bg-gray-200 text-gray-500 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-gray-500 disabled:hover:bg-transparent"
          >
              <ArrowRight size={16} />
          </button>
      </div>
    </div>
  );
};
