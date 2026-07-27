# Skill Governance Design

## Summary

`skill-governance` is a governance-oriented skill for skill ecosystems. It is triggered when users describe a messy skills workspace, accumulated logs, a need to extract reusable experience, or a need to audit and slim down skill-related files safely. Its priority order is:

1. extract reusable experience
2. protect knowledge assets and reduce deletion risk
3. keep the skills workspace lean
4. support periodic operational governance

This skill is not a generic workspace cleaner. It operates only in an explicit skills governance context.

## Problem

Skill directories and adjacent execution artifacts tend to accumulate logs, temporary files, stale reports, and operational residue. Some of those files are noise. Some are valuable operating knowledge. If cleanup happens before knowledge extraction, the system loses hard-won experience. If cleanup is too conservative, the workspace becomes noisy and hard to maintain.

The repeated problem this skill solves is:

- inspect files related to skill execution
- distinguish knowledge from noise
- extract reusable experience first
- update lightweight governance profiles for each skill
- only then perform tightly constrained cleanup

## Goals

- Extract reusable experience from skill-related operational traces.
- Maintain a lightweight governance profile per skill.
- Produce periodic governance summaries.
- Automatically delete only clearly low-risk runtime artifacts.
- Default to conservative handling whenever file value is uncertain.

## Non-Goals

This skill does not:

- act as a generic repository cleanup tool
- manage arbitrary non-skill directories
- rewrite or refactor skill content automatically
- delete all old reports or summaries
- replace human judgment for ambiguous high-value files
- function as a general knowledge management platform

## Trigger Boundary

### Primary triggers

The skill should trigger when the user mentions one or more of the following in a skills context:

- skills directory is messy or noisy
- too many logs or execution artifacts around skills
- need to extract or summarize experience from skill runs
- need to audit, govern, organize, or slim down skill-related files
- need to periodically review skill-related operational residue

### Optional secondary triggers

The skill may be attached as a secondary governance pass during:

- skill creation
- skill upgrade
- skill retrospective or review

This secondary trigger is optional and must not become a default behavior.

### Explicit non-triggers

The skill should not trigger for:

- creating a new skill by itself
- editing a `SKILL.md` file by itself
- installing or finding skills by itself
- generic project cleanup unrelated to skills
- any request that does not explicitly imply governance, organization, review, or experience extraction in a skills context

## Recommended Skill Name

`skill-governance`

Rationale:

- broad enough to cover audit, extraction, profiling, and controlled cleanup
- narrower and safer than `skills-manager`
- more accurate than a cleanup-only name

## Core Modes

The skill supports four request classes.

### 1. `audit-only`

Use when the user wants inspection without action.

Outputs:

- file classification results
- risk list
- experience extraction candidates
- draft skill profiles

### 2. `extract-and-profile`

Use when the user prioritizes knowledge consolidation.

Outputs:

- extracted experience records
- updated skill profiles
- governance summary

No deletion should happen in this mode.

### 3. `governed-cleanup`

Use when the user explicitly wants to keep the skills workspace lean.

Outputs:

- experience extraction results
- updated skill profiles
- cleanup and archive actions
- governance report

Only low-risk runtime artifacts may be auto-deleted.

### 4. `review-hook`

Use as an optional secondary pass during skill creation, upgrade, or retrospective workflows.

Outputs:

- compact governance findings relevant to the current skill work

This mode must remain scoped and must not expand into full repository cleanup by default.

## File Classification Model

Each scanned file must be assigned to one of five categories.

### `knowledge_asset`

Examples:

- daily summaries
- experience notes
- reusable operational insights
- long-term retrospectives

Policy:

- never auto-delete
- preserve by default
- eligible for extraction into the global knowledge layer

### `skill_context`

Examples:

- `SKILL.md`
- essential references
- key scripts
- required assets

Policy:

- never auto-delete
- may receive profile or redundancy hints only

### `operational_log`

Examples:

- execution logs
- debugging output
- temporary review reports
- intermediate summaries not designated as durable knowledge

Policy:

- inspect for reusable experience first
- then archive or mark for cleanup according to retention policy

### `runtime_artifact`

Examples:

- temporary cache files
- session intermediates
- lock remnants
- download staging files
- transient runtime residue

Policy:

- may be auto-deleted only if matched by explicit low-risk rules

### `uncertain`

Examples:

- files whose value cannot be safely inferred

Policy:

- never auto-delete
- require human review or explicit user confirmation path

## Daily Summary Protection Rule

Daily summaries are treated as knowledge assets.

A file should be recognized as a daily summary through combined signals. The recommended rule is: classify as daily summary only when at least two of the following conditions are true:

- it is in a designated summary directory
- it matches a summary naming pattern
- it contains expected summary markers in file content

This minimizes accidental deletion caused by filename-only heuristics.

## Workflow

1. Confirm the governance scope.
2. Classify the request into one of the four modes.
3. Scan all files related to skill execution.
4. Classify files into the five governance categories.
5. Extract reusable experience from eligible files.
6. Consolidate extracted experience into the knowledge layer.
7. Update skill profiles.
8. Apply governed cleanup only if the mode allows it.
9. Produce a final governance report with residual risks.

## Knowledge Outputs

The system should produce three output layers.

### 1. Experience records

This is the primary knowledge asset.

Each record should capture:

- title
- related skill
- source files
- trigger context
- reusable conclusion or rule
- confidence level
- whether the insight has been linked back to the skill

### 2. Skill profiles

Each skill gets a lightweight governance profile.

Recommended fields:

- `skill_name`
- `primary_purpose`
- `status`
- `last_activity_at`
- `knowledge_assets_count`
- `operational_logs_count`
- `runtime_artifacts_count`
- `uncertain_files_count`
- `recent_experience_refs`
- `cleanup_pressure`
- `action_hint`

This profile is a governance view, not user-facing documentation.

### 3. Digest reports

Digest reports summarize a governance pass or time period.

They should describe:

- experience extracted
- profile changes
- archive actions
- cleanup actions
- unresolved uncertainty

Digest reports are summaries, not the primary storage for knowledge.

## Knowledge Topology

Recommended structure:

- `knowledge/experiences/`
- `knowledge/profiles/`
- `knowledge/digests/`

Experience records are the primary durable asset.
Profiles are the operational layer.
Digests are periodic summaries.

## Write-Back Strategy

Follow a dual-layer model.

### Global layer

Store detailed experience records in the shared knowledge layer.

### Local skill layer

Write back only compact insight summaries near the relevant skill, such as:

- `memory.md`
- `insights.md`
- `operational-notes.md`

Do not inflate `SKILL.md` with detailed operational history. If local reference is needed, `SKILL.md` should point to a sidecar file rather than duplicate the content.

## Resource Design

Following skill design best practices, keep `SKILL.md` short and route-oriented. Put details into references and repeated operations into scripts.

### Recommended files

- `SKILL.md`
- `references/classification-rules.md`
- `references/knowledge-extraction.md`
- `references/profile-schema.md`
- `references/retention-policy.md`
- `scripts/scan_skill_files.py`
- `scripts/classify_files.py`
- `scripts/build_skill_profiles.py`
- `scripts/generate_digest.py`
- `scripts/cleanup_runtime_artifacts.py`
- `agents/openai.yaml`

### Why this split

- classification logic is too detailed for `SKILL.md`
- knowledge extraction criteria are long-lived and should be reusable
- profile logic is structured and benefits from schema documentation
- retention and deletion policy must be readable but isolated
- scanning, classification, profile generation, digest creation, and cleanup are repeated and deterministic enough to script

## Recommended `SKILL.md` Shape

The final skill should use a compact router-style structure:

- frontmatter with strong trigger language
- Goal
- Workflow
- Decision Tree
- Constraints
- Validation
- Resources

The `SKILL.md` must not become an encyclopedia.

## Constraints

The following rules are non-negotiable:

- never delete unclassified files
- never auto-delete `knowledge_asset`
- never auto-delete `skill_context`
- protect daily summaries through combined-signal classification
- perform experience extraction before cleanup
- only low-risk `runtime_artifact` files may be auto-deleted
- medium and high-risk files may only be archived or surfaced for review
- do not trigger outside explicit skills governance contexts

## Success Criteria

The skill is successful when it can do all of the following reliably:

- preserve knowledge assets, especially daily summaries
- extract reusable experience from operational traces
- maintain lightweight governance profiles for skills
- keep low-risk runtime residue under control
- remain conservative when file value is uncertain
- keep its own `SKILL.md` short and easy to route

## Risks And Mitigations

### Risk 1: knowledge asset misclassification

Impact:

- loss of valuable experience

Mitigation:

- combined-signal detection for daily summaries
- conservative defaults
- uncertainty bucket for ambiguous files

### Risk 2: skill boundary expansion

Impact:

- accidental triggering on unrelated requests

Mitigation:

- strong frontmatter
- explicit non-trigger examples
- narrow route-oriented scope

### Risk 3: `SKILL.md` bloat

Impact:

- poor routing
- increased context load

Mitigation:

- move detailed logic into `references/`
- keep only workflow and decision points in `SKILL.md`

### Risk 4: aggressive cleanup behavior

Impact:

- deletion of files with hidden value

Mitigation:

- only auto-delete explicit low-risk runtime artifacts
- archive or flag everything else
- validate cleanup results against policy

## Validation Standard

At minimum, validate:

- frontmatter exists and accurately reflects trigger boundaries
- `SKILL.md` is compact and unambiguous
- rule-heavy details are moved to references
- cleanup logic cannot act outside the approved file classes
- at least one realistic path exists for each of these scenarios:
  - audit without cleanup
  - extraction and profiling without deletion
  - governed cleanup with low-risk deletions only
  - review-hook during skill upgrade or retrospective
- `agents/openai.yaml` remains aligned with the skill

## Recommended Realistic Usage Paths

### Path A: extract-and-profile

Scenario:

- the skills workspace has many reports and logs, and the user wants to preserve useful experience first

Expected behavior:

- extract experience
- update profiles
- produce digest
- no deletion

### Path B: governed-cleanup

Scenario:

- the user wants the skills area to stay lean and explicitly allows controlled cleanup

Expected behavior:

- extract experience first
- classify files
- auto-delete only approved runtime artifacts
- archive or surface everything else

### Path C: review-hook

Scenario:

- the user is upgrading a skill and wants a governance pass attached to that work

Expected behavior:

- run a scoped governance pass relevant to the current skill
- avoid expanding into repo-wide cleanup unless explicitly asked

## Recommendation

Proceed with `skill-governance` as a focused governance skill with a short router-style `SKILL.md`, references for detailed policy, and scripts for repeated file operations. This is the strongest fit for the approved priorities:

1. knowledge extraction
2. risk control
3. workspace hygiene
4. periodic governance support
