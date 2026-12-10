# Planning Poker

A web application for agile estimation. Team members join a shared room, vote privately on a work item, reveal the votes together and agree on an estimate.

## Overview

- **Frontend** — this repository. A static web application, deployed to GitHub Pages.
- **Backend** — an existing service, maintained separately. The frontend talks to it over WebSocket as described in the [API contract](docs/api-contract.md).
- **Scope** — features, UI and behaviour are defined in the project backlog. Epics, stories and acceptance criteria are the source of truth for what the application does.

## Prerequisites

- Latest [VS Code](https://code.visualstudio.com/)
- GitHub Copilot licence and the GitHub Copilot Chat extension installed in VS Code
- Any modern web browser

Preflight check: Copilot Chat must reply to `Hello`.

## Experience modes

On the start screen, use the Professional mode switch to choose a playful or professional experience. The choice is saved on this device and stays fixed while you are in a room. If the browser cannot save it, playful mode is used for that visit. Playful mode has an original neon retro-arcade look with animated grid, glow, card effects, and three original mascots; professional mode keeps the interface restrained. Reduced-motion preferences disable animations in both modes.

After votes are revealed in playful mode, the room shows shared team achievements such as **Unanimous** or **Close call**. These are derived from the revealed votes and are not shown in professional mode.

Playful-mode reveals also arrange each participant's estimate as a named card in a neon galaxy. Cards arc into the constellation on reveal; the final layout appears immediately when reduced motion is enabled.

## Getting started

1. Clone the repository.
2. Open it in VS Code.
3. Open Copilot Chat and start working with the agent.

## Voting

Create a room or follow an invite link, then choose an estimate. Your selection
is private until the host reveals the votes, and you can change it beforehand.
The host can reveal when everyone currently in the room has voted, then reset
the revealed round to start again. If a voting action fails or you disconnect,
check your selection and vote again after reconnecting.

## Project structure

| Path | Contents |
|---|---|
| `docs/` | Project documentation, including the [API contract](docs/api-contract.md) |
| `tests/` | Development-only tests (not deployed); run with `node --test tests/room.test.js` |
| `.agents/skills/` | Agent skills |
| `AGENTS.md` | Instructions for AI agents working in this repository |

## Deployment

The application is built as a static site and deployed to GitHub Pages.

Live site: https://ai-assisted-coding-training.github.io/ai-assisted-training-gdansk-PrincipalTeam/

## How we work

- Build the entire application as a single HTML file containing all HTML, CSS, and JavaScript.
- Do not use frameworks (such as React), build systems, bundlers, or preprocessors — use plain HTML, CSS, and vanilla JavaScript only.
