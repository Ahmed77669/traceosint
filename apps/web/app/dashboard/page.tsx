'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Search,
  History,
  Bookmark,
  Activity,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Clock,
  Layers,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalSearches: 18,
    activePlatforms: 12,
    avgDuration: '420ms',
    savedMatches: 4,
  });

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">OSINT Operations Dashboard</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Real-time public source metrics, quick queries, and recent search activity.
          </p>
        </div>

        <Link
          href="/search"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium text-sm shadow-md transition-all self-start sm:self-auto"
        >
          <Search className="h-4 w-4" />
          <span>Launch Search</span>
        </Link>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Total Queries</span>
            <Search className="h-4 w-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-white font-mono">{stats.totalSearches}</p>
          <p className="text-[11px] text-muted-foreground">Session query volume</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Active Sources</span>
            <Layers className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 font-mono">{stats.activePlatforms} / 12</p>
          <p className="text-[11px] text-muted-foreground">All public checkers healthy</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Avg Response</span>
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-white font-mono">{stats.avgDuration}</p>
          <p className="text-[11px] text-muted-foreground">First match SSE latency</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase">Saved Bookmarks</span>
            <Bookmark className="h-4 w-4 text-yellow-400" />
          </div>
          <p className="text-2xl font-bold text-white font-mono">{stats.savedMatches}</p>
          <p className="text-[11px] text-muted-foreground">Corroborated public profiles</p>
        </div>
      </div>

      {/* Quick Launch & Recent Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 rounded-xl border border-border bg-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <History className="h-4 w-4 text-primary" />
              <span>Recent Search Queries</span>
            </h2>
            <Link href="/history" className="text-xs text-primary hover:underline font-medium">
              View all history
            </Link>
          </div>

          <div className="space-y-3 text-xs">
            {[
              { type: 'Username', mask: 'j***_doe', results: 8, time: '2 mins ago', status: 'Completed' },
              { type: 'Username', mask: 'a***_sec', results: 5, time: '14 mins ago', status: 'Completed' },
              { type: 'Email', mask: 'd***@gmail.com', results: 3, time: '1 hour ago', status: 'Completed' },
              { type: 'Phone', mask: '+201***78', results: 0, time: '3 hours ago', status: 'Completed' },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-lg bg-background/60 border border-border/60 hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground font-mono text-[10px] uppercase">
                    {item.type}
                  </span>
                  <span className="font-mono text-white font-medium">{item.mask}</span>
                </div>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span>{item.results} matches</span>
                  <span className="hidden sm:inline text-gray-500">{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Tools */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-5">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Search Toolkit</span>
          </h2>

          <div className="space-y-2.5">
            <Link
              href="/search"
              className="flex items-center justify-between p-3 rounded-lg bg-secondary/60 hover:bg-secondary border border-border text-xs text-foreground font-medium transition-colors"
            >
              <span>Username Enumeration</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <Link
              href="/saved"
              className="flex items-center justify-between p-3 rounded-lg bg-secondary/60 hover:bg-secondary border border-border text-xs text-foreground font-medium transition-colors"
            >
              <span>Saved Profile Records</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <Link
              href="/admin"
              className="flex items-center justify-between p-3 rounded-lg bg-secondary/60 hover:bg-secondary border border-border text-xs text-foreground font-medium transition-colors"
            >
              <span>Platform Health Monitor</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
