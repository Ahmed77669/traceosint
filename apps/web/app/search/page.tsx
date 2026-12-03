'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Search as SearchIcon,
  Shield,
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle,
  ExternalLink,
  Download,
  Bookmark,
  BookmarkCheck,
  StopCircle,
  Filter,
  Sparkles,
  Info,
  Layers,
} from 'lucide-react';
import type { PlatformResult, SearchType, PlatformCategory, ConfidenceLevel } from '@traceosint/types';
import { fetchApi, getEventSource } from '@/lib/api';
import { cn } from '@/lib/utils';

export default function SearchPage() {
  const [queryType, setQueryType] = useState<SearchType>('username');
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchId, setSearchId] = useState<string | null>(null);
  const [results, setResults] = useState<PlatformResult[]>([]);
  const [platformStatuses, setPlatformStatuses] = useState<Record<string, 'pending' | 'checking' | 'found' | 'not_found' | 'error' | 'rate_limited'>>({});
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'found' | 'not_found'>('all');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchStats, setSearchStats] = useState<{ total: number; checked: number; found: number }>({
    total: 12,
    checked: 0,
    found: 0,
  });

  const eventSourceRef = useRef<EventSource | null>(null);

  // Clean up SSE connection on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const handleStartSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    // Reset states
    setIsSearching(true);
    setResults([]);
    setPlatformStatuses({});
    setErrorMessage(null);
    setSearchStats({ total: 12, checked: 0, found: 0 });

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    try {
      // 1. Initiate search on API
      const res = await fetchApi<{ searchId: string; status: string }>('/api/search', {
        method: 'POST',
        body: JSON.stringify({
          type: queryType,
          query: query.trim(),
        }),
      });

      const currentSearchId = res.searchId;
      setSearchId(currentSearchId);

      // 2. Connect to SSE stream
      const es = getEventSource(`/api/search/${currentSearchId}/events`);
      eventSourceRef.current = es;

      es.addEventListener('search_started', (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          const total = payload.data?.platformCount || 12;
          setSearchStats((prev) => ({ ...prev, total }));
        } catch {}
      });

      es.addEventListener('platform_started', (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          const pid = payload.data?.platformId;
          if (pid) {
            setPlatformStatuses((prev) => ({ ...prev, [pid]: 'checking' }));
          }
        } catch {}
      });

      es.addEventListener('platform_result', (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          const result: PlatformResult = payload.data;
          if (result) {
            setResults((prev) => {
              const existingIdx = prev.findIndex((r) => r.platformId === result.platformId);
              if (existingIdx >= 0) {
                const next = [...prev];
                next[existingIdx] = result;
                return next;
              }
              return [...prev, result];
            });

            setPlatformStatuses((prev) => ({
              ...prev,
              [result.platformId]: result.status as any,
            }));

            setSearchStats((prev) => ({
              ...prev,
              checked: prev.checked + 1,
              found: result.status === 'found' ? prev.found + 1 : prev.found,
            }));
          }
        } catch {}
      });

      es.addEventListener('search_completed', () => {
        setIsSearching(false);
        es.close();
      });

      es.addEventListener('search_cancelled', () => {
        setIsSearching(false);
        es.close();
      });

      es.addEventListener('search_timeout', () => {
        setIsSearching(false);
        es.close();
      });

      es.onerror = () => {
        // SSE closed or completed
        setIsSearching(false);
        es.close();
      };
    } catch (err: any) {
      setIsSearching(false);
      setErrorMessage(err.message || 'Failed to start search. Please verify backend is active.');
    }
  };

  const handleCancelSearch = async () => {
    if (!searchId) return;
    try {
      await fetchApi(`/api/search/${searchId}`, { method: 'DELETE' });
    } catch {}
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    setIsSearching(false);
  };

  const handleSaveResult = async (result: PlatformResult) => {
    if (!result.platformId) return;
    const key = `${result.platformId}-${result.username}`;
    if (savedIds.has(key)) return;

    try {
      // Save item
      setSavedIds((prev) => new Set([...prev, key]));
      const searchResultId = (result as any).searchResultId;
      if (searchResultId) {
        await fetchApi('/api/saved', {
          method: 'POST',
          body: JSON.stringify({ searchResultId }),
        }).catch(() => {});
      }
    } catch {}
  };

  const handleExport = (format: 'csv' | 'json') => {
    if (!searchId) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    window.open(`${apiUrl}/api/search/${searchId}/export?format=${format}`, '_blank');
  };

  // Filter & categorize results
  const filteredResults = results.filter((r) => {
    if (statusFilter === 'found' && r.status !== 'found') return false;
    if (statusFilter === 'not_found' && r.status === 'found') return false;
    return true;
  });

  const progressPercent = searchStats.total > 0
    ? Math.min(100, Math.round((searchStats.checked / searchStats.total) * 100))
    : 0;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      {/* Search Header */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
          Public Identifier Lookup
        </h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Concurrent, real-time discovery across 12 public platforms. Never queries unauthorized sources.
        </p>
      </div>

      {/* Search Box */}
      <div className="rounded-2xl border border-border bg-card/80 p-6 sm:p-8 shadow-xl space-y-6">
        {/* Type Tabs */}
        <div className="flex items-center justify-center gap-2 border-b border-border/60 pb-5">
          {(['username', 'email', 'phone'] as SearchType[]).map((type) => (
            <button
              key={type}
              onClick={() => {
                setQueryType(type);
                setQuery('');
              }}
              className={cn(
                'px-5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all',
                queryType === type
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              )}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Input & Action */}
        <form onSubmit={handleStartSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                queryType === 'username'
                  ? 'Enter public username (e.g. john_doe, alex_dev)'
                  : queryType === 'email'
                  ? 'Enter public email (e.g. alex@example.com)'
                  : 'Enter phone in E.164 format (e.g. +201012345678)'
              }
              className="w-full h-13 pl-12 pr-4 rounded-xl bg-background border border-border/80 text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>

          <div className="flex gap-2">
            {isSearching ? (
              <button
                type="button"
                onClick={handleCancelSearch}
                className="h-13 px-6 rounded-xl bg-destructive/20 hover:bg-destructive/30 text-destructive border border-destructive/30 font-medium text-sm flex items-center gap-2 transition-all"
              >
                <StopCircle className="h-4 w-4" />
                <span>Cancel</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!query.trim()}
                className="h-13 px-8 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-500/10 transition-all"
              >
                <SearchIcon className="h-4 w-4" />
                <span>Search</span>
              </button>
            )}
          </div>
        </form>

        {errorMessage && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Live Search Progress */}
      {(isSearching || results.length > 0) && (
        <div className="rounded-xl border border-border bg-card/60 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              {isSearching ? (
                <Loader2 className="h-4 w-4 text-primary animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4 text-emerald-400" />
              )}
              <span className="font-semibold text-white">
                {isSearching ? 'Querying Public Sources in Real Time...' : 'Search Finished'}
              </span>
              <span className="text-muted-foreground font-mono">
                ({searchStats.checked} / {searchStats.total} completed • {searchStats.found} possible matches)
              </span>
            </div>

            {results.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('json')}
                  className="px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 flex items-center gap-1.5 border border-border transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  JSON
                </button>
                <button
                  onClick={() => handleExport('csv')}
                  className="px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 flex items-center gap-1.5 border border-border transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-background rounded-full h-2 overflow-hidden border border-border/60">
            <div
              className={cn(
                'h-full transition-all duration-300 rounded-full',
                isSearching ? 'bg-primary animate-pulse' : 'bg-emerald-500'
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Platform Status Chips */}
          <div className="flex flex-wrap gap-2 pt-1">
            {Object.keys(platformStatuses).length > 0 ? (
              Object.entries(platformStatuses).map(([pid, status]) => (
                <span
                  key={pid}
                  className={cn(
                    'text-[11px] font-mono px-2.5 py-1 rounded-md border flex items-center gap-1.5 capitalize transition-all',
                    status === 'found' && 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
                    status === 'checking' && 'bg-primary/10 border-primary/30 text-primary animate-pulse',
                    status === 'not_found' && 'bg-background/40 border-border text-gray-500',
                    (status as any) === 'not_configured' && 'bg-amber-500/10 border-amber-500/30 text-amber-400',
                    status === 'error' && 'bg-red-500/10 border-red-500/30 text-red-400',
                    status === 'rate_limited' && 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
                    status === 'pending' && 'bg-background/20 border-border/40 text-gray-600'
                  )}
                >
                  {status === 'checking' && <Loader2 className="h-3 w-3 animate-spin" />}
                  {status === 'found' && <CheckCircle className="h-3 w-3" />}
                  {status === 'not_found' && <XCircle className="h-3 w-3" />}
                  {(status as any) === 'not_configured' && <Info className="h-3 w-3 text-amber-400" />}
                  {pid.replace('_', ' ')}
                </span>
              ))
            ) : (
              (queryType === 'phone'
                ? ['facebook_phone', 'whatsapp', 'telegram']
                : queryType === 'email'
                ? ['gravatar', 'haveibeenpwned', 'github_email']
                : ['github', 'gitlab', 'reddit', 'devto', 'medium', 'stackoverflow', 'twitch', 'steam', 'youtube', 'pinterest', 'facebook', 'instagram']
              ).map((pid) => (
                <span
                  key={pid}
                  className="text-[11px] font-mono px-2.5 py-1 rounded-md border border-border/40 bg-background/20 text-gray-600 flex items-center gap-1.5 capitalize"
                >
                  {pid.replace('_', ' ')}
                </span>
              ))
            )}
          </div>
        </div>
      )}

      {/* Results Header & Filters */}
      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">Filter Results:</span>
              <div className="flex rounded-lg bg-secondary p-1 border border-border">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={cn(
                    'px-3 py-1 rounded text-xs font-medium transition-colors',
                    statusFilter === 'all' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  All ({results.length})
                </button>
                <button
                  onClick={() => setStatusFilter('found')}
                  className={cn(
                    'px-3 py-1 rounded text-xs font-medium transition-colors',
                    statusFilter === 'found' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Matches Only ({results.filter((r) => r.status === 'found').length})
                </button>
              </div>
            </div>

            <span className="text-xs text-muted-foreground">
              Discovered profiles are POSSIBLE MATCHES
            </span>
          </div>

          {/* Results Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredResults.map((result) => {
              const isFound = result.status === 'found';
              const key = `${result.platformId}-${result.username}`;
              const isSaved = savedIds.has(key);

              return (
                <div
                  key={result.platformId}
                  className={cn(
                    'rounded-xl border p-5 flex flex-col justify-between gap-4 transition-all',
                    isFound
                      ? 'bg-card border-border hover:border-primary/50 shadow-sm'
                      : 'bg-card/40 border-border/60 opacity-60'
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs font-bold uppercase font-mono">
                          {result.platformName.slice(0, 2)}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">{result.platformName}</h3>
                          {result.username && (
                            <p className="text-xs font-mono text-muted-foreground">@{result.username}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isFound && result.confidence && (
                          <span
                            className={cn(
                              'text-[10px] uppercase font-bold px-2 py-0.5 rounded border font-mono',
                              result.confidence === 'high' && 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
                              result.confidence === 'medium' && 'bg-blue-500/10 text-blue-400 border-blue-500/30',
                              result.confidence === 'low' && 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                            )}
                          >
                            {result.confidence} match
                          </span>
                        )}

                        <span
                          className={cn(
                            'text-[10px] font-mono px-2 py-0.5 rounded border',
                            isFound && 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
                            result.status === 'not_found' && 'bg-secondary text-gray-500 border-border',
                            result.status === 'rate_limited' && 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
                            result.status === 'error' && 'bg-red-500/10 text-red-400 border-red-500/30'
                          )}
                        >
                          {result.status}
                        </span>
                      </div>
                    </div>

                    {isFound && (
                      <div className="space-y-2 text-xs text-muted-foreground">
                        {result.displayName && (
                          <p className="font-medium text-white text-sm">{result.displayName}</p>
                        )}
                        {result.bio && (
                          <p className="line-clamp-2 leading-relaxed text-gray-300">{result.bio}</p>
                        )}
                        {result.location && (
                          <p className="text-[11px] text-gray-400">📍 {result.location}</p>
                        )}
                        {result.followers !== undefined && (
                          <p className="text-[11px] text-gray-400">👥 {result.followers.toLocaleString()} followers</p>
                        )}

                        {result.confidenceSignals && result.confidenceSignals.length > 0 && (
                          <div className="pt-2 border-t border-border/40 flex flex-wrap gap-1">
                            {result.confidenceSignals.map((signal, sIdx) => (
                              <span
                                key={sIdx}
                                className="text-[10px] bg-secondary/80 text-muted-foreground px-2 py-0.5 rounded font-mono"
                              >
                                ✓ {signal}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Source Provider Provenance Badge */}
                        {((result.metadata as any)?.sourceProvider || (result.metadata as any)?.providerAttribution?.validationProvider) && (
                          <div className="pt-1.5 flex items-center gap-1.5 text-[10px] font-mono text-primary/80">
                            <span className="px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20">
                              Source: {(result.metadata as any)?.sourceProvider || (result.metadata as any)?.providerAttribution?.validationProvider}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {!isFound && (
                      <div className="text-xs space-y-1.5">
                        <p className="text-muted-foreground leading-relaxed">
                          {result.status === 'not_found'
                            ? ((result.metadata as any)?.note || 'No public profile match found.')
                            : (result.status as any) === 'not_configured'
                            ? ((result.metadata as any)?.reason || 'API configuration required for this source. No unauthorized methods are used.')
                            : result.status === 'rate_limited'
                            ? 'Public query rate limited by platform.'
                            : 'Source unavailable at this moment.'}
                        </p>
                        {(result.status as any) === 'not_configured' && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <span className="inline-block text-[10px] text-amber-400 font-mono bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                              🛡️ Privacy Safeguard Active
                            </span>
                            {(result.metadata as any)?.metaApiLimitation && (
                              <span className="inline-block text-[10px] text-gray-400 font-mono bg-secondary px-2 py-0.5 rounded border border-border">
                                Platform Policy: Deprecated by Meta
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isFound && (
                    <div className="flex items-center justify-between pt-3 border-t border-border/40">
                      <button
                        onClick={() => handleSaveResult(result)}
                        className={cn(
                          'text-xs flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors',
                          isSaved
                            ? 'text-emerald-400 bg-emerald-500/10'
                            : 'text-muted-foreground hover:text-white hover:bg-secondary'
                        )}
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>Save Profile</span>
                          </>
                        )}
                      </button>

                      {result.profileUrl && (
                        <a
                          href={result.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover hover:underline"
                        >
                          <span>Open Public Profile</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
