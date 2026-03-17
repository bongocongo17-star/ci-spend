#!/usr/bin/env node
'use strict';

const { analyzeRepo } = require('../src/index');

const args = process.argv.slice(2);

if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log(`
ci-spend — GitHub Actions cost auditor

Usage:
  ci-spend <owner/repo> [options]

Options:
  --token <token>    GitHub token (or set GITHUB_TOKEN env var)
  --limit <n>        Number of recent runs to analyze (default: 50)
  --budget <usd>     Warn if total cost exceeds this amount
  --json             Output raw JSON
  --help             Show this help

Examples:
  ci-spend vercel/next.js --token ghp_xxx
  ci-spend myorg/myrepo --budget 20
  GITHUB_TOKEN=ghp_xxx ci-spend myorg/myrepo --limit 100

Notes:
  - Costs are estimates based on GitHub's 2026 pricing
  - Includes the $0.002/job control-plane charge
  - Self-hosted runners are not billed (shown as $0)
`);
  process.exit(0);
}

const repoArg = args.find(a => a.includes('/') && !a.startsWith('-'));
if (!repoArg) {
  console.error('Error: provide a repo in owner/repo format');
  process.exit(1);
}

const [owner, repo] = repoArg.split('/');

let token = process.env.GITHUB_TOKEN;
const tokenIdx = args.indexOf('--token');
if (tokenIdx !== -1) token = args[tokenIdx + 1];

if (!token) {
  console.error('Error: GitHub token required. Use --token or set GITHUB_TOKEN env var.');
  process.exit(1);
}

const limitIdx = args.indexOf('--limit');
const limit = limitIdx !== -1 ? parseInt(args[limitIdx + 1]) : 50;

const budgetIdx = args.indexOf('--budget');
const budget = budgetIdx !== -1 ? parseFloat(args[budgetIdx + 1]) : null;

const jsonOutput = args.includes('--json');

(async () => {
  try {
    if (!jsonOutput) {
      process.stdout.write(`\nAnalyzing ${owner}/${repo} (last ${limit} runs)...\n\n`);
    }

    const result = await analyzeRepo(owner, repo, token, { limit, budget });

    if (jsonOutput) {
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.overBudget ? 1 : 0);
    }

    // Try to load chalk, fall back to plain text
    let chalk;
    try { chalk = (await import('chalk')).default; } catch { chalk = { bold: s => s, red: s => s, yellow: s => s, green: s => s, cyan: s => s, gray: s => s }; }

    console.log(chalk.bold(`📊 ci-spend report: ${owner}/${repo}`));
    console.log(chalk.gray(`Analyzed ${result.runs} runs\n`));

    // Table header
    const col1 = 40, col2 = 8, col3 = 10, col4 = 12;
    console.log(
      chalk.bold('Workflow'.padEnd(col1)) +
      chalk.bold('Runs'.padStart(col2)) +
      chalk.bold('Minutes'.padStart(col3)) +
      chalk.bold('Est. Cost'.padStart(col4))
    );
    console.log('─'.repeat(col1 + col2 + col3 + col4));

    for (const wf of result.workflows) {
      const name = wf.name.length > col1 - 2 ? wf.name.slice(0, col1 - 5) + '...' : wf.name;
      const cost = `$${wf.totalCost.toFixed(4)}`;
      const costColored = wf.totalCost > 5 ? chalk.red(cost) : wf.totalCost > 1 ? chalk.yellow(cost) : chalk.green(cost);
      console.log(
        name.padEnd(col1) +
        String(wf.runs).padStart(col2) +
        String(wf.totalMinutes).padStart(col3) +
        costColored.padStart(col4)
      );
    }

    console.log('─'.repeat(col1 + col2 + col3 + col4));
    const totalCostStr = `$${result.totalCost.toFixed(4)}`;
    console.log(
      chalk.bold('TOTAL'.padEnd(col1)) +
      chalk.bold(String(result.runs).padStart(col2)) +
      chalk.bold(String(result.totalMinutes).padStart(col3)) +
      chalk.bold(totalCostStr.padStart(col4))
    );

    if (result.overBudget) {
      console.log(chalk.red(`\n⚠️  Budget exceeded! $${result.totalCost.toFixed(4)} > $${result.budget} budget`));
    }

    console.log(chalk.gray('\nNote: estimates based on GitHub 2026 pricing. Actual billing may vary.'));
    console.log(chalk.gray('      Includes $0.002/job control-plane charge.\n'));

    process.exit(result.overBudget ? 1 : 0);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
})();
