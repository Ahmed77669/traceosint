'use client';

import React, { useState } from 'react';
import { Settings, Shield, Activity, Power, CheckCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PlatformControl {
  id: string;
  name: string;
  category: string;
  enabled: boolean;
  successRate: number;
  avgLatency: string;
  requiresKey: boolean;
}

export default function AdminPage() {
  const [platforms, setPlatforms] = useState<PlatformControl[]>([
    { id: 'github', name: 'GitHub', category: 'Developer', enabled: true, successRate: 99.2, avgLatency: '320ms', requiresKey: false },
    { id: 'gitlab', name: 'GitLab', category: 'Developer', enabled: true, successRate: 98.5, avgLatency: '410ms', requiresKey: false },
    { id: 'reddit', name: 'Reddit', category: 'Social', enabled: true, successRate: 97.8, avgLatency: '290ms', requiresKey: false },
    { id: 'devto', name: 'Dev.to', category: 'Developer', enabled: true, successRate: 99.4, avgLatency: '210ms', requiresKey: false },
    { id: 'medium', name: 'Medium', category: 'Professional', enabled: true, successRate: 95.1, avgLatency: '480ms', requiresKey: false },
    { id: 'stackoverflow', name: 'Stack Overflow', category: 'Developer', enabled: true, successRate: 98.9, avgLatency: '340ms', requiresKey: false },
    { id: 'twitch', name: 'Twitch', category: 'Video', enabled: true, successRate: 99.0, avgLatency: '260ms', requiresKey: true },
    { id: 'steam', name: 'Steam', category: 'Gaming', enabled: true, successRate: 96.4, avgLatency: '390ms', requiresKey: false },
    { id: 'youtube', name: 'YouTube', category: 'Video', enabled: true, successRate: 99.1, avgLatency: '280ms', requiresKey: true },
    { id: 'pinterest', name: 'Pinterest', category: 'Social', enabled: true, successRate: 94.2, avgLatency: '510ms', requiresKey: false },
    { id: 'facebook', name: 'Facebook', category: 'Social', enabled: true, successRate: 93.0, avgLatency: '550ms', requiresKey: false },
    { id: 'instagram', name: 'Instagram', category: 'Social', enabled: true, successRate: 92.5, avgLatency: '530ms', requiresKey: false },
  ]);

  const togglePlatform = (id: string) => {
    setPlatforms((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="border-b border-border pb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
          <Settings className="h-6 w-6 text-primary" />
          <span>Platform Health & Admin Control</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Monitor response latency, query success metrics, and toggle individual platform checkers in real time.
        </p>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs text-muted-foreground uppercase font-semibold">Active Integrations</span>
          <p className="text-2xl font-bold text-white font-mono">
            {platforms.filter((p) => p.enabled).length} / {platforms.length}
          </p>
          <p className="text-[11px] text-emerald-400">All registered checkers responding</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs text-muted-foreground uppercase font-semibold">Overall Success Rate</span>
          <p className="text-2xl font-bold text-emerald-400 font-mono">97.8%</p>
          <p className="text-[11px] text-muted-foreground">Rolling 24-hour average</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs text-muted-foreground uppercase font-semibold">Mean Query Latency</span>
          <p className="text-2xl font-bold text-primary font-mono">382ms</p>
          <p className="text-[11px] text-muted-foreground">Concurrent worker dispatch</p>
        </div>
      </div>

      {/* Platform Toggle Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Configured Checkers ({platforms.length})</h2>
          <span className="text-xs text-muted-foreground">Click toggle to enable/disable</span>
        </div>

        <div className="divide-y divide-border/60">
          {platforms.map((p) => (
            <div
              key={p.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={cn(
                    'h-3 w-3 rounded-full',
                    p.enabled ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-gray-600'
                  )}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{p.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
                      {p.category}
                    </span>
                    {p.requiresKey && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        API Key
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    Success rate: {p.successRate}% • Latency: {p.avgLatency}
                  </p>
                </div>
              </div>

              <button
                onClick={() => togglePlatform(p.id)}
                className={cn(
                  'px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all self-start sm:self-auto border',
                  p.enabled
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                    : 'bg-secondary text-gray-500 border-border hover:bg-secondary/80'
                )}
              >
                <Power className="h-3.5 w-3.5" />
                <span>{p.enabled ? 'Enabled' : 'Disabled'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
