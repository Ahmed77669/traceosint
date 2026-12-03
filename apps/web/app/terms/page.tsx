import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div className="border-b border-border pb-6 space-y-2">
        <h1 className="text-3xl font-bold text-white flex items-center gap-2.5">
          <AlertTriangle className="h-7 w-7 text-yellow-400" />
          <span>Terms of Service & Responsible Use</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last Updated: September 2026 • Acceptable Usage Terms
        </p>
      </div>

      <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">1. Acceptable Use Agreement</h2>
          <p>
            TraceOSINT is intended strictly for authorized security research, fraud investigation, and legitimate open-source intelligence verification. You agree NOT to use TraceOSINT for harassment, stalking, unauthorized profiling, or unlawful surveillance.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">2. No Confirmation of Legal Identity</h2>
          <p>
            A matching username, email domain, or phone prefix does NOT prove that profiles on different services belong to the same natural individual. All discovered indicators are designated as <strong>POSSIBLE MATCHES</strong> and require manual, independent corroboration.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">3. Rate Limits & Fair Usage</h2>
          <p>
            Automated scraping, denial-of-service attempts, or bypassing of rate limits is strictly prohibited and subject to IP restrictions and access revocation.
          </p>
        </section>
      </div>
    </div>
  );
}
