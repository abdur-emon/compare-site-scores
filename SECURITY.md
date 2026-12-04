# Security policy

## Supported versions

Only the latest version on the `main` branch (the one running at
[compare-site-scores.necessarythings.dev](https://compare-site-scores.necessarythings.dev))
receives security fixes.

## Reporting a vulnerability

**Please don't report security problems in public issues, discussions, or pull requests.**

Report them privately through GitHub instead:

1. Go to the repository's **[Security tab → Report a vulnerability](https://github.com/abdur-emon/compare-site-scores/security/advisories/new)**.
2. Describe the problem, how to reproduce it, and what an attacker could do with it.

You can expect an acknowledgement within a few days. Once the issue is confirmed, a fix is
released as soon as possible, and you'll be credited in the advisory unless you'd rather
stay anonymous.

## What's in scope

For example:

- Ways to read files from the server or bypass the path allowlist
- Ways to obtain the server's PageSpeed Insights API key
- Ways to bypass the per-IP rate limit (when `TRUST_PROXY` is configured correctly)
- Cross-site scripting (XSS) or CSV injection in the results or the CSV export

Not in scope: the scores themselves (they come from Google's PageSpeed Insights), and
problems that need an incorrect deployment, such as a wrong `TRUST_PROXY` value or a
committed `.env`.

## If you self-host

- Keep your API key in the host's environment or an untracked `.env` file, never in Git.
- Restrict the key to the PageSpeed Insights API (and your server's IP, if it's fixed) in
  Google Cloud Console.
- If a key is ever exposed, delete it and create a new one.
