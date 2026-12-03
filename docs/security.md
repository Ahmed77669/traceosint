# Security & Abuse Prevention Model

## Security Safeguards

1. **SSRF Hardening**:
   - Outbound requests are validated through `validateExternalUrl()`.
   - Strictly blocks private CIDR blocks: `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, link-local `169.254.0.0/16`, and IPv6 equivalents.
   - Enforces HTTPS only.

2. **Rate Limiting**:
   - Anonymous searches: 5 searches / hour.
   - Authenticated searches: 50 searches / day.
   - Auth endpoints: 10 attempts / 15 minutes.

3. **Privacy by Design**:
   - Search inputs are hashed with SHA-256 for internal deduplication.
   - Public logs mask all queries (e.g. `j***_doe`).
   - No credential dumping or unauthorized scraping.
