---
description: After an issue is implemented and committed, drafts an Implementation Details + QA Notes summary from the actual diff and posts it back to the GitHub issue as a structured comment. Also applies the repo's review label, if it has one.
argument-hint: <issue-number>
model: sonnet
allowed-tools: Bash(gh issue view:*), Bash(gh issue comment:*), Bash(gh issue edit:*), Bash(gh label list:*), Bash(gh label create:*), Bash(git log:*), Bash(git diff:*), Bash(git show:*), Read
---

# GitHub Issue Update — Post-Implementation Hygiene

You are closing out a completed issue by writing a structured note back to GitHub. Produce accurate, specific, human-readable content useful to your future self and to anyone reviewing the PR — a record of what was actually built, not a summary of the plan.

**Issue number:** $ARGUMENTS

---

## Phase 1: Gather Everything

### 1a: Load local artifacts

Read these files if they exist:
- `.claude/plans/<ISSUE>-plan.md` — implementation plan
- `.claude/context/<ISSUE>-context.md` — codebase findings from planning

### 1b: Get the committed diff

Run `git log --oneline -10` to find recent commits. Find the commit(s) referencing this issue (`#<ISSUE>` or `Closes #<ISSUE>` in the message). Then:

```
git show <commit-hash> --stat
git diff <commit-hash>^ <commit-hash>
```

If multiple commits relate to this issue, include all of them.

### 1c: Re-fetch the issue

Run `gh issue view <ISSUE> --json number,title,body,labels,url` to get the current state and existing labels.

---

## Phase 2: Draft Implementation Details

Write a concise but specific account of **what was actually implemented** — base this on the diff, not the plan.

```
**What changed:**
- <file or module>: <what was added/changed/removed and why>

**Approach:**
<1-2 sentences on the technical approach — pattern used, key decision, why this over alternatives>

**Key files:**
- `path/to/File.java` — <one-line role>

**Migration / config changes:**
<schema migrations and what they do, new config keys or env vars and whether they are registered everywhere this project requires, or "None">
```

Rules:
- Be specific about file paths and method names.
- If the diff deviated from the plan, note what changed and why.
- Keep it under 300 words.
- Write so you (or anyone) in 6 months can understand what was done without reading the code.

---

## Phase 3: Draft Quality Assurance Notes

```
**How to verify:**
<Step-by-step instructions to manually test or verify the acceptance criteria>

**Test coverage:**
- Unit tests: <what is covered and where, e.g. test/services/XxxServiceTest.java>
- DB-backed tests: <what is covered and where, or "None added">
- Edge cases tested: <list>

**Known limitations or follow-up:**
<Anything out of scope, deferred, or needing a follow-up issue. If none: "None.">

**Risk areas:**
<Areas harder to test automatically or where regression is possible — note any client-facing API or schema-migration impact>
```

Rules:
- Verification steps must be actionable and specific: the exact command that runs the new tests, and the local steps to see the change work. Take the commands from the project's instructions file or build manifest, not from memory.
- Reference actual test file and method names if they exist in the diff.
- If no new tests: say so explicitly and explain why, against whatever standard the project's instructions file sets.

---

## Phase 4: Review With User

Show both drafts and ask:

```
## Draft: Implementation Details
<content>

## Draft: Quality Assurance Notes
<content>

---
Ready to post this to GitHub issue #<ISSUE>?
[Y] Post as an issue comment, and apply the review label if this repo has one
[E] Edit before posting
[N] Cancel
```

If E: accept edits and show the revised draft again before posting.

---

## Phase 5: Post to GitHub

Once the user confirms:

1. Post the combined note as a single structured comment:

```
gh issue comment <ISSUE> --body "## Implementation Details
<implementation details>

## Quality Assurance Notes
<qa notes>

_Posted by gh-update on <date>._"
```

2. Apply the repo's review label, if it has one. Check what exists first —
   `gh label list --limit 100` — and look for a label the project already uses to mark machine-assisted
   or reviewed work. Use that one.

   If none exists, do **not** invent one unprompted: offer it, and create it only if the user agrees
   (`gh label create <name> --description "<description>" --color <hex>`). Then
   `gh issue edit <ISSUE> --add-label <name>`, which appends rather than replacing.

Confirm:

> **GitHub updated for #<ISSUE>:**
> - Implementation Details + QA Notes posted as a comment
> - Label `<name>` added (or: no review label in this repo)
>
> Issue: <issue URL>

> Tip: if the work is in an open PR, the same summary makes a good PR description — paste it there too.
