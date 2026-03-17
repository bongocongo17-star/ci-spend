// GitHub API client — fetches workflow run data
const https = require('https');

function ghRequest(path, token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.github.com',
      path,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'ci-spend/1.0.0',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    };
    https.get(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 400) {
          reject(new Error(`GitHub API ${res.statusCode}: ${data}`));
        } else {
          resolve(JSON.parse(data));
        }
      });
    }).on('error', reject);
  });
}

async function getWorkflowRuns(owner, repo, token, limit = 100) {
  const data = await ghRequest(
    `/repos/${owner}/${repo}/actions/runs?per_page=${limit}&status=completed`,
    token
  );
  return data.workflow_runs || [];
}

async function getRunJobs(owner, repo, runId, token) {
  const data = await ghRequest(
    `/repos/${owner}/${repo}/actions/runs/${runId}/jobs`,
    token
  );
  return data.jobs || [];
}

async function getWorkflows(owner, repo, token) {
  const data = await ghRequest(
    `/repos/${owner}/${repo}/actions/workflows`,
    token
  );
  return data.workflows || [];
}

function parseRunnerOS(labels = []) {
  if (labels.some(l => l.includes('windows'))) return 'windows';
  if (labels.some(l => l.includes('macos') || l.includes('mac-os'))) return 'macos';
  return 'linux';
}

function parseRunnerCores(labels = []) {
  const coreMap = { '4-core': '4-core', '8-core': '8-core', '16-core': '16-core', '32-core': '32-core', '64-core': '64-core' };
  for (const label of labels) {
    if (coreMap[label]) return coreMap[label];
  }
  return '2-core';
}

module.exports = { getWorkflowRuns, getRunJobs, getWorkflows, parseRunnerOS, parseRunnerCores };
