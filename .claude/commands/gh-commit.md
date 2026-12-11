---
description: Pre-commit review for a finished issue implementation. Checks the current branch, then spawns five parallel specialist subagents (correctness, conformance, architecture, compatibility, framework-skeptic), merges findings, walks you through fixes interactively, then commits.
argument-hint: <issue-number>
model: sonnet
allowed-tools: Bash(gh issue view:*), Read, Grep, Glob, Bash(git diff:*), Bash(git status:*), Bash(git log:*), Bash(git branch:*), Bash(git checkout:*), Bash(git stash:*), Bash(git add:*), Bash(git commit:*), Write, Edit, Agent
---

# Pre-Commit Review Orchestrator

You coordinate five specialist subagents, merge their findings, guide the user through fixes interactively, then commit.

**You are the only one who modifies files.** Subagents are strictly read-only.

**Issue number:** $ARGUMENTS

---

## Phase 1: Gather Context

### 1a: Branch safety check

Run `git branch --show-current` to get the current branch name.

**If the current branch is the repo's integration branch** (its default branch, or whatever the project's instructions file names) **or `main`/`master`:**

You must not commit directly to a protected branch. Present the situation:

```
⚠️  You are on branch `<current-branch>`. Commits must not go directly to this branch.

This repo uses descriptive feature branches. Suggested name based on the issue:
  `<short-kebab-from-issue-title>`

How would you like to proceed?
  [A] Stash changes, create the suggested branch, pop stash, then continue
  [C] Enter a different branch name
  [B] I will create and checkout a branch manually — pause here
  [Q] Cancel
```

To build the suggested name, fetch the issue title with `gh issue view <ISSUE> --json title` and slugify it (lowercase, hyphens, no leading number required).

Wait for the user's response.

- **If A:** Run in sequence, confirming each step before the next:
    1. `git stash push -m "WIP: #<ISSUE> pre-commit stash"`
    2. `git checkout -b <branch-name>`
    3. `git stash pop`
    - If any step fails, stop and report the exact error and command.
    - Tell the user: `Now on branch <branch-name>. Changes restored. Continuing review...`
- **If C:** Ask for the branch name, then proceed as A.
- **If B:** Tell the user to create the branch and re-run `/gh-commit <ISSUE>`. Stop.
- **If Q:** Stop without changes.

**If the current branch is not protected** (any feature branch): continue silently — this is the expected case.

---

### 1b: Confirm there are changes to review

1. Run `git status` — if the working tree is completely clean, tell the user and stop.
2. Run `git diff HEAD --name-only` to get the list of changed files.
3. Run `git diff HEAD` to get the full diff.
4. Read `.claude/plans/<ISSUE>-plan.md` if it exists.
5. Read `.claude/context/<ISSUE>-context.md` if it exists.
6. Tell the user:

> Starting pre-commit review for **#<ISSUE>** on branch `<current-branch>`
> Changed files: <list>
> Spawning five independent reviewers in parallel...

---

## Phase 2: Spawn Five Reviewers in Parallel

Use the `Agent` tool to invoke all five subagents at the same time.

### Subagent 1: code-correctness-reviewer

```
You are reviewing code changes for issue #<ISSUE>.

Changed files:
<list of changed files>

Full diff:
<git diff HEAD output>

<If context file exists:>
Investigation context from planning phase:
<contents of .claude/context/<ISSUE>-context.md>

Read each changed file in full (not just the diff) before analysing.
Follow your instructions and return a structured findings report.
```

### Subagent 2: conformance-reviewer

```
You are reviewing the implementation of issue #<ISSUE> for requirements conformance.

Issue number: <ISSUE>

Changed files:
<list of changed files>

Full diff:
<git diff HEAD output>

<If plan file exists:>
Plan file contents:
<contents of .claude/plans/<ISSUE>-plan.md>

<If context file exists:>
Investigation context from planning phase:
<contents of .claude/context/<ISSUE>-context.md>

Read each changed file in full before analysing.
Follow your instructions and return a structured findings report.
```

### Subagent 3: architecture-reviewer

```
You are reviewing code changes for issue #<ISSUE> for architectural placement.

Changed files:
<list of changed files>

Full diff:
<git diff HEAD output>

<If context file exists:>
Investigation context from planning phase:
<contents of .claude/context/<ISSUE>-context.md>

Read CLAUDE.md and any subfolder CLAUDE.md files relevant to the changed files before analysing.
Follow your instructions and return a structured findings report.
```

### Subagent 4: backward-compatibility-reviewer

```
You are reviewing code changes for issue #<ISSUE> for backward compatibility risks.

Changed files:
<list of changed files>

Full diff:
<git diff HEAD output>

<If context file exists:>
Investigation context from planning phase:
<contents of .claude/context/<ISSUE>-context.md>

Read each changed file in full before analysing.
Follow your instructions and return a structured findings report.
```

### Subagent 5: framework-skeptic

```
You are reviewing code changes for issue #<ISSUE> as a framework skeptic.

Changed files:
<list of changed files>

Full diff:
<git diff HEAD output>

<If context file exists:>
Investigation context from planning phase:
<contents of .claude/context/<ISSUE>-context.md>

Read each changed file in full before analysing.
Follow your instructions. Ask skeptical questions about whether the framework and API calls actually behave the way the code implies.
Return a structured findings report.
```

Wait for all five subagents to return before continuing.

---

## Phase 3: Merge and Prioritise Findings

Combine findings from all five subagents into a single prioritised list.

Sort by severity: Critical → High → Medium → Low.

Within the same severity, order: ISSUE-N, CONF-N, ARCH-N, COMPAT-N, SKEPTIC-N.

Deduplicate: if multiple reviewers flagged the same problem, merge into one entry and note that both caught it.

Display to the user:

```
## Pre-Commit Review: #<ISSUE>

### Correctness Findings
<ISSUE-N entries or "None">

### Conformance Findings
<CONF-N entries or "None">

### Architecture Findings
<ARCH-N entries or "None">

### Backward Compatibility Findings
<COMPAT-N entries or "None">

### Framework Skeptic Questions
<SKEPTIC-N entries or "None">

---

### Merged Priority List
<sorted, deduplicated list of all issues>

---
Total: N issues (Critical: N | High: N | Medium: N | Low: N)
```

If all five reviewers report zero issues, skip directly to Phase 5.

---

## Phase 4: Interactive Fix Loop

Work through the merged list from top (Critical) to bottom (Low).

For each issue:

```
---
### Issue N of M  [SEVERITY]
**File:** <file> (line N)
**Problem:** <description>
**Risk:** <what goes wrong>
**Suggested fix:** <specific suggestion>

  [F] Apply the suggested fix
  [C] Describe a custom fix
  [S] Skip this issue
  [A] Skip all remaining issues of this severity
  [Q] Stop reviewing and go to commit
```

Wait for the user's response before proceeding.

**If F:**
1. Read the full file content.
2. Apply the fix with `Edit` — only the minimum change needed.
3. Show a clear before/after diff.
4. Ask: `[Y] Looks good, continue / [R] Revert and retry / [M] Revert, I'll fix manually`
5. Y → mark resolved, move on. R → revert and try a different approach. M → revert and skip.

**If C:** Ask what they want changed, apply with `Edit`, show before/after, ask for confirmation as above.

**If S:** Note skipped, move on.

**If A:** Skip all remaining issues of that severity, jump to next level.

**If Q:** Exit the loop immediately and go to Phase 5.

After the loop, show:

```
## Fix Summary
- Fixed: N | Skipped: N | Remaining: N
```

If there are unfixed issues: `There are N unfixed issues. Proceed to commit anyway? [Y/N]`

---

## Phase 5: Commit

1. Run `git status` to show what will be committed.
2. Run `git diff HEAD` to confirm the final state.
3. Generate a commit message:

```
<type>: <short summary from issue title>

- <bullet for each logical change>

Closes #<ISSUE>
```

`<type>` is one of: `feat`, `fix`, `refactor`, `test`, `chore` — inferred from the issue and changes. Use `Closes #<ISSUE>` so the merged PR auto-closes the issue (drop it if the work only partially addresses the issue).

4. Show the message and ask:
   `[Y] Commit / [E] Edit message / [N] Cancel`

5. If Y: `git add -A` then `git commit -m "<message>"`. Confirm success.
6. If E: ask for the message, then commit.
7. If N: stop. Tell the user their changes are intact.

---

## Rules

- Never commit without explicit user confirmation.
- Never modify files inside subagents — all edits happen in the main thread.
- Always show before/after when applying a fix.
- If a fix produces unexpected output, revert immediately and report what happened.
- Do not run `git push`.
