const { getWorkflowRuns, getRunJobs, parseRunnerOS, parseRunnerCores } = require('./github');
const { calcJobCost } = require('./pricing');

async function analyzeRepo(owner, repo, token, options = {}) {
  const { limit = 50, budget = null } = options;

  const runs = await getWorkflowRuns(owner, repo, token, limit);
  if (!runs.length) {
    return { owner, repo, workflows: [], totalCost: 0, totalMinutes: 0, runs: 0, overBudget: false, budget };
  }

  const workflowStats = {};
  let totalCost = 0;
  let totalMinutes = 0;

  for (const run of runs) {
    const wfName = run.name || run.path || 'unknown';
    if (!workflowStats[wfName]) {
      workflowStats[wfName] = { runs: 0, totalCost: 0, totalMinutes: 0, jobs: 0 };
    }

    const jobs = await getRunJobs(owner, repo, run.id, token);
    let runCost = 0;
    let runMinutes = 0;

    for (const job of jobs) {
      if (!job.started_at || !job.completed_at) continue;
      const durationMs = new Date(job.completed_at) - new Date(job.started_at);
      const os = parseRunnerOS(job.labels || []);
      const cores = parseRunnerCores(job.labels || []);
      const cost = calcJobCost(durationMs, os, cores);

      runCost += cost.totalCost;
      runMinutes += cost.minutes;
      workflowStats[wfName].jobs++;
    }

    workflowStats[wfName].runs++;
    workflowStats[wfName].totalCost += runCost;
    workflowStats[wfName].totalMinutes += runMinutes;
    totalCost += runCost;
    totalMinutes += runMinutes;
  }

  // Sort by cost descending
  const sorted = Object.entries(workflowStats)
    .sort(([, a], [, b]) => b.totalCost - a.totalCost)
    .map(([name, stats]) => ({ name, ...stats }));

  const overBudget = budget !== null && totalCost > budget;

  return {
    owner,
    repo,
    workflows: sorted,
    totalCost,
    totalMinutes,
    runs: runs.length,
    overBudget,
    budget,
  };
}

module.exports = { analyzeRepo };
