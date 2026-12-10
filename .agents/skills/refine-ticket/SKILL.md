---
name: refine-ticket
description: Refine an existing GitHub issue or local backlog ticket with a technical approach, acceptance criteria, a test approach, and testing sub-issues. Use when asked to refine a ticket or prepare its implementation and testing work.
---

# Refine a ticket

Refine the requested ticket and its testing work; do not implement the feature or execute the tests. Use the `backlog-assistant` skill for ticket formats, local storage, GitHub Project conventions, and GitHub operations. Use the `grilling` skill throughout refinement to resolve decisions in rounds. Follow both skills' approval and safety requirements.

## Gather context

1. Identify the existing ticket. If it is not specified and cannot be identified unambiguously, ask the user.
2. Read the ticket, its parent and related context when available, and existing child issues or local child tickets. Inspect relevant repository code, documentation and constraints before suggesting a technical approach. Do not invent facts; identify unknowns and evidence that could not be verified.
3. Check all existing child issues for relevant testing work, including additional pages where necessary. Reuse relevant work or propose updates rather than creating duplicates. Do not assume a display name or title alone establishes equivalence.

## Grill and refine

Interview the user using `grilling`: ask each currently answerable set of material design questions with recommendations, wait for answers, and work through newly unblocked decisions. Cover the technical approach, observable acceptance criteria, risks, test coverage and the scope and split of testing work. Research facts instead of asking the user to supply facts available in the repository or ticket.

Propose:

- A technical approach grounded in the ticket and repository, including dependencies, constraints and unresolved risks.
- Specific, verifiable acceptance criteria describing the desired behavior and relevant edge cases.
- A concise bullet-point test approach covering the appropriate levels, scenarios and risks.
- At least one independently actionable testing child ticket, unless suitable existing testing work already covers the need. Choose the number and boundaries based on the work, not one issue per test case. Each proposed child should identify its parent, scope, expected checks and completion criteria.

Review the proposed testing split and any reuse or updates with the user during grilling. Preserve unrelated ticket content and improve existing relevant sections instead of replacing the whole ticket. If a necessary testing task or project field cannot be determined, ask rather than inventing it. Continue until the user confirms the shared understanding.

## Prepare and publish

Prepare the refined parent and testing child drafts locally using the backlog-assistant's conventions. For a local-only parent, keep the child drafts local and identify their parent; GitHub creation and linking must wait until the parent exists and publication is approved.

Before any GitHub write, show the full proposed parent and child content and a plain-language list of every proposed operation, including updates, new issues, parent-child links and project additions. Wait for explicit approval. Do not treat agreement with the design or local drafts as approval to write to GitHub.

After approval, follow the backlog-assistant GitHub workflow to update the parent, create or update the approved testing issues, link new issues as native sub-issues, and add new testing sub-issues to the configured GitHub Project. Follow established project field conventions; if the appropriate type or required field values are unclear, ask the user before writing those values. Preserve existing issue types and unrelated fields unless the user approves a change.

Before writing, check current issue content and existing children again if they may have changed; reconcile conflicts with the user rather than overwriting others' work or duplicating issues. Verify the resulting content, parent-child links and project membership. If an operation fails, report what succeeded and what remains, retaining identifiers so a retry can resume without creating duplicates. Report local draft locations and GitHub issue links as applicable.
