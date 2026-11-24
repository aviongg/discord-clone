import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Hash, Paperclip, Loader2, Calendar } from 'lucide-react';
import { SearchMessageResult, SearchResponse } from '@discord-clone/shared';
import { apiRequest } from '../../services/api';

interface SearchHeaderInputProps {
  serverId?: string;
  channelId?: string;
  onSelectMessage?: (message: SearchMessageResult) => void;
}

export const SearchHeaderInput: React.FC<SearchHeaderInputProps> = ({
  serverId,
  channelId,
  onSelectMessage,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<SearchMessageResult[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmed = text.trim();
    if (!trimmed) {
      setResults([]);
      setTotalCount(0);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsOpen(true);

    debounceRef.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        params.set('q', trimmed);
        if (serverId) params.set('serverId', serverId);
        if (channelId) params.set('channelId', channelId);

        const data = await apiRequest<SearchResponse>(`/api/search/messages?${params.toString()}`);
        setResults(data.results || []);
        setTotalCount(data.total || 0);
      } catch (err) {
        console.error('Search query failed:', err);
      } finally {
        setIsLoading(false);
      }
    }, 300);
  };

  const highlightMatches = (text: string, searchTerm: string) => {
    if (!searchTerm.trim()) return text;
    const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

    return parts.map((part, i) =>
      part.toLowerCase() === searchTerm.toLowerCase() ? (
        <mark key={i} className="bg-[#5865f2]/40 text-white font-bold rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div ref={containerRef} className="relative select-none">
      {/* Search Bar Input */}
      <div className="relative flex items-center">
        <input
          type="text"
          value={query}
          onChange={e => handleSearch(e.target.value)}
          onFocus={() => {
            if (query.trim()) setIsOpen(true);
          }}
          placeholder="Search messages..."
          className="w-40 focus:w-64 transition-all duration-200 h-7 pl-2 pr-7 text-xs rounded bg-[#1e1f22] text-[#dbdee1] placeholder-[#949ba4] outline-none border border-transparent focus:border-[#5865f2]"
        />
        <div className="absolute right-2 text-[#949ba4] pointer-events-none">
          {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
        </div>
        {query && (
          <button
            onClick={() => {
              setQuery('');
              setResults([]);
              setIsOpen(false);
            }}
            className="absolute right-6 text-[#949ba4] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Search Results Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 top-9 w-96 max-h-[460px] bg-[#111214] border border-[#202225] rounded-lg shadow-2xl z-50 flex flex-col overflow-hidden text-xs">
          {/* Header */}
          <div className="px-3 py-2 bg-[#1e1f22] border-b border-[#2b2d31] flex items-center justify-between text-[#949ba4] font-semibold">
            <span>
              {isLoading
                ? 'Searching messages...'
                : totalCount === 0
                ? 'No matching results'
                : `${totalCount} message result${totalCount > 1 ? 's' : ''}`}
            </span>
            {query && <span className="font-mono text-[10px] text-[#5865f2]">"{query}"</span>}
          </div>

          {/* Results List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#202225]">
            {results.map(item => (
              <div
                key={item.id}
                onClick={() => {
                  onSelectMessage?.(item);
                  setIsOpen(false);
                }}
                className="p-3 hover:bg-[#2b2d31]/60 cursor-pointer transition-colors space-y-1.5"
              >
                {/* Meta Header */}
                <div className="flex items-center justify-between text-[#949ba4]">
                  <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                    <img
                      src={item.sender.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                      alt={item.sender.displayName}
                      className="w-4 h-4 rounded-full object-cover shrink-0"
                    />
                    <span className="font-semibold text-white truncate">
                      {item.sender.displayName || item.sender.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-[#80848e] shrink-0">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Location indicator */}
                <div className="flex items-center gap-1 text-[11px] text-[#5865f2]">
                  <Hash className="w-3 h-3" />
                  <span className="font-medium">
                    {item.channelName ? `#${item.channelName}` : 'Direct Message'}
                  </span>
                  {item.serverName && (
                    <span className="text-[#80848e]">in {item.serverName}</span>
                  )}
                </div>

                {/* Content excerpt with matches highlighted */}
                <p className="text-[#dbdee1] leading-relaxed break-words line-clamp-3">
                  {highlightMatches(item.content, query)}
                </p>

                {/* Attachment badge */}
                {item.attachments && item.attachments.length > 0 && (
                  <div className="flex items-center gap-1 text-[10px] text-[#00a8fc] font-medium pt-0.5">
                    <Paperclip className="w-3 h-3" />
                    <span>{item.attachments.length} file attachment{item.attachments.length > 1 ? 's' : ''}</span>
                  </div>
                )}
              </div>
            ))}

            {results.length === 0 && !isLoading && (
              <div className="p-8 text-center text-[#949ba4]">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="font-medium text-sm text-[#dbdee1]">No results found</p>
                <p className="text-xs mt-1 text-[#80848e]">
                  Try searching for different keywords or checking spelling.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
