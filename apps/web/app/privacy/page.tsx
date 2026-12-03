import React from 'react';
import { Shield } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div className="border-b border-border pb-6 space-y-2">
        <h1 className="text-3xl font-bold text-white flex items-center gap-2.5">
          <Shield className="h-7 w-7 text-primary" />
          <span>Privacy Policy</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last Updated: September 2026 • Scope: Public OSINT Discovery Engine
        </p>
      </div>

      <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">1. Scope and Public Source Boundaries</h2>
          <p>
            TraceOSINT is an open-source intelligence verification search tool. We exclusively interface with publicly accessible endpoints, open APIs, and published metadata. We do not inspect private accounts, decrypt protected records, or process stolen data.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">2. Search Query Masking and Retention</h2>
          <p>
            Queries executed through our search interface are transformed into cryptographic hashes for short-term caching and performance optimization. User search history is stored with masked identifiers (e.g. <code>j***_doe</code>) to mitigate accidental exposure.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">3. Third-Party Profile Links</h2>
          <p>
            When a user clicks on an external profile link (e.g., to GitHub, Reddit, or Steam), the user navigates directly to that third-party platform under their respective privacy policies.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">4. Data Deletion and Cache Invalidation</h2>
          <p>
            Users and individuals may request immediate purge of cached search records via our Opt-Out / Remove Cache page. Cached query metadata is naturally expired after 1 hour.
          </p>
        </section>
      </div>
    </div>
  );
}
