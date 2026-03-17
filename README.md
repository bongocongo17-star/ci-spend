# ci-spend 💰

> GitHub Actions cost auditor — see exactly what each workflow, job, and PR costs you.

[![npm](https://img.shields.io/npm/v/ci-spend)](https://www.npmjs.com/package/ci-spend)
[![GitHub Marketplace](https://img.shields.io/badge/GitHub%20Marketplace-ci--spend-blue?logo=github)](https://github.com/marketplace/actions/ci-spend)

Tired of surprise GitHub Actions bills? `ci-spend` breaks down your CI costs per workflow, per job, and per PR — so you know exactly where your money is going.

## Features

- 📊 **Per-workflow cost breakdown** — ranked by most expensive
- 💬 **PR comments** — automatically comments CI cost delta on every pull request
- 🚨 **Budget gates** — fail the build if your CI spend exceeds a threshold
- ⚡ **Zero config** — one line in your workflow YAML
- 🔒 **No data sent anywhere** — talks directly to GitHub API

## Quick Start

### As a CLI

```bash
npx ci-spend myorg/myrepo --token ghp_xxx
```

Or with a budget threshold (exits with code 1 if exceeded):

```bash
npx ci-spend myorg/myrepo --budget 50
```

### As a GitHub Action

Add to any workflow:

```yaml
- name: Audit CI spend
  uses: bongocongo17-star/ci-spend@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    budget: '50'  # optional: fail if estimated monthly spend > $50
```

Full PR comment example:

```yaml
name: CI Spend Audit

on:
  pull_request:
  schedule:
    - cron: '0 9 * * 1'  # Every Monday at 9am

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: bongocongo17-star/ci-spend@v1
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          post-comment: 'true'
          budget: '100'
```

## CLI Options

```
ci-spend <owner/repo> [options]

Options:
  --token <token>   GitHub token (or set GITHUB_TOKEN env var)
  --limit <n>       Number of recent runs to analyze (default: 50)
  --budget <usd>    Warn/fail if estimated cost exceeds this amount
  --json            Output raw JSON
  --help            Show help
```

## Pricing Model

`ci-spend` uses GitHub's 2026 pricing:

| Runner | Per-minute rate |
|--------|----------------|
| Linux 2-core | $0.008 |
| Linux 4-core | $0.016 |
| Windows 2-core | $0.016 |
| macOS | $0.080 |
| Control-plane (per job) | $0.002 |

> These are estimates. Actual billing depends on your plan, free minute quota, and runner configuration.

## Action Outputs

| Output | Description |
|--------|-------------|
| `total-cost` | Total estimated cost in USD |
| `total-minutes` | Total minutes consumed |
| `over-budget` | `true` if budget was exceeded |

## Contributing

PRs welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT © [bongocongo17-star](https://github.com/bongocongo17-star)

---

*If this saved you money, consider [sponsoring](https://github.com/sponsors/bongocongo17-star) ☕*
