import Link from 'next/link';
import { Shield, AlertTriangle } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/40 mt-auto text-sm text-muted-foreground">
      <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* Prominent Legal & Ethics Disclaimer */}
        <div className="mb-8 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4 text-xs text-yellow-200/80 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Public Information Disclaimer:</strong> TraceOSINT only queries publicly accessible endpoints and authorized APIs. Discovered profile indicators represent <em>possible matches</em> based on identifier overlap and do NOT prove individual identity. Results must be independently verified. We strictly prohibit unauthorized surveillance, harassment, and abuse.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-base">
              <Shield className="h-5 w-5 text-primary" />
              TraceOSINT Engine
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-md">
              A high-precision, privacy-respecting public OSINT identity search engine. Designed for security researchers, authorized analysts, and open-source intelligence practitioners.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Product</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/search" className="hover:text-primary transition-colors">Identifier Search</Link></li>
              <li><Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link></li>
              <li><Link href="/admin" className="hover:text-primary transition-colors">Platform Monitor</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Privacy & Trust</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
              <li><Link href="/remove" className="hover:text-primary transition-colors">Opt-Out / Remove Cache</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/60 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} TraceOSINT. Open Source Intelligence Search Platform.</p>
          <p className="mt-2 sm:mt-0 text-gray-500">Only authorized public data sources queried.</p>
        </div>
      </div>
    </footer>
  );
}
