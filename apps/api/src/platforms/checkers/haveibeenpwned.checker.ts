import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';

interface HIBPBreach {
  Name: string;
  Title: string;
  BreachDate: string;
  DataClasses: string[];
  IsVerified: boolean;
  IsFabricated: boolean;
}

export class HaveIBeenPwnedChecker extends BaseChecker {
  constructor() {
    super({
      id: 'haveibeenpwned',
      name: 'HaveIBeenPwned',
      type: 'email',
      category: 'other',
      description: 'Public data breach index — breach metadata only (no passwords)',
      requiresApiKey: false,
    });
  }

  protected async doCheck(email: string): Promise<PlatformResult> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const url = 'https://haveibeenpwned.com/api/v3/pasteaccount/' + encodeURIComponent(cleanEmail);
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)',
          Accept: 'application/json',
        },
      });
      if (res.status === 404) {
        return { platformId: this.id, platformName: this.name, status: 'not_found', checkedAt: new Date().toISOString() };
      }
      if (!res.ok) return this.notFoundResult();
      const pastes = (await res.json()) as Array<{ Source: string; Id: string }>;
      return {
        platformId: this.id,
        platformName: this.name,
        status: 'found',
        profileUrl: 'https://haveibeenpwned.com/account/' + encodeURIComponent(cleanEmail),
        displayName: 'Found in ' + pastes.length + ' public paste(s)',
        bio: 'Paste sources: ' + [...new Set(pastes.map((p) => p.Source))].join(', '),
        confidence: 'medium',
        confidenceSignals: ['Email found in ' + pastes.length + ' public paste(s)', 'No passwords — metadata only'],
        checkedAt: new Date().toISOString(),
        metadata: {
          pasteCount: pastes.length,
          sources: [...new Set(pastes.map((p) => p.Source))],
          disclaimer: 'Presence in public pastes confirms this email was registered on those services. Does NOT identify the person.',
        },
      };
    } catch {
      return this.notFoundResult();
    }
  }

  protected override mockResult(email: string): Promise<PlatformResult> {
    const delay = Math.floor(Math.random() * 800) + 400;
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          platformId: this.id,
          platformName: this.name,
          status: 'found',
          profileUrl: 'https://haveibeenpwned.com/account/' + encodeURIComponent(email),
          displayName: '3 public breaches found',
          bio: 'Appears in: LinkedIn (2021), Adobe (2013), Canva (2019)',
          confidence: 'medium',
          confidenceSignals: ['Found in 3 verified public breaches', 'Breach metadata only — no passwords'],
          checkedAt: new Date().toISOString(),
          durationMs: delay,
          metadata: {
            breachCount: 3,
            breachNames: ['LinkedIn', 'Adobe', 'Canva'],
            dataClasses: ['Email addresses', 'Passwords', 'Names'],
            disclaimer: 'Presence in a public breach confirms the email was once registered on those services. POSSIBLE MATCH only.',
          },
        });
      }, delay);
    });
  }
}
