import { platformRegistry } from './registry.js';
import { GitHubChecker } from './checkers/github.checker.js';
import { GitLabChecker } from './checkers/gitlab.checker.js';
import { RedditChecker } from './checkers/reddit.checker.js';
import { DevToChecker } from './checkers/devto.checker.js';
import { MediumChecker } from './checkers/medium.checker.js';
import { StackOverflowChecker } from './checkers/stackoverflow.checker.js';
import { TwitchChecker } from './checkers/twitch.checker.js';
import { SteamChecker } from './checkers/steam.checker.js';
import { YouTubeChecker } from './checkers/youtube.checker.js';
import { PinterestChecker } from './checkers/pinterest.checker.js';
import { FacebookChecker } from './checkers/facebook.checker.js';
import { InstagramChecker } from './checkers/instagram.checker.js';
// Email pipeline
import { EmailPublicChecker } from './checkers/email.checker.js';
import { HaveIBeenPwnedChecker } from './checkers/haveibeenpwned.checker.js';
import { GitHubEmailChecker } from './checkers/github_email.checker.js';
// Phone pipeline — dedicated phone-type checkers only
import { PhoneIntelligenceChecker } from './checkers/phone_intelligence.checker.js';
import { FacebookPhoneChecker } from './checkers/facebook_phone.checker.js';
import { WhatsAppPublicChecker } from './checkers/whatsapp_public.checker.js';
import { TelegramPhoneChecker } from './checkers/telegram_phone.checker.js';
import { logger } from '../utils/logger.js';

export function registerAllPlatforms(): void {
  const checkers = [
    // ── Username checkers ─────────────────────────────────────────────────────
    new GitHubChecker(),
    new GitLabChecker(),
    new RedditChecker(),
    new DevToChecker(),
    new MediumChecker(),
    new StackOverflowChecker(),
    new TwitchChecker(),
    new SteamChecker(),
    new YouTubeChecker(),
    new PinterestChecker(),
    new FacebookChecker(),
    new InstagramChecker(),
    // ── Email checkers ────────────────────────────────────────────────────────
    new EmailPublicChecker(),       // Gravatar public profile
    new HaveIBeenPwnedChecker(),    // HaveIBeenPwned public breach metadata
    new GitHubEmailChecker(),       // GitHub public users search by email
    // ── Phone checkers ───────────────────────────────────────────────────────
    new PhoneIntelligenceChecker(), // Tier A, B, C: Validation, Carrier & Region Intelligence
    new FacebookPhoneChecker(),     // Tier D: Facebook OSINT correlation / availability
    new WhatsAppPublicChecker(),    // Tier D: WhatsApp public routing check
    new TelegramPhoneChecker(),     // Tier D: Telegram MTProto contact lookup / availability
  ];

  for (const checker of checkers) {
    platformRegistry.register(checker);
  }

  const enabled = platformRegistry.getEnabled().length;
  const total = platformRegistry.getAll().length;
  logger.info(`Platform registry initialized: ${enabled}/${total} platforms registered`);
}

export { platformRegistry };
