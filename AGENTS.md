<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## LastBite project notes

- Read `PRODUCT.md`, then the relevant canonical file in `docs/` before changing product behavior.
- The only approved demo data is synthetic; never use real beneficiary or health data.
- Do not present AI triage or route estimates as sanitary authorization or operational guarantees.
- Keep persistence in `src/db`; validate environment, request and provider data at boundaries.
- Use UTC `timestamptz` for persisted instants. Validate each donation's remaining window through its own dropoff.
- Donation delivery mode is `municipal_pickup | self_delivery`; route-stop action is `pickup | dropoff`.
- OSRM is optional at runtime: every routing response must have a valid GeoJSON fallback when the service fails or exceeds 4 seconds.
- Triage must remain usable without an AI key or quota; use deterministic demo behavior and bound requests by client IP or cache fixed examples.
- Run `pnpm check` for a full local validation; it requires no database or AI credentials.
- Follow the current Next.js agent rules above and consult version-matched docs before framework API changes.
