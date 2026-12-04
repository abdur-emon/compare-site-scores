# Contributing

Thanks for your interest in Compare Site Scores! Bug reports, ideas, and pull requests
are all welcome.

## Ways to help

- **Report a bug:** [open a bug report](https://github.com/abdur-emon/compare-site-scores/issues/new?template=bug_report.yml).
  Include the URLs you tested (if they're public), what you expected, and what happened.
- **Suggest a feature:** [open a feature request](https://github.com/abdur-emon/compare-site-scores/issues/new?template=feature_request.yml).
  Explain the problem it solves.
- **Send a pull request:** for anything larger than a small fix, please open an issue
  first so we can agree on the approach before you spend time on it.
- **Security issues:** please don't open a public issue. Follow [SECURITY.md](SECURITY.md).

## Development setup

You need [Node.js 24 LTS](https://nodejs.org) (the pinned version is in `.nvmrc`) and a free
[PageSpeed Insights API key](https://developers.google.com/speed/docs/insights/v5/get-started#APIKey).

```bash
git clone https://github.com/abdur-emon/compare-site-scores.git
cd compare-site-scores
nvm use                                  # optional, picks the version from .nvmrc
echo "PSI_API_KEY=your-key-here" > .env  # never commit .env
npm run dev                              # http://localhost:5050
```

The server reads `.env` only at startup, so restart it after changing the file. Edits to
`index.html` show up on the next page reload.

## Project principles

These keep the project small and easy to self-host. Please keep them in mind:

- **No dependencies and no build step.** The app is `index.html` + `server.mjs` +
  `api/psi.js`, using only Node.js built-ins and browser APIs. A change that adds an npm
  package or a bundler needs a very good reason. Please discuss it in an issue first.
- **The API key stays on the server.** Never send it to the browser or log it.
- **The server serves an allowlist.** Only `/`, `/index.html`, `/api/psi` and `/healthz`
  are served. Don't change it to serve the project folder.
- **Every comparison is a fresh test.** Responses aren't cached on purpose.

## Code conventions

- **Score categories are defined in two places that must match:** `CATEGORIES` in
  `api/psi.js` and `CATS` in `index.html`.
- **Styling uses design tokens.** Colors come from the CSS custom properties on `:root`
  (`--accent`, `--bg`, `--txt`, `--muted`, `--line`, `--good`, `--avg`, `--bad`). Change
  tokens rather than adding new hex values. The design is flat: no drop shadows.
- **Escape untrusted text** before putting it into HTML (`esc()`), and use `csvCell()` for
  CSV output.
- Match the existing style: 2-space indentation, ES modules, small focused functions.
- **Report-link → URL reconstruction is a best guess by design.** The link format is lossy,
  so improvements are welcome, but it can't be made exact.

## Testing your change

There's no automated test suite yet. Before opening a pull request, run the app and check:

- [ ] A comparison of 2–3 real sites completes and shows scores on Mobile and Desktop.
- [ ] An invalid line (e.g. `not a url`) and a `pagespeed.web.dev` report link go through the confirm step.
- [ ] **Download CSV** works.
- [ ] The page looks right on a narrow (phone-sized) window.
- [ ] `curl http://localhost:5050/.env` returns `404`.
- [ ] If you changed the UI, update the screenshots in `docs/images/` if they're now out of date.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep each pull request focused on one change.
3. Update the docs (`README.md`, `docs/DEPLOYMENT.md`) if behavior or configuration changed,
   and add a line under **[Unreleased]** in [CHANGELOG.md](CHANGELOG.md).
4. Write a clear description: what changed, why, and how you tested it.

By contributing, you agree that your contributions are licensed under the project's
[MIT License](LICENSE).
