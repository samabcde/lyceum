# Lyceum

A calm, local-first workspace for thinking through important problems.

Lyceum guides a problem from framing to investigation, decision, and action. Each step is a toolbox: add, remove, and switch between methods while keeping each method's notes in the case.

## Run locally

Requires [Bun](https://bun.sh/).

```sh
export PATH="$HOME/.bun/bin:$PATH"
bun install
bun run dev
```

Open the local URL printed by Vite. Your active case is saved in browser local storage; it is not sent to a server.

## Build

```sh
bun run build
```

Run the model tests with `bun test`.

## Current scope

- Guided Frame, Investigate, Decide, and Act stages
- Frame: problem gap and 5W2H, or SCQH
- Investigate: evidence and hypotheses, MECE issue tree, or causality check
- Decide: weighted decision matrix, pros and cons, impact/effort, or impact/probability
- Act: action plan, RACI ownership, or constraints prompt
- Add or remove methods independently in each stage; notes remain saved in the case
- Browser-local autosave and Markdown export of selected methods

This is an early prototype. Scores are decision aids, not objective recommendations.
