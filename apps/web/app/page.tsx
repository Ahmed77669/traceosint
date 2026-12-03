import Link from 'next/link';
import { Search, Shield, Zap, Lock, RefreshCw, CheckCircle2, ArrowRight, ExternalLink, Globe, Database, Terminal, UserCheck } from 'lucide-react';

export default function LandingPage() {
  const platforms = [
    { name: 'GitHub', category: 'Developer', desc: 'Repositories, public gists, bios' },
    { name: 'GitLab', category: 'Developer', desc: 'Code commits, public profiles' },
    { name: 'Reddit', category: 'Social', desc: 'Public karma, verified state, descriptions' },
    { name: 'Dev.to', category: 'Developer', desc: 'Published articles, social links' },
    { name: 'Medium', category: 'Professional', desc: 'Public RSS feed & author profiles' },
    { name: 'Stack Overflow', category: 'Developer', desc: 'Public reputation, developer badges' },
    { name: 'Twitch', category: 'Video', desc: 'Streamer accounts & broadcast status' },
    { name: 'Steam', category: 'Gaming', desc: 'Vanity community IDs & summaries' },
    { name: 'YouTube', category: 'Video', desc: 'Channel handles, subscribers & stats' },
    { name: 'Pinterest', category: 'Social', desc: 'Public board creators & bio snippets' },
    { name: 'Facebook', category: 'Social', desc: 'Public page & profile headers' },
    { name: 'Instagram', category: 'Social', desc: 'Public profile metadata & headers' },
  ];

  const steps = [
    {
      num: '01',
      title: 'Query Input',
      desc: 'Enter a username, email, or international phone number in canonical format.',
      icon: Terminal,
    },
    {
      num: '02',
      title: 'Concurrent Verification',
      desc: 'Asynchronous workers query public endpoints simultaneously with zero blocking.',
      icon: Zap,
    },
    {
      num: '03',
      title: 'Real-Time SSE Stream',
      desc: 'Live matching profiles appear on your dashboard the moment individual sources resolve.',
      icon: RefreshCw,
    },
    {
      num: '04',
      title: 'Corroboration Signals',
      desc: 'Confidence ratings computed strictly based on verifiable public metadata overlap.',
      icon: UserCheck,
    },
  ];

  const faqs = [
    {
      q: 'Does TraceOSINT access private or password-protected accounts?',
      a: 'Strictly no. TraceOSINT only queries publicly accessible profile pages and official, documented APIs without bypassing authentication, paywalls, CAPTCHAs, or access controls.',
    },
    {
      q: 'Does a matching handle confirm identical personal identity?',
      a: 'No. Username or identifier matching only indicates possible profile correlation. Different individuals frequently register identical handles on disparate platforms. Independent verification is required.',
    },
    {
      q: 'How does the live search work without delay?',
      a: 'We leverage Server-Sent Events (SSE) alongside a decoupled worker architecture. As soon as a fast source responds (e.g. within 200ms), it streams directly to your browser without waiting for slower sources.',
    },
    {
      q: 'Can I request removal of cached search results?',
      a: 'Yes. Visit our Opt-Out / Remove Cache page to invalidate cached records immediately.',
    },
  ];

  return (
    <div className="flex flex-col gap-20 pb-20">
      {/* Hero Section */}
      <section className="relative pt-20 pb-12 overflow-hidden border-b border-border/50">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-background to-background" />
        <div className="container mx-auto max-w-5xl px-4 sm:px-6 text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-medium text-primary">
            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
            Live Public Intelligence Engine • 12 Supported Platforms
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
            Search Public Profiles <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-400">
              Across the Web in Real Time.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Investigate public usernames, emails, and phone numbers across supported sources with instant SSE streaming, confidence scoring, and strict privacy safeguards.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/search"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold shadow-lg shadow-blue-500/20 transition-all text-base"
            >
              <Search className="h-5 w-5" />
              <span>Start Searching</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-medium border border-border transition-all text-base"
            >
              <span>Explore Dashboard</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>100% Authorized Public Sources</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Zero Account Enumeration Exploits</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Sub-Second First Results</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center space-y-3 mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">How TraceOSINT Operates</h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            Engineered for high throughput, safe execution, and deterministic signal corroboration.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="relative rounded-xl border border-border bg-card/60 p-6 flex flex-col gap-4 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-2xl font-bold text-gray-700">{step.num}</span>
                </div>
                <h3 className="font-semibold text-base text-white">{step.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Sources Grid */}
      <section className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-2xl border border-border bg-card/40 p-8 sm:p-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">Coverage</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Supported Public Platforms</h2>
              <p className="text-sm text-muted-foreground">
                All integrations operate in isolated checkers and gracefully fallback if rate-limited.
              </p>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-medium"
            >
              Test all platforms in Search <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {platforms.map((p) => (
              <div
                key={p.name}
                className="rounded-lg border border-border/80 bg-background/50 p-4 space-y-1.5 hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-white">{p.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
                    {p.category}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ethics & Responsible Use */}
      <section className="container mx-auto max-w-5xl px-4 sm:px-6">
        <div className="rounded-2xl border border-blue-900/30 bg-blue-950/20 p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Responsible Use Commitment</h3>
              <p className="text-xs text-blue-300/80">Ethical intelligence standards and non-invasive search</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-muted-foreground">
            <div className="space-y-2 border-l-2 border-primary/40 pl-4">
              <h4 className="font-semibold text-white">Public Index Boundaries</h4>
              <p>We do not store passwords, leaked dumps, credential dumps, or bypass access controls.</p>
            </div>
            <div className="space-y-2 border-l-2 border-primary/40 pl-4">
              <h4 className="font-semibold text-white">No Identity Guarantee</h4>
              <p>Results reflect matching public usernames only and must never be treated as legal identification.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container mx-auto max-w-4xl px-4 sm:px-6">
        <div className="text-center space-y-2 mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">Frequently Asked Questions</h2>
          <p className="text-sm text-muted-foreground">Everything you need to know about TraceOSINT search mechanics.</p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={i} className="rounded-xl border border-border bg-card/50 p-6 space-y-2">
              <h3 className="font-semibold text-base text-white">{faq.q}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
