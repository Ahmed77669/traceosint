# Platform Integration Reference

TraceOSINT provides 18 dedicated platform checkers categorized by query type (`username`, `email`, `phone`). Each input type routes exclusively to checkers designed for that data type.

## 1. Phone Number Pipeline (`phone`)
Normalized to standard E.164 format (e.g., `+201012345678`).

| Platform | ID | Category | Public Method | Key / Setup Requirement |
| :--- | :--- | :--- | :--- | :--- |
| **Facebook (Phone)** | `facebook_phone` | Social | Authorized Third-Party OSINT Enrichment Provider | `OSINT_PHONE_API_KEY`, `OSINT_PHONE_API_URL` (Meta Graph API does NOT support reverse phone lookup; requires authorized OSINT provider to correlate public records) |
| **WhatsApp Business** | `whatsapp` | Social | Public click-to-chat routing check (`wa.me`) | None |
| **Telegram** | `telegram` | Social | Public contact directory | MTProto/Bot authorization required |

### Meta Graph API Capabilities & Limitations
- **Official Policy & Deprecation**: In April 2018, Meta completely deprecated and disabled reverse phone-number-to-profile search across all Graph API endpoints and platform search bars.
- **Reverse Lookup Behavior**: Because Meta does NOT provide a direct API for phone-to-profile resolution, TraceOSINT integrates with pluggable, authorized third-party OSINT enrichment providers (`OSINT_PHONE_API_KEY`).
- **Absence of Provider**: When no external OSINT provider is configured or no association is returned, TraceOSINT explicitly reports `Facebook phone lookup unavailable` with documentation of the Meta platform restriction. It strictly never fabricates results or attempts password-reset enumeration.

## 2. Email Pipeline (`email`)
Normalized to lowercase trimmed format (e.g., `user@example.com`).

| Platform | ID | Category | Public Method | Key / Setup Requirement |
| :--- | :--- | :--- | :--- | :--- |
| **Gravatar** | `gravatar` | Social | Public SHA256 profile hash (`api.gravatar.com`) | None |
| **HaveIBeenPwned** | `haveibeenpwned` | Other | Public breach / paste index metadata | None (No passwords exposed) |
| **GitHub (Email)** | `github_email` | Developer | Public User Search API (`in:email`) | Optional (`GITHUB_TOKEN`) |

## 3. Username Pipeline (`username`)
Normalized identifier (e.g., `octocat`).

| Platform | ID | Category | Public Query Method | Key Requirement |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub** | `github` | Developer | Public REST API (`api.github.com/users/:id`) | Optional (`GITHUB_TOKEN`) |
| **GitLab** | `gitlab` | Developer | Public REST API (`gitlab.com/api/v4/users`) | None |
| **Reddit** | `reddit` | Social | Public JSON Endpoint (`reddit.com/user/:id/about.json`) | None |
| **Dev.to** | `devto` | Developer | Public User API (`dev.to/api/users/by_username`) | None |
| **Medium** | `medium` | Professional | Public Author RSS Feed (`medium.com/feed/@:id`) | None |
| **Stack Overflow** | `stackoverflow` | Developer | StackExchange Public API (`api.stackexchange.com`) | None |
| **Twitch** | `twitch` | Video | Twitch Helix API (`api.twitch.tv/helix/users`) | Optional (`TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`) |
| **Steam** | `steam` | Gaming | Public Steam Vanity XML (`steamcommunity.com/id/:id?xml=1`) | None |
| **YouTube** | `youtube` | Video | YouTube Data API v3 (`googleapis.com/youtube/v3/channels`) | Optional (`YOUTUBE_API_KEY`) |
| **Pinterest** | `pinterest` | Social | Public Profile OpenGraph | None |
| **Facebook** | `facebook` | Social | Public Profile & OpenGraph | Optional (`FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`) |
| **Instagram** | `instagram` | Social | Public Profile Header & OpenGraph | Optional (`INSTAGRAM_ACCESS_TOKEN`) |

## Adding a New Platform

1. Create a checker file `apps/api/src/platforms/checkers/<id>.checker.ts`.
2. Extend `BaseChecker` and implement `doCheck(input: string): Promise<PlatformResult>`.
3. Add the authorized external domain to `apps/api/src/middleware/ssrf.middleware.ts`.
4. Register the checker in `apps/api/src/platforms/index.ts`.
5. Add unit tests in `tests/platforms.test.ts`.
