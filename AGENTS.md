# Project agent guidance

## Architecture-aware code changes

For cross-file architecture questions, shared-module changes, refactors, or impact analysis, use the repository-scoped Graphify skill at `.agents/skills/graphify/SKILL.md` when the skill is available to the active coding agent.

- If `graphify-out/graph.json` exists, query it before broad source exploration; use the graph to locate candidate files/callers, then verify every important claim in the source.
- If no graph exists, do not build one for a trivial one-file lookup. Build it with `graphify .` when the task requires multi-hop dependencies, subsystem boundaries, or broad impact analysis.
- Use `graphify . --update` when an existing graph needs refreshing after meaningful code changes.
- Treat `INFERRED` edges as hypotheses, not confirmed behavior.
- Never make code changes solely from graph output.

## Project verification

After a module split/refactor, inspect all imports/exports and callers. Run the relevant checks, normally `npm run lint`, `npm test`, and `npm run build`. For permission, organizational-scope, scoring-lock, and scoring-calculation changes, verify both frontend and backend paths and run/add regression tests.

Graphify is development tooling only. Do not add it to application dependencies, Tauri runtime, production bundles, or LAN deployment requirements.
