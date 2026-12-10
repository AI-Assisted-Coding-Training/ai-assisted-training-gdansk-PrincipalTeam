# Planning Poker — Agent Instructions

## Keeping this file up to date

- Update this file whenever an important addition is made to the project or its docs (new skill, new doc, new top-level folder, architecture or API contract change, new behaviour rule).
- Keep the **Repository layout** table, **Architecture**, and **Backend API summary** in sync with the actual repository and `docs/api-contract.md`.
- Make the update in the same change (or pull request) that introduces the addition.

## Project

Planning Poker is a web application for agile estimation. Team members join a shared room, vote privately on a work item, reveal the votes together and agree on an estimate.

- **Frontend** — this repository. A static web application deployed to GitHub Pages.
- **Backend** — an existing service maintained separately; do not implement or modify it. The frontend talks to it over WebSocket.
- **Scope** — features, UI and behaviour are defined in the project backlog (GitHub Project #15 in the `AI-Assisted-Coding-Training` organisation; see `.backlog/config.json`). Epics, stories and acceptance criteria are the source of truth for what the application does.

## Repository layout

| Path | Contents |
|---|---|
| `index.html` | The application: a single self-contained HTML file. Start screen (create room / join via `?room=` link), connecting/failed screens and the room screen with the live people list. Its `#7-core` script section is DOM-free so the tests can load it |
| `tests/` | Development-only tests, not deployed. `node --test tests/room.test.js` covers room ID/name validation, duplicate-name numbering and the connection/retry logic (fake timers and sockets) |
| `index.html` | The application: a single self-contained HTML file (create/join, live room, private voting, reveal, reset and playful team achievements) |
| `.github/workflows/deploy-pages.yml` | Deploys `index.html` to GitHub Pages on every push to `main` (Pages source must be set to "GitHub Actions") |
| `docs/api-contract.md` | Full backend API contract — read it before touching networking code |
| `.agents/skills/` | Agent skills: `backlog-assistant` (epics/stories, GitHub Issues/Projects via `gh`), `grilling` (stress-test plans), `implement-ticket` (ticket → branch → plan/grill/implement/test → PR, each task reviewed by a different-model-family subagent), `process-transcripts` (`transcripts/in/` → `transcripts/out/`, originals archived to `transcripts/archive/`), `pull-request` (create/update PRs with a description of what changed, via `gh`) |
| `.backlog/config.json` | Backlog config (project name, organisation, project number) |
| `transcripts/` | `in/`, `out/`, `archive/` folders used by the `process-transcripts` skill |
| `README.md` | Project overview and getting started |

## Architecture

- Deployed as a static site on GitHub Pages (no server-side rendering or rewrites; keep the room ID in a query param or hash fragment).
- The deploy workflow copies only `index.html` into the published artifact; if the app ever needs additional files, update the "Stage site" step in `.github/workflows/deploy-pages.yml`.
- Pages upload and deployment must use the same artifact name, unique to `github.run_id` and `github.run_attempt`, so reruns do not match artifacts from earlier attempts.
- Build the entire application as a single HTML file containing all HTML, CSS, and JavaScript.
- Do not use frameworks (such as React), build systems, bundlers, or preprocessors — use plain HTML, CSS, and vanilla JavaScript only.
- The start screen owns the shared `mode` state (`playful` or `professional`), reflected by `mode-playful` or `mode-professional` on the root element. Future animations, card effects, and gamification must use this shared state/class: professional mode excludes them, and playful effects must honour reduced motion. Do not define separate mode state for those features.
- Playful visuals use an original neon retro-arcade aesthetic with original mascot artwork. Keep animation styling scoped to playful mode and honor reduced-motion preferences.
- Team achievements are derived only from the latest revealed vote snapshot, shown and politely announced in playful mode, and kept in memory only. Do not rank or single out participants; clear achievements on reset, disconnect or leave.
- In playful mode, render each participant's revealed estimate as a named card in the galaxy field, derived from the latest snapshot. Animate cards only on a new reveal, skip motion for reduced-motion preferences, and clear the field on reset, disconnect or leave. Professional mode keeps the existing vote badges.
- Playful mode presents a poker table and card-shaped estimates. A local vote sends a decorative card to the table without exposing private votes; clear it on reveal, reset, errors, disconnect or leave and use static feedback for reduced motion. Keep professional mode unchanged.

## Backend API summary (details in `docs/api-contract.md`)

- **Endpoint:** `wss://planning-poker-backend-ymq7.onrender.com/ws?room=<roomId>&name=<displayName>[&deck=<deckName>]`. Health check: `GET /health` returns `ok` (useful for keep-warm pings; no CORS).
- **Room ID:** generated by the frontend; must match `^[a-z0-9]{4,32}(-[a-z0-9]{4,32})*$` (e.g. `xk29-4plm`), max 128 chars. The first connection to a room becomes host; rooms are created implicitly.
- **Name:** 1–32 chars after trim. **Deck:** optional, ≤32 chars (e.g. `fibonacci`); only the room-creating connection's value counts, and it is omitted from `state` when not given.
- **Rejected upgrades:** `400` for invalid `room`/`name`/`deck`, `403` when the room is full (50 users).
- **Server → client:**
  - `welcome` `{ userId }` — sent first; store it to identify "me".
  - `state` `{ hostId, revealed, deck?, users: [{ id, name, hasVoted }], votes }` — full snapshot broadcast on every change; replace, never merge. `votes` is `null` until revealed, then `{ userId: value }`.
  - `error` `{ message }` — sent only to the offending client; state is unchanged.
- **Client → server:** `{ type: "vote", value: "<string 1–64 chars>" }` (re-vote overwrites until reveal; value must be a string), `{ type: "reveal" }` (host only), `{ type: "reset" }` (host only). There is no `leave` message; closing the socket leaves the room.
- **Ordering:** every new connection receives `welcome` first, then `state`; reconnect logic is therefore identical to initial join.
- **Vote bounds:** 1–64 chars after trim; the server returns the value verbatim (untrimmed). `reveal` with zero votes is allowed (`votes` is `{}`). Re-vote is rejected after reveal until `reset`.
- **Room lifecycle:** a disconnecting user is removed from `users` and `votes` (no auto-reveal); if the host leaves, the user who joined earliest is promoted and `hostId` changes in the same `state`. An empty room is discarded immediately.
- **Close codes:** `1001 "server_shutdown"` (backend restarting) and `1011` (heartbeat pong timeout) are both server-initiated; reconnect in either case. Closing the socket is the only way to leave.
- **Error messages:** `Malformed message`, `Unknown message type`, `Invalid <type> message`, `Voting is locked until reset`, `Only the host can reveal votes`, `Only the host can reset votes`, `Votes are already revealed`, `Votes are already reset`, `Rate limit exceeded`, `Internal error`.

## Frontend behaviour rules

- Default to playful mode; remember a valid choice in local storage. If saving fails, use playful for the visit. The mode cannot change in a room; ignore changes from other tabs until reload.
- No reconnect/resume on the backend: every connection is a new user (new `id`, no vote, no host rights). Implement client-side reconnect that repeats the normal join flow; on close code `1001 "server_shutdown"` retry after a short delay (the host may be spinning up).
- The backend is hosted on Render and may be asleep (cold start): show a "connecting…" state, optionally wake it with `GET /health` (no-cors/opaque or image-less ping; the response isn't readable cross-origin) before opening the socket, and retry with backoff. Current implementation (story #7): each attempt times out after 10 s, with one immediate attempt then up to 5 retries 3 s apart, after which it shows "Invalid room or room is full" (never reached `welcome`) or "Service unavailable" (a working connection was lost) and stops retrying.
- Browsers do not expose the HTTP status of a rejected WebSocket upgrade. If the socket fails before `welcome`, validate `room`/`name`/`deck` client-side first, then show a generic "invalid room or room is full" message rather than assuming a network failure.
- Inbound messages are rate limited (`Rate limit exceeded`, threshold undocumented): never send votes in bursts; debounce/disable controls after clicking.
- Determine host from `state.hostId` (it can change at runtime) and "me" from `welcome.userId`.
- Hide/disable reveal and reset for non-hosts, but treat server `error` messages as the source of truth.
- Offer the Fibonacci values 0, 1, 2, 3, 5, 8, 13, 21 and unsure (`?`); show a participant's own choice locally and clear it on errors or disconnection. Reveal is enabled only when all current participants have voted; reset is offered after reveal.
- Display names are not unique; disambiguate by `id` if needed. Vote values are returned verbatim, so normalise in the UI if desired.
- No authentication: room IDs are shareable join codes, not secrets.
- Treat all user-supplied text (names, vote values) as untrusted — never inject it as HTML.

## Backlog workflow

- Use the `backlog-assistant` skill to create/refine epics and stories, break epics into INVEST stories, and sync with GitHub Issues/Projects (via the `gh` CLI).
- Check the backlog for acceptance criteria before implementing a feature.
