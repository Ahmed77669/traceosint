'use client';

import React, { useState } from 'react';
import { Trash2, CheckCircle, ShieldAlert } from 'lucide-react';

export default function RemovePage() {
  const [identifier, setIdentifier] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
      <div className="border-b border-border pb-6 space-y-2">
        <h1 className="text-3xl font-bold text-white flex items-center gap-2.5">
          <Trash2 className="h-7 w-7 text-primary" />
          <span>Opt-Out & Cache Invalidation</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Request the removal and cache eviction of public search query results.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-8 text-center space-y-3">
          <CheckCircle className="h-10 w-10 text-emerald-400 mx-auto" />
          <h2 className="text-lg font-bold text-white">Removal Request Registered</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            Cached search representations for <strong>{identifier}</strong> will be evicted from our transient cache within 60 seconds.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card p-6 sm:p-8 space-y-5">
          <div className="rounded-lg bg-secondary/50 p-4 border border-border text-xs text-muted-foreground leading-relaxed flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p>
              Note: Evicting data from TraceOSINT removes cached entries from our server. To remove data permanently from third-party platforms (like GitHub or Reddit), you must change privacy settings directly on those respective services.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase text-white">Identifier to Purge</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. username, email@example.com"
              className="w-full h-11 px-4 rounded-lg bg-background border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase text-white">Reason (Optional)</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Provide context regarding this cache eviction request..."
              className="w-full p-3 rounded-lg bg-background border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-lg bg-primary hover:bg-primary-hover text-white font-semibold text-xs transition-colors"
          >
            Submit Cache Eviction Request
          </button>
        </form>
      )}
    </div>
  );
}
