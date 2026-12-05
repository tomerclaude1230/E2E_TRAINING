# E2E QA // ACO & AI Fabric Study Hub: project rules

Static study site: `index.html`, `styles.css`, `app.js`, `data.js`. No build step, no frameworks.

## Git rules
- Never run `git commit`, `git push`, or create or change a branch without asking the user first.
- Make file edits freely, but leave changes uncommitted and tell the user what changed.
- Wait for an explicit "commit" or "push" before doing either, even if an earlier request covered similar work.
- Never commit secrets, tokens, passwords, or real hostnames, IPs, or customer data.

## Content rules
- Use generic placeholders only, such as `<leaf-1>`, `<token>`, `<db-name>`.
- Keep overview and E2E dots to 12 words or fewer. Keep each definition to one line.
- Mark uncertain facts with `[verify]` in the text so they render as "verify with DEV team".
- Add internal DriveNets/ACO sources to the `sources` arrays only when the user provides them.

## Quality checks before reporting done
- Click through every tab and confirm all sections render.
- Confirm no console errors and that search, checklists, and notes still work.
- Check the layout at 1280px and 390px.
