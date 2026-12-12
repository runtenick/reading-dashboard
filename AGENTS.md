# Reading Stack

## Scope and design

- Use the [file map](docs/handoff.md#where-to-work) for the part of the app you are changing. For layout or motion changes, follow the [approved blueprint](docs/visual-direction.md) and compare the 22-book scenario on phone and desktop. Preserve its navigation, live measurements and motion unless Nico requests a change.
- Use the existing browser storage and sample books for design work. Leave authentication, user accounts, databases, and backend work out of scope until Nico explicitly reopens them.
- Deliver one small, runnable change at a time. Leave unrelated code alone.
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

## GitHub workflow

- Work on one issue at a time. Before exploring a fresh checkout, fetch `origin` and verify the starting revision. Reuse the issue's active branch or PR for feedback; otherwise branch from `origin/main`. Read the instructions at the working revision before editing. Preserve existing work.
- Run `npm run check`. Commit and push the changes, including assets. Verify the remote branch tip and open or update one PR into `main`. Do not merge before Nico tests and approves it.
- Publish the exact PR head for phone review. In a temporary build checkout, keep the existing preview storage key `reading-dashboard.preview.pr5.v1` in `web/stack.mjs`, then run `npm run build` so cache-busting hashes include that key. Do not commit the preview key to the feature branch or write to the real stack.
- Replace only `preview/` on the existing `gh-pages` branch with the resulting `dist/`. Preserve everything outside `preview/`. Do not create a separate deployment branch or URL per issue. Check that [the live preview](https://runtenick.github.io/reading-dashboard/preview/) serves the new build before sending Nico the PR and that same URL.
- Iterate on the same PR and replace the preview with the updated build. Nico merges the PR when satisfied. After merge, remove only the merged feature branch if its tip still matches the merged PR head and no open PR uses it. Keep `main` and `gh-pages`.

## Handoff prompts

For a new session, give Nico one short, copyable prompt. Name the repo and verified branch, the desired outcome and how to tell it works. Point to the relevant spec and visual reference instead of repeating them. Mention unfinished work or constraints only when they affect the next decision. Leave implementation choices to the agent.

See OpenAI's [Codex prompting guide](https://github.com/openai/openai-cookbook/blob/main/examples/gpt-5/codex_prompting_guide.ipynb) and [development workflow guidance](https://github.com/openai/openai-cookbook/blob/main/examples/codex/iterating-development-workflows-with-codex.md).
