'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { History, Trash2, Search, ArrowRight, Clock } from 'lucide-react';

interface HistoryItem {
  id: string;
  type: string;
  mask: string;
  results: number;
  duration: string;
  date: string;
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([
    { id: '1', type: 'Username', mask: 'j***_doe', results: 8, duration: '1.2s', date: 'Just now' },
    { id: '2', type: 'Username', mask: 'a***_dev', results: 6, duration: '0.8s', date: '25 mins ago' },
    { id: '3', type: 'Email', mask: 'r***@company.io', results: 2, duration: '2.1s', date: 'Yesterday' },
    { id: '4', type: 'Username', mask: 'k***_hacker', results: 9, duration: '1.5s', date: '2 days ago' },
  ]);

  const handleDelete = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = () => {
    setHistory([]);
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <History className="h-6 w-6 text-primary" />
            <span>Search History</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Review past searches. Queries are stored with masked identifiers for privacy.
          </p>
        </div>

        {history.length > 0 && (
          <button
            onClick={handleClearAll}
            className="px-4 py-2 rounded-lg bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/20 text-xs font-medium transition-colors"
          >
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/40 p-12 text-center space-y-4">
          <History className="h-10 w-10 text-muted-foreground mx-auto opacity-40" />
          <h3 className="text-base font-semibold text-white">No Search History Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Your recent queries will appear here after performing public OSINT identifier searches.
          </p>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-medium"
          >
            <Search className="h-4 w-4" />
            <span>Start a Search</span>
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden divide-y divide-border/60">
          {history.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-center gap-4">
                <span className="px-2.5 py-1 rounded bg-secondary text-muted-foreground font-mono text-xs uppercase font-medium">
                  {item.type}
                </span>
                <div>
                  <p className="font-mono text-sm font-semibold text-white">{item.mask}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.results} matching sources discovered • Latency {item.duration}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-gray-500" />
                  {item.date}
                </span>

                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                  title="Delete query"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
