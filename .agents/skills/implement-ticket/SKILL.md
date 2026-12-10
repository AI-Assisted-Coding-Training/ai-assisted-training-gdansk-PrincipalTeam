---
name: implement-ticket
description: Implement a backlog ticket (GitHub issue) end to end - fetch the ticket and check out a branch named after it, plan, grill, implement and test the change, then create and publish a pull request. Use whenever the user wants to implement, build, pick up, start work on, or "do" a ticket, story or issue number.
---

Take one GitHub issue from the backlog to a published pull request. Use the `gh` and `git` CLIs for all GitHub and git operations. This is a frontend-only repo: never implement or modify the backend.

The work has three buckets, run in order. Do not skip ahead; each bucket ends with a gate.

1. [Fetch ticket](#1-fetch-ticket)
2. [Development workflow](#2-development-workflow)
3. [Create and publish PR](#3-create-and-publish-pr)

## 1. Fetch ticket

1. **Identify the ticket.** Use the issue number or URL from the user's message. If none was given, ask for it in chat. Resolve the repository with `gh repo view --json nameWithOwner -q .nameWithOwner`.
2. **Read the ticket** (read-only, no approval needed):
   ```bash
   gh issue view <n> --json number,title,body,labels,state,assignees,url
   ```
   Stop and tell the user if the issue is closed or is an Epic (Epics are broken into Stories first; use the `backlog-assistant` skill for that).
3. **Check the working tree.** Run `git status --short`. If there are uncommitted changes, ask the user whether to commit, stash or abort. Never discard changes.
4. **Name the branch** from the ticket: `<n>-<slug>`, where `<slug>` is the issue title lower-cased, non-alphanumerics replaced by single hyphens, trimmed, and cut to ~40 chars at a word boundary. Example: issue 12 "Join a room with a display name" -> `12-join-a-room-with-a-display-name`. Prefix with `feature/` only if the repo's existing branches already do (`git branch -a`).
5. **Create and check out the branch** from an up-to-date default branch:
   ```bash
   git fetch origin
   git switch -c <branch> origin/<default-branch>
   ```
   If the branch already exists locally, `git switch <branch>` instead and tell the user.
6. **Open it in VS Code.** The checked-out branch is what VS Code shows, since it is the same working folder. If the folder is not already open in VS Code, run `code .` (skip silently if the `code` command is not on PATH). Confirm with `git branch --show-current`.
7. Report the ticket title, branch name and a one-line summary of the ticket, then continue.

## 2. Development workflow

Work through these phases in order.

### 2.1 Read the ticket

- Re-read the issue body. Extract the **user story**, **acceptance criteria** (the source of truth for done), and any linked/parent issues (`gh issue view <parent>` for context).
- Read the repo guidance that applies: `AGENTS.md`, `docs/api-contract.md` if the ticket touches networking, and the current `index.html`.
- List anything ambiguous or missing from the ticket. Never invent requirements.

### 2.2 Plan the approach

Draft a short plan and show it in chat (do not create plan files in the repo):

- **Approach** - what changes in `index.html` (HTML structure, CSS, JS) and why.
- **Acceptance criteria mapping** - each criterion -> the change that satisfies it.
- **Constraints check** - single self-contained `index.html`; plain HTML/CSS/vanilla JS only (no frameworks, bundlers or build steps); room ID in query param or hash; user-supplied text never injected as HTML; networking follows `docs/api-contract.md`.
- **Test approach** - how each criterion will be verified (see 2.5).
- **Risks and open questions.**

### 2.3 Grilling phase

Invoke the `grilling` skill on the plan. Follow its format and rules exactly: ask rounds of numbered questions with recommended answers, resolve facts yourself by reading the repo, and put only genuine decisions to the user.

- Seed it with the open questions from 2.1 and the risks from 2.2.
- Continue until the frontier is empty **and the user confirms a shared understanding**. Do not start implementing before that confirmation.
- Fold the settled decisions back into the plan and restate the final plan briefly.

### 2.4 Implement

- Make precise, surgical changes that satisfy the acceptance criteria and nothing more. Don't fix unrelated issues.
- Edit `index.html` in place. If a new file is truly unavoidable, update the "Stage site" step in `.github/workflows/deploy-pages.yml` so it is published.
- Follow existing code style in `index.html`. Comment only code that needs clarification.
- Commit in small logical steps with messages that reference the issue (e.g. `Add join form with name validation (#12)`), ending with the trailer:
  ```
  Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>
  ```

### 2.5 Create tests

The project has no build system or test framework and must stay dependency-free in the shipped file, so tests must not add bundlers or frameworks to the app.

- First check whether the repo already has a test setup (`ls`, `.github/workflows/`, `README.md`) and use it if so.
- Otherwise cover each acceptance criterion with the lightest option that fits:
  - **Pure logic** (validation, room ID generation, state/vote formatting): expose the functions so they can be exercised, and add a small dependency-free test script or test page (e.g. `tests/`) using plain JS and Node's built-in `node:test`/`assert` where possible. Only add files the ticket genuinely needs, and keep them out of the deployed artifact.
  - **UI and flows**: verify in a real browser (browser tools or Playwright) against `index.html`, including the failure paths (invalid input, disconnect, non-host).
  - **Networking**: test against a mock WebSocket that replays the messages in `docs/api-contract.md` (`welcome`, `state`, `error`, close codes); do not hit the real backend in automated tests.
- Run the tests and the app. Fix failures caused by your change. Report what was run and the result; if something could not be verified, say so plainly.
- Finish with a manual check of every acceptance criterion and list which are met.

## 3. Create and publish PR

Use the `pull-request` skill for this bucket and follow it exactly. Specifics for tickets:

1. Ensure everything is committed (`git status`) and you are on the ticket branch, never the default branch.
2. Build the description from the real diff against the base branch and the ticket's acceptance criteria, ticking only criteria that are actually met and verified. Include `Closes #<n>` under **Related issues**.
3. Add a **How to test** section with concrete steps (e.g. open `index.html`, join a room) and note the tests that were added/run.
4. **Show the title and description to the user and wait for their approval** before pushing or creating anything.
5. After approval: `git push -u origin HEAD`, then `gh pr create --base <default-branch> --title "<title>" --body-file <tmpfile>`, deleting the temp file afterwards.
6. Return the PR URL.

## Rules

- One ticket per run. Never start a second ticket on the same branch.
- Never push to or commit on the default branch.
- Hard gates: user confirmation at the end of grilling (2.3) and user approval before publishing the PR (3.4). All GitHub write operations (push, PR creation) happen only after approval.
- Ask questions directly in chat; keep them concise.
- Never include secrets or tokens in commits, PR text or logs.
