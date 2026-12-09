---
name: commit-push-pr
description: 'Commit the current changes, push the branch and open a GitHub pull request to main with a meaningful description explaining what changed and why, using git and the gh CLI. Use whenever the user asks to commit, push, raise, open or create a PR or pull request, or ship/submit their changes, even if they only mention one of those steps.'
---

# Commit, Push and Open a Pull Request

Automates: commit local changes, push the branch, open a PR against `main`.
The skill takes no arguments. Invoking it is the user's approval to commit,
push and open a PR; do not ask again unless a step below says to stop.

**Core principle: the PR description explains why, not just what.** The diff
already shows what changed. Record the reasoning behind decisions, and
only state reasons that are evident from the conversation or the diff. Never
invent motivation; put open points under "Notes".

## Steps

1. **Check preconditions** (run in one command):
   - `gh auth status`. If not logged in, stop and tell the user to run
     `gh auth login` themselves. Never handle credentials.
   - `git status --short`, `git branch --show-current`, `git remote -v`.
   - If there are no changes and no unpushed commits, stop and say so.
2. **Pick the branch.**
   - If on `main`, create and switch to a short kebab-case branch named after
     the change (`git switch -c <name>`). Never commit directly to `main`.
   - Otherwise stay on the current branch.
3. **Review what will be committed.** Run `git diff` (and `git diff --stat`)
   to understand the change. Stage tracked changes and relevant new files by
   name. Do not stage secrets (`.env`, keys, tokens), build output or
   unrelated files; if any are present, leave them out and mention it.
4. **Commit.** Use a concise Conventional Commits subject (`docs:`, `feat:`,
   `fix:`, `chore:`, ...) of at most about 72 characters. Add a body only when
   the why is not obvious from the subject.
5. **Push.** `git push -u origin <branch>`. Never force push. If the push is
   rejected, stop and report; do not rebase or force without asking.
6. **Create the PR to `main`.**
   - First check for an existing PR: `gh pr view --json url 2>/dev/null`.
     If one exists, the push has already updated it; report its URL and stop.
   - Write the body to a temporary file and pass it with `--body-file` (avoids
     shell-quoting problems), then delete the file:
     `gh pr create --base main --head <branch> --title "<title>" --body-file <file>`
   - Use the commit subject (or a clearer summary for multi-commit branches)
     as the title. Base the description on all commits in
     `git log main..HEAD` and the full diff against `main`, not just the
     latest commit.
7. **Report** the commit hash, branch and PR URL in one or two lines.

## PR description template

```markdown
## What
- Bullet list of the changes, grouped by area. Describe outcomes, not a
  file-by-file diff.

## Why
- The reason for each significant decision and the problem it solves.
- Rejected alternatives, briefly, if they are known and relevant.

## Notes
- Anything reviewers should check, assumptions, follow-ups, or whether the
  change is docs-only / has no runtime impact.
```

Omit `Notes` if there is nothing to say. Link related issues with
`Closes #<n>` only when the number is known from the conversation or branch
name.

## Project rules to honour

- If the change is significant, confirm [AGENTS.md](../../../AGENTS.md) was
  updated in the same change before committing (see "Keeping this file
  current"). If it was not, update it first.
- Never modify or build the backend; this repository is the frontend only.
