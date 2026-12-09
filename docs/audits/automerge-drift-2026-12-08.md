# Auto-merge drift audit — 2026-12-08

**Question:** does the live auto-merge automation in this repo match the
repo's own written policy?

**Answer: the repo's two governing documents disagree with each
other.** The workflow faithfully implements `AGENTS.md` ("Reviewed
Agent PR Automation": the trusted workflow may mark ready and merge the
exact reviewed head after the OpenClaw attestation + an independent
GitHub bot review + green checks). It does **not** implement
`.github/copilot-instructions.md`, whose auto-merge section demands a
stricter gate set and states that no auto-merge workflow is approved.
One of the two documents is stale; only Sattar can say which.

This document is an audit + a drafted fix. **Adoption is Sattar's
decision and is NOT part of this document's PR.**

## The policy (copilot-instructions.md, "Auto-merge eligibility")

- "No auto-merge workflow is currently approved. A workflow becomes
  approved only if Sattar names it explicitly in this file and that
  workflow file is reviewed and merged manually."
- Auto-merge is allowed only if ALL of: (1) label `safe-automerge`
  present · (2) none of the blocked labels (`no-automerge`,
  `needs-sattar`, `high-risk`, `production`, `security`, `database`,
  `auth`, `payments`, `website-live`, `secrets`) · (3) PR is not draft ·
  (4) required checks green · (5) no unresolved conversations ·
  (6) required approval from Sattar or an approved owner · (7) changed
  files only in safe paths · (8) no blocked paths changed (workflows,
  `docs/team/**`, supabase/migrations, auth, payments, secrets, this
  policy file itself, …) · (9) PR includes a validation result ·
  (10) PR includes a rollback command · (11)(12) Copilot did not approve
  or label its own PR.

## The automation (agent-pr-labels-and-automerge.yml, live since #90)

| Policy gate | Workflow behaviour | Verdict |
|---|---|---|
| Workflow named + approved in the policy file | Never named; the policy still says none is approved | DRIFT |
| `safe-automerge` label required | Never checked | DRIFT |
| Policy's blocked-label list | Blocks only on `do-not-merge`, `blocked`, `hold`, `needs-owner` — a different, smaller list | DRIFT |
| PR is not draft (eligibility state) | The workflow **un-drafts PRs itself** (`gh pr ready`) | DRIFT |
| Human approval (Sattar / approved owner) | Bot evidence instead: OpenClaw PASS comment + a Codex/Copilot bot review at the exact head | DRIFT |
| Safe paths only; blocked paths never | **No path checks at all** — any file set can auto-merge, including `.github/workflows/**` and this policy file | DRIFT |
| No unresolved conversations | Not checked | DRIFT |
| Validation result + rollback in the PR | Not checked | DRIFT |

What the workflow DOES enforce well (keep in any cure): exact-head
review evidence re-loaded immediately before the merge call,
`--match-head-commit` pinning, fork PRs blocked, disarm-on-evidence-loss
(a deleted trusted review comment disarms auto-merge), all checks green
at the head SHA, head-change invalidates evidence.

## The two cures (Sattar picks)

**Cure A — tighten the workflow to the policy.** Add to the evaluate
job, before arming: require the `safe-automerge` label · apply the
policy's blocked-label list · refuse drafts instead of un-drafting ·
require a human APPROVED review from Sattar/an owner in addition to bot
evidence · compute the changed-file list and refuse any blocked path
(and require all files in safe paths) · require zero unresolved review
threads. Until Sattar names the workflow in the policy file, also stop
after labelling (recommend-only mode).

**Cure B — amend the policy to the workflow.** Sattar names
`agent-pr-labels-and-automerge.yml` in copilot-instructions.md as the
approved workflow and rewrites the eligibility list to the gates it
actually enforces (exact-head dual bot review + green checks +
match-head-commit). The Final Button norm in the sibling repos
(rebar-shop AGENTS.md: only Sattar marks ready/merges) argues for
keeping at least the human-approval and blocked-path gates from the
policy even under Cure B.

## Recommendation

Reconcile the two documents into one truth, whichever way Sattar
rules — the drift itself is the defect. If the copilot-instructions
gates are the intent, Cure A. If the AGENTS.md automation section is
the intent, Cure B must still strike or rewrite the copilot section's
"no workflow is approved" claim and its gate list, so no future reader
(or agent) can follow the wrong document. The sharpest single gap to
close under either cure: today a change to `.github/workflows/**` or
to copilot-instructions.md itself can auto-merge with no human
approval — copilot-instructions names both as never-eligible, and
AGENTS.md does not address path scoping at all.

## Method

First-hand reads, 2026-12-08: the full workflow file at main ·
copilot-instructions.md lines 79–130 · the workflow's git history
(#90 enabled it, #91/#92 hardened the review gates, #291 parity pass).
No settings, rulesets, or workflow files were changed by this audit.

## Resolution — Cure A applied (Sattar's ruling, 2026-12-09)

Sattar ruled **Cure A**: this policy file governs; the workflow is
tightened to match it. Applied in this same PR:

- `.github/workflows/agent-pr-labels-and-automerge.yml` now enforces,
  in order, before its existing review-evidence and checks gates:
  the policy's full blocked-label list (gate 2, superset of the old
  four) · draft PRs are never un-drafted by the workflow and are not
  eligible (gate 3) · `safe-automerge` label required, and void if
  the PR author added it (gates 1+12) · path scoping — blocked paths
  (incl. `.github/workflows/**` and this policy file: Sattar manual
  review + manual merge) always block, and any file outside the safe
  paths blocks (gates 7+8) · PR body must carry a validation result
  and a rollback command (gates 9+10) · a human approval from Sattar
  at the exact head (gates 6+11) · no unresolved conversations
  (gate 5, GraphQL reviewThreads).
- `.github/copilot-instructions.md` now names the workflow as the
  one approved auto-merge workflow (the policy's own naming step),
  effective on Sattar's manual merge of this PR.
- Checks: workflow YAML parses; both run scripts pass `bash -n`.

This PR changes `.github/workflows/**` and the policy file, so under
the policy it is itself **never auto-merge eligible**: it merges only
on Sattar's manual review and manual merge.
