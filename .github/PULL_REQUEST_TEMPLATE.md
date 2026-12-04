## What does this change?

<!-- A short description of the change and why it's needed. Link the issue if there is one: "Closes #123". -->

## How did you test it?

<!-- See "Testing your change" in CONTRIBUTING.md. -->

- [ ] Ran `npm run dev` and compared 2–3 real sites (Mobile and Desktop)
- [ ] Checked the page on a narrow (phone-sized) window, if the UI changed
- [ ] `curl http://localhost:5050/.env` still returns `404`, if the server changed

## Checklist

- [ ] No new dependencies or build step (or discussed in an issue first)
- [ ] `CATEGORIES` in `api/psi.js` and `CATS` in `index.html` still match, if categories changed
- [ ] Docs updated (`README.md`, `docs/DEPLOYMENT.md`), if behavior or configuration changed
- [ ] Added a line under **[Unreleased]** in `CHANGELOG.md`
- [ ] Screenshots in `docs/images/` updated, if the UI changed visibly
