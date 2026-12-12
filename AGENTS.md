# Reading Dashboard

## Scope and design

- For MVP 0 UI work, start with the [implementation handoff](docs/handoff.md). Focus on how readers see and interact with their books, including layout, motion, and visual feedback. Use the existing browser storage and sample books for design work. Leave authentication, user accounts, databases, and backend work out of scope until Nico explicitly reopens them.
- Deliver one small, runnable change at a time. Leave unrelated code alone.
- When you finish repo changes, commit your work and push it to a named GitHub branch so other sessions can fetch it. Verify the remote commit and share its link. Leave merging to Nico unless he requests it.
- Prefer readable code and small interfaces. Do not add a dependency or abstraction for a hypothetical use case.
- Decide reversible implementation details yourself. Ask Nico when a choice changes the agreed product behavior, risks losing or exposing reading data, or commits him to paid infrastructure.
- Never commit secrets, personal reading exports, or other real user data as test fixtures.

## Tests and verification

- For new behavior or a bug fix, write a focused test through an interface a caller or reader uses. When practical, see it fail for the intended reason before fixing it. Assert the result, not private calls or implementation details.
- Keep checks repeatable. Use fixed dates and time zones for calendar logic and local fixtures for data. Do not rely on the current time or live services in tests.
- With the first feature, add one documented command for lint, tests, build, and type checking if applicable. Run the same command in development and CI. Report what passed and what you could not verify; do not claim a green check you did not run.

## Documentation

- Human-facing writing: always read and apply [Unslop](.agents/skills/unslop/SKILL.md) before finalizing a README, guide, ADR, glossary entry, release note, or other prose intended for Nico or readers. Read the file directly even when the skill is not auto-invoked.
- Agent-facing writing: always read and apply [Writing for agents](.agents/skills/writing-for-agents/SKILL.md) when writing or editing `AGENTS.md`, a skill, or other instructions agents rely on. For documents used by both audiences, apply both without weakening instructions or changing domain meaning.
- Add a term to `GLOSSARY.md` when its agreed meaning affects behavior or prevents a real ambiguity. Record a decision under `docs/adr/` only if it is hard to reverse, involves a real trade-off, and needs its rationale preserved.
- When a change affects a documented behavior, update the doc and the behavior test in the same PR. Keep explanations in the docs and the concrete behavior in the tests.
