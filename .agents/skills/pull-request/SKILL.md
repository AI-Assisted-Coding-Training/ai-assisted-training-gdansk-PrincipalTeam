---
name: pull-request
description: Create or update a GitHub pull request with a clear description of what changed. Use whenever the user wants to open, prepare, write or refresh a pull request, PR description or PR summary, or asks to describe the changes on the current branch.
---

Prepare a pull request for the current branch and write a description of what changed. Use the `gh` CLI for all GitHub operations.

## Workflow

1. **Inspect the branch**
   - `git status` — if there are uncommitted changes, ask the user whether to commit them first.
   - `git branch --show-current` and the default branch (`gh repo view --json defaultBranchRef -q .defaultBranchRef.name`).
   - Never open a PR from the default branch.
2. **Collect the changes**
   - `git --no-pager log <base>..HEAD --oneline` for commits.
   - `git --no-pager diff <base>...HEAD --stat`, then read the diff for the files that matter.
3. **Find related backlog items**
   - Look for issue numbers in branch name, commits, or the user's message.
   - If a story applies, read its acceptance criteria (`gh issue view <n>`) and check which are met.
4. **Write the description** using the template below. Describe the *what* and *why*, based on the real diff, not just commit messages.
5. **Confirm** the title and description with the user.
6. **Push and create/update**
   - `git push -u origin HEAD`
   - New: `gh pr create --base <base> --title "<title>" --body-file <file>`
   - Existing (`gh pr view` succeeds): `gh pr edit --body-file <file>`
   - Use a temp file for the body and delete it afterwards.
7. Return the PR URL.

## Title

Short, imperative, under 72 characters (e.g. `Add room join form with name validation`).

## Description template

```markdown
## Summary
One or two sentences: what this PR does and why.

## Changes
- <Change grouped by area/file, in plain language>
- <...>

## Related issues
Closes #<n>  <!-- omit if none -->

## Acceptance criteria
- [x] <criterion met>
- [ ] <criterion not covered, with reason>  <!-- omit if no story -->

## How to test
1. <Steps to verify, e.g. open index.html, join a room>

## Notes
Screenshots, risks, follow-ups, or known limitations. <!-- omit if none -->
```

## Rules

- Be accurate: only list changes present in the diff.
- Mention user-visible behaviour first, internal refactors after.
- Flag anything touching networking against `docs/api-contract.md`.
- This is a frontend-only repo; do not describe backend changes.
- Never include secrets or tokens.
