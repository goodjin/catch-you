
import React, { useEffect, useState } from 'react';
import { X, Save, RefreshCw, Plus } from 'lucide-react';
import { api } from '../../api/client';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Config {
  debug: boolean;
  headless: boolean;
  blacklist: string[];
  headers: Record<string, string>;
  timeout: number;
  proxy: {
    mode: 'none' | 'manual' | 'auto';
    url?: string;
  };
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [config, setConfig] = useState<Config>({
    debug: false,
    headless: false,
    blacklist: [],
    headers: {},
    timeout: 30,
    proxy: { mode: 'none', url: '' }
  });
  const [loading, setLoading] = useState(false);
  const [blacklistText, setBlacklistText] = useState('');
  const [headerKey, setHeaderKey] = useState('');
  const [headerValue, setHeaderValue] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadConfig();
    }
  }, [isOpen]);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const data = await api.getConfig();
      setConfig(data);
      setBlacklistText(data.blacklist.join('\n'));
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const newBlacklist = blacklistText
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      const newConfig = {
        ...config,
        blacklist: newBlacklist
      };

      await api.saveConfig(newConfig);
      onClose();
    } catch (error) {
      console.error('Failed to save config:', error);
    } finally {
      setLoading(false);
    }
  };

  const addHeader = () => {
    if (headerKey.trim() && headerValue.trim()) {
      setConfig(prev => ({
        ...prev,
        headers: {
          ...prev.headers,
          [headerKey.trim()]: headerValue.trim()
        }
      }));
      setHeaderKey('');
      setHeaderValue('');
    }
  };

  const removeHeader = (key: string) => {
    const newHeaders = { ...config.headers };
    delete newHeaders[key];
    setConfig(prev => ({
      ...prev,
      headers: newHeaders
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border border-gray-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="font-semibold text-lg text-gray-800">Settings</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-8">
          
          {/* Debug & Browser Settings Section */}
          <section className="grid grid-cols-2 gap-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900">Debug Mode</h4>
                <p className="text-xs text-gray-500">Log requests to server console.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={config.debug}
                  onChange={(e) => setConfig(prev => ({ ...prev, debug: e.target.checked }))}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900">Headless Mode</h4>
                <p className="text-xs text-gray-500">Run browser in background.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={config.headless}
                  onChange={(e) => setConfig(prev => ({ ...prev, headless: e.target.checked }))}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </section>

          {/* Timeout Section */}
          <section>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900">Scraping Timeout</h4>
                <p className="text-sm text-gray-500">Maximum time to wait for page load (seconds).</p>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="number" 
                  min="5"
                  max="300"
                  value={config.timeout}
                  onChange={(e) => setConfig(prev => ({ ...prev, timeout: parseInt(e.target.value) || 30 }))}
                  className="w-20 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <span className="text-sm text-gray-500">s</span>
              </div>
            </div>
          </section>

          {/* Custom Headers Section */}
          <section className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-900">Custom HTTP Headers</h4>
              <p className="text-sm text-gray-500">
                Add custom headers like Cookie or User-Agent to bypass restrictions.
              </p>
            </div>
            
            <div className="space-y-3">
              {Object.entries(config.headers).map(([key, value]) => (
                <div key={key} className="flex items-center gap-2 bg-gray-50 p-2 rounded-md group">
                  <span className="text-sm font-medium text-gray-700 w-1/3 truncate" title={key}>{key}</span>
                  <span className="text-sm text-gray-500 flex-1 truncate" title={value}>{value}</span>
                  <button
                    onClick={() => removeHeader(key)}
                    className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Key (e.g. Cookie)"
                  value={headerKey}
                  onChange={(e) => setHeaderKey(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Value"
                  value={headerValue}
                  onChange={(e) => setHeaderValue(e.target.value)}
                  className="flex-[2] px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={addHeader}
                  disabled={!headerKey.trim() || !headerValue.trim()}
                  className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          {/* Blacklist Section */}
          <section>
            <h4 className="font-medium text-gray-900 mb-3">Domain Blacklist</h4>
            <p className="text-sm text-gray-500 mb-3">
              Enter domains to block (one per line). Requests matching these domains will be ignored.
            </p>
            <textarea
              value={blacklistText}
              onChange={(e) => setBlacklistText(e.target.value)}
              className="w-full h-40 p-3 text-sm font-mono border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
              placeholder="example.com&#10;analytics.google.com"
            />
          </section>

          {/* Proxy Section */}
          <section>
            <h4 className="font-medium text-gray-900 mb-3">Proxy Settings</h4>
            <div className="space-y-4">
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="proxyMode"
                    checked={config.proxy.mode === 'none'}
                    onChange={() => setConfig(prev => ({ ...prev, proxy: { ...prev.proxy, mode: 'none' } }))}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">No Proxy</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="proxyMode"
                    checked={config.proxy.mode === 'auto'}
                    onChange={() => setConfig(prev => ({ ...prev, proxy: { ...prev.proxy, mode: 'auto' } }))}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Auto (System)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="proxyMode"
                    checked={config.proxy.mode === 'manual'}
                    onChange={() => setConfig(prev => ({ ...prev, proxy: { ...prev.proxy, mode: 'manual' } }))}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Manual</span>
                </label>
              </div>

              {config.proxy.mode === 'manual' && (
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Proxy URL</label>
                  <input
                    type="text"
                    value={config.proxy.url || ''}
                    onChange={(e) => setConfig(prev => ({ ...prev, proxy: { ...prev.proxy, url: e.target.value } }))}
                    placeholder="http://127.0.0.1:7890 or socks5://127.0.0.1:1080"
                    className="w-full p-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
              )}
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 rounded-b-xl">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <RefreshCw className="animate-spin" size={16} /> : <Save size={16} />}
            Save Changes
          </button>
        </div>

      </div>
    </div>
  );
};
