# TraceOSINT — Public OSINT Identity Search Engine

TraceOSINT is a production-quality, privacy-respecting public OSINT identity search engine inspired by tools like Fingerprint.to.

It allows users to search public identifiers (**Username**, **Email**, **Phone number**) across supported public sources in real time using **Server-Sent Events (SSE)**.

---

## ⚡ Key Highlights

- **19 Public Platform Checkers**: GitHub, GitLab, Reddit, Dev.to, Medium, Stack Overflow, Twitch, Steam, YouTube, Pinterest, Facebook, Instagram, Gravatar, HaveIBeenPwned, GitHub Email, Telecom & Region Intelligence, Facebook Phone, WhatsApp Business, Telegram.
- **Dedicated 3-Pipeline Architecture**: Separate engines for Username, Email, and Phone number search.
- **Multi-Tier Phone OSINT Engine**: Clear architectural separation between Validation (Tier A), Carrier Intelligence (Tier B), Caller ID (Tier C), and Social Profile Association (Tier D).
- **Real-Time Streaming**: Discovered profile results appear live via Server-Sent Events as individual sources finish.
- **Confidence Rating System**: Matches are calculated based on verifiable corroborating public signals with explicit provider provenance.
- **Strict Privacy & Anti-Abuse**: SSRF protection with strict allowlist, rate limiting, and masked query logs.

---

## 📱 Phone Number Lookup Capability Matrix

TraceOSINT strictly differentiates between telecom metadata and personal social accounts. Carrier information is **never** presented as personal social identity.

| Platform | Phone Lookup | Method | Required Credential | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Facebook** | Third-Party OSINT Only | External Identity Intelligence Graph (FullContact / ReverseContact) | `FULLCONTACT_API_KEY` or `OSINT_PHONE_API_KEY` | Available with Provider; Unavailable via Meta Direct |
| **Telegram** | Direct / Address Book | Telegram MTProto Client Session Protocol | `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, `TELEGRAM_SESSION` | Available with Session; Unavailable via Public API |
| **Instagram** | Not Supported | Third-Party OSINT Only | External Identity Intelligence Graph | Available with Provider; Unavailable via Meta Direct |
| **WhatsApp** | Public Routing Check | Click-to-Chat (`wa.me`) & Business Catalog Protocol | None (Public Routing) / Optional Cloud API | Supported (Public Route) |

> **Note on Meta & Telegram APIs**: Meta completely deprecated and disabled reverse phone-number-to-profile lookups globally in April 2018. Telegram requires an authenticated MTProto client session. TraceOSINT clearly reports platforms as *Unavailable* with explicit technical reasons rather than fabricating matches or performing unauthorized scraping.

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, Lucide Icons, React.
- **Backend**: Node.js, Express, Server-Sent Events (SSE).
- **Database & Queue**: PostgreSQL, Prisma ORM, Redis / BullMQ.
- **Validation & Security**: Zod, libphonenumber-js, Helmet, Express Rate Limit.
- **Testing**: Vitest, Playwright.

---

## 🚀 Quick Start

### 1. Installation
```bash
npm install
```

### 2. Run in Development Mode
```bash
# Terminal 1: Start API Backend (Port 4000)
cd apps/api && npm run dev

# Terminal 2: Start Next.js Frontend (Port 3000)
cd apps/web && npm run dev
```

Visit **`http://localhost:3000`** in your browser.

---

## 🧪 Testing

```bash
# Run unit tests across validation, platforms, confidence & SSRF filters
npm run test
```

---

## ⚖️ Legal & Responsible Use Disclaimer

TraceOSINT only searches publicly accessible information and authorized APIs. Discovered profile indicators are designated as **POSSIBLE MATCHES** and do NOT confirm individual personal identity.
