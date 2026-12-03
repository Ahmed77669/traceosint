'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bookmark, ExternalLink, Trash2, Search, Calendar, UserCheck } from 'lucide-react';

interface SavedProfile {
  id: string;
  platform: string;
  username: string;
  displayName: string;
  profileUrl: string;
  confidence: string;
  notes: string;
  savedAt: string;
}

export default function SavedPage() {
  const [savedItems, setSavedItems] = useState<SavedProfile[]>([
    {
      id: '1',
      platform: 'GitHub',
      username: 'john_doe',
      displayName: 'John Doe',
      profileUrl: 'https://github.com/john_doe',
      confidence: 'medium',
      notes: 'Contains public repos and matching portfolio link.',
      savedAt: '2 hours ago',
    },
    {
      id: '2',
      platform: 'Dev.to',
      username: 'john_doe',
      displayName: 'John Doe',
      profileUrl: 'https://dev.to/john_doe',
      confidence: 'medium',
      notes: 'Active developer articles on TypeScript and Cloud.',
      savedAt: 'Yesterday',
    },
  ]);

  const handleDelete = (id: string) => {
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <Bookmark className="h-6 w-6 text-primary" />
            <span>Saved Public Profiles</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Corroborated public profiles you have bookmarked for reference.
          </p>
        </div>

        <Link
          href="/search"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-medium self-start sm:self-auto"
        >
          <Search className="h-4 w-4" />
          <span>New Lookup</span>
        </Link>
      </div>

      {savedItems.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/40 p-12 text-center space-y-4">
          <Bookmark className="h-10 w-10 text-muted-foreground mx-auto opacity-40" />
          <h3 className="text-base font-semibold text-white">No Saved Results Yet</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Click "Save Profile" on any verified result in the search interface to bookmark it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-border bg-card p-5 space-y-4 flex flex-col justify-between hover:border-primary/40 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{item.platform}</span>
                    <span className="text-xs font-mono text-muted-foreground">@{item.username}</span>
                  </div>

                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30 uppercase">
                    {item.confidence} match
                  </span>
                </div>

                <p className="text-xs font-medium text-gray-200">{item.displayName}</p>
                {item.notes && (
                  <p className="text-xs text-muted-foreground bg-background/50 p-2.5 rounded-lg border border-border/60 leading-relaxed">
                    💡 {item.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border/60 text-xs">
                <span className="text-gray-500 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {item.savedAt}
                </span>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-muted-foreground hover:text-destructive p-1 rounded"
                    title="Remove saved item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <a
                    href={item.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
