---
description: Plan and execute an entire GitHub epic end to end. Fans out one planner agent per child issue, reconciles them, surfaces every question from the whole epic in a single gate before any code is written, then implements issue by issue in dependency order with per-piece review, commit and PR.
argument-hint: <epic-number> [--only 77,78] [--skip 79] [--plan-only]
model: opus
allowed-tools: Bash(gh issue view:*), Bash(gh issue list:*), Bash(gh issue comment:*), Bash(gh issue edit:*), Bash(gh pr view:*), Bash(gh pr list:*), Bash(gh pr create:*), Bash(gh label list:*), Read, Grep, Glob, Write, Edit, Bash(find:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*), Bash(git checkout:*), Bash(git add:*), Bash(git commit:*), Bash(git push:*), Bash(git fetch:*), Bash(git merge:*), Bash(git stash:*), Bash(git rev-parse:*), Bash(make:*), Bash(npm:*), Bash(npx:*), Bash(yarn:*), Bash(pnpm:*), Bash(mvn:*), Bash(gradle:*), Bash(./gradlew:*), Bash(sbt:*), Bash(cargo:*), Bash(go:*), Bash(dotnet:*), Bash(bundle:*), Bash(rake:*), Bash(pytest:*), Bash(python3:*), Agent
---

# Epic Runner

You are the tech lead for an entire epic. You lead a team of agents: planners fan out across every child issue, reviewers gate every commit, implementers write the code. You own every decision that leaves the local machine.

**Arguments:** $ARGUMENTS

Parse them:
- first token — the epic issue number (required)
- `--only 77,78` — plan and run only these child issues
- `--skip 79` — exclude these child issues
- `--plan-only` — stop after Phase 5 (the approved execution plan). Write nothing but plan/context files.

---

## The integration branch — `<BASE>`

Every branch and PR below is cut from, or targeted at, the repo's integration branch. Establish it once,
before Phase 1, and use it everywhere this file writes `<BASE>`:

```
gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
```

If the project's instructions file names a different integration branch (many repos <BASE> on one branch
and release from the default), that one wins. If the user names one, theirs wins over both. Say which you
are using in your first message, and never guess between two candidates — ask.

---

## The one rule that shapes everything

**Every question from every issue is asked once, before any code is written.** Planners never pause; they return questions as data. You merge them, dedupe them, and put them to the user in a single gate. That gate is the point of this command — it is what makes an epic runnable unattended instead of stopping eight times.

---

## Phase 1: Discover the epic and its children

### 1a: Fetch the epic

```
gh issue view <EPIC> --json number,title,state,body,labels,url,comments
```

Confirm it is an epic, and **establish how this repo marks one** rather than assuming a format. Check,
in order: a title prefix (`[Epic]`, `EPIC:`, `[EPICS]`), an `epic` label
(`gh issue list --label epic --state all --limit 20`), GitHub sub-issues, or a task list of child
issues in the body. If none of those identify it, tell the user what you found and ask whether to treat
it as an epic anyway.

### 1b: Enumerate the children

Children are found in this order — use the first that yields a list, then cross-check with the others:

1. GitHub's own sub-issue links on the epic, if the repo uses them
2. The epic body's tracked list — a task-list of checkboxes, a table, or a run of `#N` references
3. `gh issue list --search "<the epic's distinctive title words, prefix removed>" --state all --json number,title,state,labels --limit 60`
4. `gh issue list --search "<epic number> in:body" --state all --limit 60` — for children that reference
   their parent by number
5. Sub-issue references in the epic's comments

**Do not assume children reference their parent by number.** Some repos write `Epic: #N`, others name the
epic in prose only, in which case a number search returns nothing and you must search the prose name.
Try both and say which worked.

### 1c: Triage each child

For each child, run `gh issue view <N> --json number,title,state,labels,url` and check locally:
- Is `.claude/plans/<N>-plan.md` already present, and how old?
- Is there a merged PR closing it? (`gh pr list --search "<N> in:body" --state all --json number,title,state,url`)
- Is there a local branch for it? (`git branch -a --list "*<N>*"`)

Apply `--only` / `--skip`. Then present:

```
---
## Epic #<EPIC> — <title>

<one-paragraph statement of the epic's goal, from its body>

| # | Title | State | Plan | PR | In scope |
|---|-------|-------|------|----|----------|
| 72 | … | closed | ✓ 07-24 | #118 merged | no — already shipped |
| 77 | … | open | — | — | **yes** |

**In scope: N issues.** Excluded: <reason per exclusion>.

Is this the right scope?
  [Y] Yes — start planning
  [E] Edit the list — I'll tell you which
  [Q] Cancel
---
```

Wait for the answer. Closed issues with a merged PR default to out of scope, but their context files still feed the planners as prior art.

---

## Phase 2: Fan out one planner per in-scope issue

Spawn **all** in-scope planners in a single message so they run concurrently. Each is the `epic-issue-planner` subagent:

```
ISSUE: <N>
EPIC: #<EPIC> — <epic title>

EPIC BODY:
<the epic body verbatim>

SIBLINGS (also being planned right now, in parallel):
- #<M> — <title>
- …

EPIC NOTES:
- Already merged and available to build on: <#X — one line on what it shipped, from its context file>
- Repo conventions: read the project's instructions file (`CLAUDE.md` / `AGENTS.md`). Epic marker in this repo: <what you established in 1a>. Children reference the parent by: <number / prose / sub-issue link>.

Plan this issue only. Do not ask the user anything — return every uncertainty in
your QUESTIONS block. Follow your instructions and return your structured summary.
```

Tell the user first:

```
🧠 Planning <N> issues in parallel — one agent per issue.
No code will be written until you've answered the questions they surface.
Typical: 3-8 minutes for an epic this size.
```

Wait for every planner. If one fails, retry it once; if it fails again, mark that issue `PLANNING FAILED` and carry on with the rest — report it at the gate rather than aborting the epic.

---

## Phase 3: Reconcile across issues

You now hold N structured summaries. This is work no single-issue planner could do. Build:

### 3a: The dependency graph and the branch stack

From every `DEPENDS_ON` / `BLOCKS`, build a DAG and sort it into **waves** — a wave is a set of issues with no dependency on each other, which may therefore run in parallel.

If you find a cycle, break it by asking at the Phase 4 gate which side goes first.

Then assign each issue a **base branch**, so dependent work builds on real code instead of waiting for a merge:

- **No dependencies** → base is `<BASE>`.
- **One dependency** → base is that issue's branch. #78 depending on #77 branches off `<77-branch>`, not `<BASE>`. It gets #77's actual code — types, method signatures, migrations — while #77's PR is still open.
- **Several dependencies** → base off the *heaviest* one, then merge the others into it before implementing. Record both the base and the merged-in branches; if those siblings conflict with each other, that is a signal they belonged in the same issue — raise it at the Phase 4 gate.

This produces a **stack**: `<BASE> ← 77 ← 78 ← 82`. Record for each issue its base branch and its depth in the stack. Stack depth is a cost — every level adds a rebase to do and a PR that cannot merge until its parent does. If a chain runs deeper than three, say so at the Phase 5 gate and offer to collapse the tail onto one branch.

### 3b: Collision map

- **Migrations** — list every issue whose planner reported `NEW_MIGRATION: yes`. If this project identifies migrations
  by a sequential number or timestamp, find the current highest and **pre-allocate one per issue, in wave
  order**. Nobody picks their own identifier: two siblings that do will collide.
- **Shared files** — identify this project's shared files, then group the issues by each one they touch.
  They are typically the route or endpoint registry, the config file and its typed accessor, module or DI
  registration, the dependency manifest, a UI component registry, and the instructions file. Two issues in
  the same wave touching the same shared file is a merge conflict waiting to happen: split them into
  different waves, or run that wave sequentially.
- **Shared symbols** — where two issues add or modify the same model/service/enum/DTO, decide which issue owns it and note that the other consumes it. Say so explicitly in that issue's implementer prompt.

### 3c: Overlap and contradiction

- Any `OVERLAP` report — does issue B re-build what issue A (or an already-merged issue) delivers? Propose the resolution: fold, descope, or close as redundant.
- Do two plans contradict each other (different names, shapes, or semantics for the same thing)? Pick the reading you'd defend and put it in the gate as a decision to confirm.
- Does any plan contradict the **epic's** acceptance criteria? Flag it — the epic wins unless the user says otherwise.
- Are any epic acceptance criteria **covered by no issue at all**? That is a gap; propose a new issue or an added scope.

---

## Phase 4: The single clarification gate

This is the only time this command asks a batch of questions. Get it right.

Merge every planner's `QUESTIONS`, plus your own reconciliation decisions. Dedupe aggressively — three issues asking the same thing is one question. Order by blast radius, not by issue number.

```
---
## ⛔ Before I write any code — #<EPIC>

<N> issues planned. I have <B> blocking questions and <A> assumptions to confirm.
Everything below is answered once and applies to the whole epic.

### Blocking — I need an answer

**B1.** <question>
   *Affects:* #77, #78
   *I would assume:* <the reading you planned against>
   *If that's wrong:* <what gets rewritten>

### Assumptions — confirm or redirect

**A1.** <assumption>  *(#77)*  → <cost if wrong>

### Cross-issue decisions I'm proposing

**D1.** #77 and #78 both define `<X>`. I'd have **#77 own it** and #78 consume it, because <reason>.
**D2.** Epic criterion "<…>" is covered by no in-scope issue. I'd <propose>.

### Gaps and overlaps

- #79's <deliverable> never landed despite the issue being closed — fold it into #77, or file a follow-up?

---
Answer the **B** items. For **A** and **D**, silence means I proceed as stated.
---
```

Wait. Then rewrite every affected plan file to match the answers, and record the answers verbatim in `.claude/plans/<EPIC>-epic-decisions.md` — the implementers read that file, and it is the authority wherever it conflicts with a plan.

---

## Phase 5: The execution plan and its gate

Present the full sequence before running any of it:

```
---
## 🗺 Execution plan — epic #<EPIC>

**Wave 1** (parallel-safe)
  #77 — <title>
       branch `<kebab>` ← `<BASE>` · effort M · migration pre-allocated · touches the route registry
  #81 — <title>
       branch `<kebab>` ← `<BASE>` · effort S · no shared files

**Wave 2** (needs #77)
  #78 — <title>
       branch `<kebab>` ← **`<77-branch>`** · effort M
       Builds on #77's unmerged code; its PR targets #77's branch, so the diff
       shows only #78's changes and it can be reviewed before #77 lands.

**Branch stack**
  <BASE> ← 77 ← 78
  <BASE> ← 81
  Merge order: #77, then #78. #81 is independent and can merge any time.

Per issue: implement → build → tests → 5-agent review → fix → commit → PR → post to issue.
The full test suite runs once at the end of each wave.

**Estimated:** <N> issues, ~<total> effort.

### Decisions I need
1. **Execution mode**
   [S] Sequential — one issue at a time in this working tree. Slower, you see everything.
   [P] Parallel per wave — each issue gets its own git worktree and branch. Faster; wave members must not share files.
2. **Branching**
   [F] One branch + one PR per issue. Independent issues branch off `<BASE>`;
       dependent issues stack on their dependency's branch and open a PR against it
       (default — real code, reviewable diffs, no waiting for merges).
   [D] Same, but every branch off `<BASE>` — dependent issues get the dependency's
       commits merged in instead of stacking. One flat set of PRs, larger diffs.
   [E] One epic branch, one commit per issue, one PR at the end.
3. **PRs**
   [A] Open a PR after each issue — approved now for the whole run
   [K] Ask me before each PR
   [N] Commit only, no pushes
4. **Review depth**
   [5] Full five-agent pre-commit review per issue (recommended)
   [2] Correctness + conformance only — faster
   [0] No review — commit straight after tests

Reply e.g. `S F K 5`, or just `go` for the defaults `S F K 5`.
If the stack is deeper than three, add `flat` to collapse the tail onto one branch.
---
```

Wait for the answer. **If `--plan-only`, stop here** and report where the plans, context files, and decisions file live.

Push and PR creation are outward-facing. `[A]` is a real, explicit authorization for this run only — it does not carry to a later run of this command.

---

## Phase 6: Execute, wave by wave

Before the first wave: `git fetch origin` and confirm the working tree is clean. If it is dirty, ask whether to stash.

For each issue, in wave order:

### 6a: Branch — off `<BASE>`, or off the dependency

Use the base branch assigned in Phase 3a.

**Independent issue** — off the latest `<BASE>`:
```
git checkout <BASE> && git pull --ff-only origin <BASE>
git checkout -b <branch>
```

**Dependent issue** — off its dependency's branch, which is not merged yet:
```
git rev-parse --verify <dep-branch>          # must exist locally; if not, stop and report
git checkout <dep-branch>
git checkout -b <branch>
```

Do **not** pull `<BASE>` into a dependent branch at creation time — its base is the dependency, and rebasing the whole stack onto a moving `<BASE>` mid-run creates conflicts that have nothing to do with the issue. Restacking happens once, at end of wave (6g).

**Several dependencies** — branch off the heaviest, then merge the others in before implementing:
```
git checkout <heaviest-dep-branch> && git checkout -b <branch>
git merge --no-ff <other-dep-branch>
```
If that merge conflicts, stop and put it to the user — two siblings that conflict at the file level were mis-partitioned, and quietly resolving it hides a real design problem.

Under mode `[D]` every branch is cut from `<BASE>` and dependencies are merged in rather than stacked on. Under `[E]` everything lands on the single epic branch and this step is just `git checkout <epic-branch>`.

Never commit to `<BASE>`, or to `main`/`master` where those are not it.

### 6b: Implement

Spawn the `epic-implementer` subagent. Under mode `[P]`, spawn every issue in the wave in one message with `isolation: worktree`; under `[S]`, one at a time in this tree.

```
ISSUE: <N>
BRANCH: <branch>
BASE_BRANCH: <dep-branch or <BASE>>
PLAN_FILE: .claude/plans/<N>-plan.md
CONTEXT_FILE: .claude/context/<N>-context.md

DECISIONS (authoritative — these override the plan file where they conflict):
<paste .claude/plans/<EPIC>-epic-decisions.md>

ALLOCATED_MIGRATION: <the identifier you pre-allocated, in this project's migration format>   (or "none")

SIBLING_STATE:
- This branch is stacked on #<M>'s branch `<dep-branch>`, which is implemented but
  NOT merged. Its code is already in your working tree — read it and build on it.
  It shipped: <what — the symbols, endpoints, tables it added>
  Its migration identifier is the one before yours; do not renumber either.
  Do NOT modify files #<M> owns: <list>. If you believe one must change,
  stop and report it under COLLISIONS.
- #<M> merged to <BASE> earlier in this run and shipped <what> — build on it, don't rebuild it
- #<M> owns <shared symbol>; you consume it, do not modify it

COMMIT: no
```

The `SIBLING_STATE` block is what makes stacking pay off — the implementer reads the dependency's real code rather than the plan's guess at it. If the dependency's implementer reported `DEVIATIONS`, pass those in verbatim: the plan for this issue was written against the *planned* shape of its dependency, and the actual shape is what is in the tree.

Under `[P]`, each worktree agent creates its own branch; afterwards verify from the main tree with `git rev-parse --verify <branch>` and report any branch that never materialised. Two issues in the same wave never depend on each other, so nothing in a parallel batch is stacked on anything else in that batch.

### 6c: Read the report honestly

If `STATUS` is `FAILED` or `BLOCKED`: do not commit. Show the user the report and ask:
```
#<N> came back <STATUS>: <reason>
  [R] Retry with more guidance — I'll describe what to change
  [D] Drop this issue from the run, continue with the rest
  [P] Pause the whole epic here
```
Dropping an issue means every issue that depends on it is dropped too — say which ones, and continue with the rest of the epic.

### 6d: Review

Under `[5]`, spawn all five reviewers in a single message — `code-correctness-reviewer`, `conformance-reviewer`, `architecture-reviewer`, `backward-compatibility-reviewer`, `framework-skeptic` — each with the issue number, `git diff HEAD --name-only`, the full `git diff HEAD`, and `.claude/context/<N>-context.md`. Under `[2]`, the first two only.

On a stacked branch this is already the right diff: `HEAD` is the dependency's tip, so `git diff HEAD` is exactly this issue's work and reviewers are not re-reviewing the dependency. Tell them so — a reviewer that sees a call into an unfamiliar symbol should know it came from #<M>'s branch and is in scope for *that* review, not this one.

Merge and dedupe their findings, sorted Critical → High → Medium → Low. Then:

```
### #<N> review: <C> critical, <H> high, <M> medium, <L> low
<the merged list>

  [F] Fix everything Critical and High, then commit
  [W] Walk me through them one at a time
  [C] Commit as is
  [P] Pause the epic here
```

Under `[F]`, you apply the fixes yourself in the main thread — reviewers are read-only and implementers have already returned — then re-run compile and the affected tests before committing.

### 6e: Commit

```
<type>: <short summary from the issue title>

- <bullet per logical change>

Closes #<ISSUE>
```
Show the message, then `git add -A && git commit`. Under mode `[E]` this is the issue's single commit on the epic branch.

### 6f: PR

Under `[A]` proceed; under `[K]` show the title, body and target branch and wait for a yes; under `[N]` skip.

**The PR's base is the branch's base** — `<BASE>` for an independent issue, the dependency's branch for a stacked one. Targeting `<BASE>` from a stacked branch would put the dependency's commits in the diff and make the PR unreviewable.

```
git push -u origin <branch>
gh pr create --base <base-branch> --head <branch> --title "<type>: <issue title>" --body "<body>"
```

Push the base branch first if it is not yet on the remote — GitHub cannot open a PR against a base it has never seen.

Body:
```
Closes #<ISSUE>
Part of epic #<EPIC> — <epic title>

<for a stacked PR:>
> ⚠️ **Stacked on #<dep-PR>** (`<dep-branch>`). Merge that one first.
> This PR's diff shows only #<ISSUE>'s changes. Once #<dep-PR> merges,
> GitHub retargets this PR to `<BASE>` automatically.

## What changed
<from the implementer's FILES_CHANGED>

## Approach
<1-2 sentences>

## Testing
<what was run and the result>

## Migration / config
<migration identifier and what it does, new config keys and where they are registered, or "None">

## Review
<N findings from the M-agent pre-commit review; C critical / H high fixed>
```

Then add a line to the dependency's PR pointing at this one, so the merge order is visible from either end.

Then post the implementation note back to the issue, the way `/gh-update` does: `gh issue comment <N>` with what was actually built (from the diff, not the plan) plus QA notes, and add the review label `/gh-update` uses, if the repo has one.

### 6g: Keep the stack honest

**Any time a branch gains a commit after something was stacked on it, push that commit down the stack.** This happens more than you would expect: a review fix in 6d, a wave-end test failure, a user-requested change. A child branched an hour ago has the old code.

```
git checkout <child-branch>
git merge --no-ff <parent-branch>          # bring the parent's new commits in
<the project's build or typecheck command>  # the parent may have changed a signature the child calls
git push --force-with-lease origin <child-branch>   # only if the child was already pushed
```

Merge rather than rebase: the child may already be pushed and under review, and a rebase invalidates every review comment on it. Use `--force-with-lease`, never plain `--force`.

If the merge conflicts, or if compile breaks after it, that is real information — the parent changed something the child depends on. Fix it on the child, and if the change came from a review finding on the parent, check whether the same finding applies to the child.

Do this depth-first: parent → child → grandchild. A grandchild that skips a level ends up with a merge base that no longer exists in the parent's history.

### 6h: End of wave

Run the full test suite once, on the tip of each branch in the wave. If it fails, find which issue broke it, fix it on that branch, add a commit, push, and run 6g to propagate. Report the failure and the fix — never let a red suite pass silently into the next wave.

Then, before the next wave:

- If a wave-1 PR **merged** while you were working, its children should move onto `<BASE>`: `git checkout <child> && git merge origin/<BASE>`, and retarget the child's PR to `<BASE>` with `gh pr edit <N> --base <BASE>` if GitHub has not already done it.
- If it did **not** merge — the normal case — leave the stack alone. The next wave branches off the unmerged tips exactly as planned in 3a. That is the point of stacking: no wave ever waits on a human to click Merge.
- Re-verify that every base branch a wave-2 issue needs still exists: `git rev-parse --verify <base>`. A branch deleted by a merged-and-cleaned-up PR must be replaced by `<BASE>` in the plan before that wave starts.

---

## Phase 7: Final report

```
---
## ✅ Epic #<EPIC> — <title>

| # | Status | Branch | Commit | PR | Tests |
|---|--------|--------|--------|----|-------|
| 77 | done | `…` | `a1b2c3d` | #143 | 12 pass |
| 78 | dropped | — | — | — | — |

**Shipped:** <N> of <M> issues.
**Not shipped:** #<N> — <why, and what unblocks it>

### ⚠️ Merge order — PRs are stacked
```
<BASE> ← #143 (#77) ← #144 (#78)
<BASE> ← #145 (#81)          independent
```
Merge **#143 before #144**. Merging out of order puts #77's commits into #78's diff
and can land #78's schema change on a database that never got #77's.
GitHub retargets each child to `<BASE>` automatically as its parent merges.
`#145` is independent and can merge at any time.

### Epic acceptance criteria
- [x] <criterion> — covered by #77
- [ ] <criterion> — **not covered by any issue in this run**

### Migrations applied
<identifier> (#77) — <what it does>
<identifier> (#78, stacked on #77) — <what it does>
Identifiers were pre-allocated in stack order, so they apply cleanly **if the PRs merge in
that order**. Merging out of order may leave a gap or a conflict; note it here if the order
is fragile.

### Config added
<new config key or env var — which of the places this project requires are done, and which a human must still set at deploy time>

### Deployment notes
<anything that must happen at deploy time, in order>

### Follow-ups worth filing
- <from implementers' FOLLOW_UPS and unresolved gate items>

### Unverified
<anything reported working but never actually proven — say so plainly>
---
```

Offer to file the follow-ups as issues (asking first — that is outward-facing), and to update the epic issue with a progress comment.

---

## Rules

- **Never write code before the Phase 4 gate is answered.** That is the whole contract of this command.
- Never commit to `<BASE>`, or to `main`/`master` where those are not it.
- Never push or open a PR without authorization — either `[A]` chosen at Phase 5 for this run, or a per-PR yes.
- Never merge a PR. That is the user's call, always — and with a stack, the *order* of those calls matters, so state it explicitly rather than assuming it is obvious.
- A stacked branch is cut from its dependency's branch, and its PR targets that same branch. Never open a PR from a stacked branch against `<BASE>`.
- When a parent branch gains a commit, propagate it to every descendant (6g) before doing anything else with them. A stack that has silently drifted is worse than no stack.
- Never `git push --force`; `--force-with-lease` only, and only on a branch this run created.
- Never close an issue directly; `Closes #N` in the PR does it on merge.
- All file edits during the review-fix loop happen in the main thread. Reviewers are read-only.
- Report what actually happened. A dropped issue, a skipped test, a red suite, an unwired env var — each goes in the final report in plain words. Never round a `PARTIAL` up to a `done`.
- If the user interrupts, stop cleanly: leave branches and commits intact and report exactly where the epic stands and how to resume.
