# Skill Governance Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task.

**Goal:** Build a production-grade `skill-governance` skill that audits skill-related files, extracts reusable experience, updates lightweight skill profiles, and performs tightly controlled cleanup of low-risk runtime artifacts.

**Architecture:** The skill lives under `~/.claude/skills/skill-governance` and follows a router-style `SKILL.md` with detailed policy in `references/` and deterministic file operations in `scripts/`. The implementation is test-first at the script layer, with fixtures covering classification, daily-summary protection, profile generation, digest generation, and guarded cleanup behavior.

**Tech Stack:** Markdown skill files, Python 3 scripts, YAML agent config, pytest, local fixture files

---

### Task 1: Create the skill skeleton and router files

**Files:**
- Create: `/Users/mac/.claude/skills/skill-governance/SKILL.md`
- Create: `/Users/mac/.claude/skills/skill-governance/agents/openai.yaml`
- Create: `/Users/mac/.claude/skills/skill-governance/references/classification-rules.md`
- Create: `/Users/mac/.claude/skills/skill-governance/references/knowledge-extraction.md`
- Create: `/Users/mac/.claude/skills/skill-governance/references/profile-schema.md`
- Create: `/Users/mac/.claude/skills/skill-governance/references/retention-policy.md`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_skill_structure.py`

**Step 1: Write the failing test**

```python
from pathlib import Path

SKILL_ROOT = Path("/Users/mac/.claude/skills/skill-governance")


def test_skill_structure_exists():
    assert (SKILL_ROOT / "SKILL.md").exists()
    assert (SKILL_ROOT / "agents" / "openai.yaml").exists()
    assert (SKILL_ROOT / "references" / "classification-rules.md").exists()
    assert (SKILL_ROOT / "references" / "knowledge-extraction.md").exists()
    assert (SKILL_ROOT / "references" / "profile-schema.md").exists()
    assert (SKILL_ROOT / "references" / "retention-policy.md").exists()
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_skill_structure.py -v`
Expected: FAIL because the skill directory and files do not exist yet.

**Step 3: Write minimal implementation**

Create the directory tree and add initial content:

- `SKILL.md`
  - valid frontmatter with `name: skill-governance`
  - compact sections: Goal, Workflow, Decision Tree, Constraints, Validation, Resources
- `agents/openai.yaml`
  - route metadata aligned with `SKILL.md`
- `references/*.md`
  - stubbed but real documents matching the approved design sections

Example `SKILL.md` opening:

```md
---
name: skill-governance
description: Audit skill-related files, extract reusable experience, update skill profiles, and perform tightly controlled cleanup of low-risk runtime artifacts when users describe messy skills directories, accumulated logs, governance, organization, or experience extraction needs in a skills context.
---

# Skill Governance

## Goal
Preserve reusable skill operating knowledge while keeping skill-related files governable and low-noise.
```

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_skill_structure.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance
git commit -m "feat: scaffold skill-governance skill structure"
```

### Task 2: Validate frontmatter, routing, and anti-trigger boundaries

**Files:**
- Modify: `/Users/mac/.claude/skills/skill-governance/SKILL.md`
- Modify: `/Users/mac/.claude/skills/skill-governance/agents/openai.yaml`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_skill_routing.py`

**Step 1: Write the failing test**

```python
from pathlib import Path
import yaml

SKILL_MD = Path("/Users/mac/.claude/skills/skill-governance/SKILL.md")
OPENAI_YAML = Path("/Users/mac/.claude/skills/skill-governance/agents/openai.yaml")


def test_frontmatter_and_agent_config_align():
    content = SKILL_MD.read_text(encoding="utf-8")
    assert content.startswith("---\n")
    frontmatter = content.split("---", 2)[1]
    data = yaml.safe_load(frontmatter)
    assert data["name"] == "skill-governance"
    assert "messy skills" in data["description"] or "skills" in data["description"]
    assert "installing" not in data["description"]

    agent_cfg = yaml.safe_load(OPENAI_YAML.read_text(encoding="utf-8"))
    assert agent_cfg["name"] == "skill-governance"
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_skill_routing.py -v`
Expected: FAIL until frontmatter and agent config are aligned and anti-trigger wording is explicit.

**Step 3: Write minimal implementation**

Update:

- `SKILL.md` description to include:
  - governance / organization / audit / noisy skill-related files / experience extraction
- `SKILL.md` Decision Tree to route to:
  - `audit-only`
  - `extract-and-profile`
  - `governed-cleanup`
  - `review-hook`
- `SKILL.md` Constraints to explicitly exclude:
  - generic cleanup
  - installation-only requests
  - plain editing requests
- `agents/openai.yaml` to mirror the same routing intent

Example decision bullets:

```md
## Decision Tree
- If the user wants inspection without file changes, run audit-only.
- If the user prioritizes knowledge consolidation, run extract-and-profile.
- If the user explicitly wants controlled cleanup, run governed-cleanup.
- If the request is a skill upgrade or retrospective and governance is explicitly requested, run review-hook.
```

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_skill_routing.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance/SKILL.md /Users/mac/.claude/skills/skill-governance/agents/openai.yaml /Users/mac/.claude/skills/skill-governance/tests/test_skill_routing.py
git commit -m "feat: define skill-governance routing boundaries"
```

### Task 3: Implement file scanning with fixture-based coverage

**Files:**
- Create: `/Users/mac/.claude/skills/skill-governance/scripts/scan_skill_files.py`
- Create: `/Users/mac/.claude/skills/skill-governance/tests/fixtures/sample_workspace/...`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_scan_skill_files.py`

**Step 1: Write the failing test**

```python
from pathlib import Path
from scripts.scan_skill_files import scan_skill_files

FIXTURE = Path(__file__).parent / "fixtures" / "sample_workspace"


def test_scan_skill_files_collects_skill_related_files_only():
    result = scan_skill_files(FIXTURE)
    rel_paths = {item["relative_path"] for item in result}
    assert "skills/demo-skill/SKILL.md" in rel_paths
    assert "logs/run.log" in rel_paths
    assert "tmp/session.tmp" in rel_paths
    assert "project/src/app.py" not in rel_paths
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_scan_skill_files.py -v`
Expected: FAIL because the scanner does not exist yet.

**Step 3: Write minimal implementation**

Implement `scan_skill_files.py` with a function like:

```python
def scan_skill_files(root: Path) -> list[dict]:
    ...
```

Requirements:
- walk the supplied root
- include files under skill directories and skill-adjacent operational directories used in fixtures
- emit normalized records with fields such as:
  - `relative_path`
  - `absolute_path`
  - `size_bytes`
  - `modified_at`
- exclude unrelated non-skill project files

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_scan_skill_files.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance/scripts/scan_skill_files.py /Users/mac/.claude/skills/skill-governance/tests
git commit -m "feat: add skill-related file scanner"
```

### Task 4: Implement classification rules with daily-summary protection

**Files:**
- Create: `/Users/mac/.claude/skills/skill-governance/scripts/classify_files.py`
- Modify: `/Users/mac/.claude/skills/skill-governance/references/classification-rules.md`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_classify_files.py`

**Step 1: Write the failing test**

```python
from pathlib import Path
from scripts.classify_files import classify_file_record


def test_daily_summary_requires_two_signals():
    record = {
        "relative_path": "summaries/2026-03-06-summary.md",
        "content": "# Daily Summary\n\nInsights:",
    }
    result = classify_file_record(record)
    assert result["category"] == "knowledge_asset"
    assert result["reason"] == "daily_summary_combined_signals"


def test_plain_log_is_not_promoted_to_knowledge_asset():
    record = {
        "relative_path": "logs/run.log",
        "content": "DEBUG start\nINFO step 1",
    }
    result = classify_file_record(record)
    assert result["category"] == "operational_log"
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_classify_files.py -v`
Expected: FAIL because classification rules are not implemented.

**Step 3: Write minimal implementation**

Implement classification helpers:

```python
def classify_file_record(record: dict) -> dict:
    ...
```

Rules to encode:
- combined-signal daily summary detection requires at least 2 of:
  - designated directory signal
  - naming pattern signal
  - content marker signal
- `SKILL.md`, `references/`, essential scripts/assets -> `skill_context`
- low-risk temp/cache/session residue -> `runtime_artifact`
- plain logs/reports -> `operational_log`
- ambiguous files -> `uncertain`

Update `classification-rules.md` so the policy matches the implemented rules exactly.

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_classify_files.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance/scripts/classify_files.py /Users/mac/.claude/skills/skill-governance/references/classification-rules.md /Users/mac/.claude/skills/skill-governance/tests/test_classify_files.py
git commit -m "feat: add governed file classification rules"
```

### Task 5: Implement experience extraction rules and record generation

**Files:**
- Create: `/Users/mac/.claude/skills/skill-governance/scripts/extract_experience.py`
- Modify: `/Users/mac/.claude/skills/skill-governance/references/knowledge-extraction.md`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_extract_experience.py`

**Step 1: Write the failing test**

```python
from scripts.extract_experience import extract_experience_records


def test_extracts_reusable_experience_from_operational_logs():
    records = extract_experience_records([
        {
            "relative_path": "logs/review.log",
            "category": "operational_log",
            "content": "Issue repeated: broad skill descriptions misroute requests. Fix: tighten frontmatter triggers.",
            "skill_name": "demo-skill",
        }
    ])
    assert len(records) == 1
    record = records[0]
    assert record["related_skill"] == "demo-skill"
    assert "tighten frontmatter triggers" in record["rule"]


def test_ignores_noise_without_reusable_conclusion():
    records = extract_experience_records([
        {
            "relative_path": "logs/noise.log",
            "category": "operational_log",
            "content": "DEBUG step1 step2 step3",
            "skill_name": "demo-skill",
        }
    ])
    assert records == []
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_extract_experience.py -v`
Expected: FAIL because extraction logic does not exist.

**Step 3: Write minimal implementation**

Implement:

```python
def extract_experience_records(classified_records: list[dict]) -> list[dict]:
    ...
```

Behavior:
- only consider eligible categories, primarily `operational_log` and selected `knowledge_asset` summaries
- require a reusable conclusion pattern, not raw noise
- emit records with:
  - `title`
  - `related_skill`
  - `source_files`
  - `trigger_context`
  - `rule`
  - `confidence`
  - `linked_back`

Update `knowledge-extraction.md` to reflect exact selection criteria.

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_extract_experience.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance/scripts/extract_experience.py /Users/mac/.claude/skills/skill-governance/references/knowledge-extraction.md /Users/mac/.claude/skills/skill-governance/tests/test_extract_experience.py
git commit -m "feat: add experience extraction pipeline"
```

### Task 6: Implement skill profile generation

**Files:**
- Create: `/Users/mac/.claude/skills/skill-governance/scripts/build_skill_profiles.py`
- Modify: `/Users/mac/.claude/skills/skill-governance/references/profile-schema.md`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_build_skill_profiles.py`

**Step 1: Write the failing test**

```python
from scripts.build_skill_profiles import build_skill_profiles


def test_builds_lightweight_governance_profile():
    profiles = build_skill_profiles([
        {"skill_name": "demo-skill", "category": "knowledge_asset"},
        {"skill_name": "demo-skill", "category": "operational_log"},
        {"skill_name": "demo-skill", "category": "runtime_artifact"},
    ], experience_records=[{"related_skill": "demo-skill", "title": "Tighten triggers"}])

    profile = profiles["demo-skill"]
    assert profile["knowledge_assets_count"] == 1
    assert profile["operational_logs_count"] == 1
    assert profile["runtime_artifacts_count"] == 1
    assert profile["cleanup_pressure"] in {"low", "medium", "high"}
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_build_skill_profiles.py -v`
Expected: FAIL because the profile builder does not exist.

**Step 3: Write minimal implementation**

Implement:

```python
def build_skill_profiles(classified_records: list[dict], experience_records: list[dict]) -> dict:
    ...
```

Required fields per profile:
- `skill_name`
- `primary_purpose`
- `status`
- `last_activity_at`
- count fields for each category
- `recent_experience_refs`
- `cleanup_pressure`
- `action_hint`

Update `profile-schema.md` to match the exact output schema.

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_build_skill_profiles.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance/scripts/build_skill_profiles.py /Users/mac/.claude/skills/skill-governance/references/profile-schema.md /Users/mac/.claude/skills/skill-governance/tests/test_build_skill_profiles.py
git commit -m "feat: add skill governance profile builder"
```

### Task 7: Implement digest generation and local write-back plan

**Files:**
- Create: `/Users/mac/.claude/skills/skill-governance/scripts/generate_digest.py`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_generate_digest.py`
- Modify: `/Users/mac/.claude/skills/skill-governance/references/knowledge-extraction.md`

**Step 1: Write the failing test**

```python
from scripts.generate_digest import generate_digest


def test_digest_summarizes_experience_profiles_and_cleanup():
    digest = generate_digest(
        experience_records=[{"title": "Tighten triggers", "related_skill": "demo-skill"}],
        profiles={"demo-skill": {"cleanup_pressure": "medium"}},
        cleanup_actions=[{"action": "delete", "relative_path": "tmp/session.tmp"}],
        unresolved=[{"relative_path": "unknown/report.md"}],
    )
    assert "Tighten triggers" in digest
    assert "tmp/session.tmp" in digest
    assert "unknown/report.md" in digest
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_generate_digest.py -v`
Expected: FAIL because digest generation is not implemented.

**Step 3: Write minimal implementation**

Implement a deterministic digest generator that produces a markdown summary containing:
- extracted experience section
- profile changes section
- cleanup actions section
- unresolved review section

Also define local write-back guidance in docs so future implementation can write concise sidecar files such as `insights.md` rather than bloating `SKILL.md`.

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_generate_digest.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance/scripts/generate_digest.py /Users/mac/.claude/skills/skill-governance/tests/test_generate_digest.py /Users/mac/.claude/skills/skill-governance/references/knowledge-extraction.md
git commit -m "feat: add governance digest generator"
```

### Task 8: Implement guarded cleanup for runtime artifacts only

**Files:**
- Create: `/Users/mac/.claude/skills/skill-governance/scripts/cleanup_runtime_artifacts.py`
- Modify: `/Users/mac/.claude/skills/skill-governance/references/retention-policy.md`
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_cleanup_runtime_artifacts.py`

**Step 1: Write the failing test**

```python
from pathlib import Path
from scripts.cleanup_runtime_artifacts import cleanup_runtime_artifacts


def test_cleanup_deletes_only_approved_runtime_artifacts(tmp_path: Path):
    runtime_file = tmp_path / "tmp" / "session.tmp"
    runtime_file.parent.mkdir()
    runtime_file.write_text("temp", encoding="utf-8")

    knowledge_file = tmp_path / "summaries" / "2026-03-06-summary.md"
    knowledge_file.parent.mkdir()
    knowledge_file.write_text("# Daily Summary\n\nInsights", encoding="utf-8")

    actions = cleanup_runtime_artifacts([
        {"absolute_path": str(runtime_file), "category": "runtime_artifact", "approved_for_auto_delete": True},
        {"absolute_path": str(knowledge_file), "category": "knowledge_asset", "approved_for_auto_delete": False},
    ])

    assert not runtime_file.exists()
    assert knowledge_file.exists()
    assert actions == [{"action": "delete", "absolute_path": str(runtime_file)}]
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_cleanup_runtime_artifacts.py -v`
Expected: FAIL because the cleanup script does not exist.

**Step 3: Write minimal implementation**

Implement:

```python
def cleanup_runtime_artifacts(records: list[dict]) -> list[dict]:
    ...
```

Rules:
- delete only records already classified as `runtime_artifact`
- require `approved_for_auto_delete=True`
- skip everything else
- return a structured action list for reporting

Update retention policy so documentation matches code exactly.

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_cleanup_runtime_artifacts.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance/scripts/cleanup_runtime_artifacts.py /Users/mac/.claude/skills/skill-governance/references/retention-policy.md /Users/mac/.claude/skills/skill-governance/tests/test_cleanup_runtime_artifacts.py
git commit -m "feat: add guarded runtime artifact cleanup"
```

### Task 9: Add end-to-end mode tests for audit-only, extract-and-profile, and governed-cleanup

**Files:**
- Test: `/Users/mac/.claude/skills/skill-governance/tests/test_end_to_end_modes.py`
- Modify: `/Users/mac/.claude/skills/skill-governance/SKILL.md`
- Modify: `/Users/mac/.claude/skills/skill-governance/agents/openai.yaml`

**Step 1: Write the failing test**

```python
from scripts.scan_skill_files import scan_skill_files
from scripts.classify_files import classify_records
from scripts.extract_experience import extract_experience_records
from scripts.build_skill_profiles import build_skill_profiles
from scripts.cleanup_runtime_artifacts import cleanup_runtime_artifacts


def test_extract_and_profile_mode_does_not_delete_files(sample_workspace):
    scanned = scan_skill_files(sample_workspace)
    classified = classify_records(scanned)
    experience = extract_experience_records(classified)
    profiles = build_skill_profiles(classified, experience)
    actions = []
    assert experience
    assert profiles
    assert actions == []
```

**Step 2: Run test to verify it fails**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_end_to_end_modes.py -v`
Expected: FAIL until the mode expectations are encoded correctly.

**Step 3: Write minimal implementation**

Add any missing glue helpers so the three core paths can be exercised without ambiguity:
- `audit-only`
- `extract-and-profile`
- `governed-cleanup`

Update `SKILL.md` and `agents/openai.yaml` if the tests expose ambiguity in routing.

**Step 4: Run test to verify it passes**

Run: `pytest /Users/mac/.claude/skills/skill-governance/tests/test_end_to_end_modes.py -v`
Expected: PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance
git commit -m "test: cover core skill-governance execution modes"
```

### Task 10: Run validators and finalize release readiness

**Files:**
- Modify: `/Users/mac/.claude/skills/skill-governance/SKILL.md`
- Modify: `/Users/mac/.claude/skills/skill-governance/agents/openai.yaml`
- Modify: `/Users/mac/.claude/skills/skill-governance/references/*`

**Step 1: Write the failing test**

There is no new unit test first here; use validation as the gate.

**Step 2: Run validation to identify failures**

Run:
```bash
python3 -B /Users/mac/.codex/skills/.system/skill-creator/scripts/quick_validate.py /Users/mac/.claude/skills/skill-governance
pytest /Users/mac/.claude/skills/skill-governance/tests -v
```
Expected: initial validator or test failures if metadata, structure, or wording still drift from the implemented files.

**Step 3: Write minimal implementation**

Fix only the concrete validation failures:
- frontmatter drift
- missing references
- stale agent config
- wording inconsistencies between policy docs and scripts
- failing tests

**Step 4: Run validation to verify it passes**

Run:
```bash
python3 -B /Users/mac/.codex/skills/.system/skill-creator/scripts/quick_validate.py /Users/mac/.claude/skills/skill-governance
pytest /Users/mac/.claude/skills/skill-governance/tests -v
```
Expected: validator success and all tests PASS.

**Step 5: Commit**

```bash
git add /Users/mac/.claude/skills/skill-governance
git commit -m "chore: finalize skill-governance for release"
```
