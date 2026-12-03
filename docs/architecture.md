# TraceOSINT Architecture

## 1. System Architecture Diagram

```
                       ┌──────────────────────────────┐
                       │        Next.js Frontend      │
                       │ (React, Tailwind, SSE Client)│
                       └──────────────┬───────────────┘
                                      │
                         REST API / Server-Sent Events
                                      │
                       ┌──────────────▼───────────────┐
                       │      Node.js / Express API   │
                       │ (Auth, SSE Hub, SSRF Filter) │
                       └──────────────┬───────────────┘
                                      │
                          Asynchronous Dispatch
                                      │
                       ┌──────────────▼───────────────┐
                       │     Platform Worker Core     │
                       └──────────────┬───────────────┘
                                      │
        ┌─────────────┬──────────────┼──────────────┬─────────────┐
        │             │              │              │             │
   ┌────▼────┐   ┌────▼────┐   ┌─────▼────┐   ┌─────▼────┐   ┌────▼────┐
   │ GitHub  │   │ GitLab  │   │  Reddit  │   │ Facebook │   │Instagram│ ... (12 total)
   └─────────┘   └─────────┘   └──────────┘   └──────────┘   └─────────┘
```

## 2. Key Architectural Guarantees

1. **Non-Blocking Concurrent Streaming**: Every platform checker executes in an isolated asynchronous promise. As soon as any individual source finishes, it emits a `platform_result` event over SSE directly to the frontend.
2. **SSRF Hardening**: Outbound HTTP traffic from checkers is strictly constrained by an HTTPS domain allowlist and blocked against loopback/private CIDRs.
3. **Graceful Degradation**: Missing API credentials or transient platform outages will NEVER fail the search job. Checkers mark the platform as `not_configured` or `rate_limited`.
4. **Mock Simulation Mode**: Enabled via `MOCK_MODE=true` for 100% offline, local development without external network dependencies.
