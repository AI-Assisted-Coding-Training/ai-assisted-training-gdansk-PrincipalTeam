---
name: implement
description: Implement a backlog ticket end to end - fetch the GitHub issue, create a dedicated branch, summarise the affected code, run a grilling session, draft and approve a plan, implement the changes, commit, and open a pull request. Use whenever the user runs /implement, or asks to implement, develop, build, or work on a ticket or issue (#N).
---

# Implement

Take one ticket from GitHub Issues to an open pull request, in a fixed sequence of steps. Each step gates the next one.

Use the `gh` CLI for all GitHub operations.

## Workflow

1. **Get the ticket into context**
   - The ticket number (`#N`) comes from the user's message. If it is missing, ask for it in chat.
   - Run `gh issue view <N> --json number,title,body,url,state`.
   - Stop if the issue is closed, or if it is an Epic. Epics are broken down with `backlog-assistant`, not implemented.
   - Read the acceptance criteria in the body. Read `docs/api-contract.md` too if the ticket touches networking.
   - Keep the ticket in context. Do not save it to a file.

2. **Create the branch**
   - `git status`. If there are uncommitted changes, stop and ask the user how to handle them.
   - Update the default branch: `git switch <default>` then `git pull --ff-only`. The default branch comes from `gh repo view --json defaultBranchRef -q .defaultBranchRef.name`.
   - Create the branch with `git switch -c ticket/<N>-<short-kebab-slug>`, for example `ticket/7-room-join-form`.
   - Never implement on the default branch.

3. **Summarise the affected code**
   - Search the repository for the code the ticket touches (`glob` and `grep`).
   - Report in chat: the files and functions involved, how they connect, and which acceptance criteria they relate to.
   - Note any gaps, such as behaviour that does not exist yet.

4. **Grilling session**
   - Load the `grilling` skill and run it on the ticket. Use the affected-code summary as the starting point for the design tree.
   - Stop after each round and wait for the user's answers.
   - Continue until the user confirms a shared understanding. Do not move on before that confirmation.

5. **Draft the plan**
   - Write the plan in chat, not in a file. Cover the approach, the files to change, the acceptance criteria each change covers, and how you will verify the result.
   - Ask the user to approve the plan. Wait for the approval. If the user asks for changes, revise the plan and ask again.

6. **Implement the changes**
   - Make only the changes in the approved plan. Do not fix unrelated issues.
   - Follow the project rules in the custom instructions: a single HTML file, plain HTML, CSS and vanilla JavaScript, no frameworks or build tools, and no comments except where clarification is needed.
   - Treat user-supplied text as untrusted and never inject it as HTML.
   - Verify the work. Run any checks the repository already has. Otherwise open the page in the browser and walk through each acceptance criterion.
   - Update documentation that the change directly affects.

7. **Commit**
   - Review the diff with `git --no-pager diff` and stage only the files for this ticket.
   - Never stage `.backlog/` ticket files, secrets, or unrelated changes.
   - Commit with a short imperative subject that mentions the issue, for example `Add room join form validation (#7)`. Add a body if the change needs explaining.
   - End the commit message with this trailer:
     `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`

8. **Create the pull request**
   - Load the `pull-request` skill and follow it for the current branch.
   - The description must include `Closes #<N>` so the issue closes on merge.
   - Return the PR URL.

## Rules

- Each step waits for the previous one. Do not skip the grilling session or the plan approval, even when the ticket looks simple.
- Ask questions in chat, in the grilling format. Do not use question tools.
- Only the approved plan is implemented. If the plan has to change during implementation, stop and get approval again.
- Never push to or commit on the default branch.
- Never commit secrets or tokens.
- Do not create extra markdown files for notes or plans.
