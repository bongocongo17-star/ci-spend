// GitHub Actions 2026 pricing model
// https://docs.github.com/en/billing/managing-billing-for-github-actions/about-billing-for-github-actions

const PRICING = {
  // Per-minute rates in USD
  linux: {
    '2-core':   0.008,
    '4-core':   0.016,
    '8-core':   0.032,
    '16-core':  0.064,
    '32-core':  0.128,
    '64-core':  0.256,
  },
  windows: {
    '2-core':   0.016,
    '4-core':   0.032,
    '8-core':   0.064,
    '16-core':  0.128,
    '32-core':  0.256,
    '64-core':  0.512,
  },
  macos: {
    '3-core':   0.08,
    '12-core':  0.12,
    'xl':       0.16,
  },
  // New 2026 control-plane charge per job
  controlPlane: 0.002,
};

const FREE_MINUTES = {
  linux:   2000,
  windows: 500,
  macos:   50,
};

function getMinuteRate(os = 'linux', cores = '2-core') {
  const osKey = os.toLowerCase().includes('windows') ? 'windows'
              : os.toLowerCase().includes('mac') ? 'macos'
              : 'linux';
  const tier = PRICING[osKey];
  return tier[cores] || tier[Object.keys(tier)[0]];
}

function calcJobCost(durationMs, os = 'linux', cores = '2-core') {
  const minutes = Math.ceil(durationMs / 60000);
  const rate = getMinuteRate(os, cores);
  return {
    minutes,
    minuteCost: minutes * rate,
    controlPlaneCost: PRICING.controlPlane,
    totalCost: minutes * rate + PRICING.controlPlane,
  };
}

function calcRunCost(jobs) {
  let total = 0;
  let totalMinutes = 0;
  for (const job of jobs) {
    const c = calcJobCost(
      job.durationMs || 0,
      job.os || 'linux',
      job.cores || '2-core'
    );
    total += c.totalCost;
    totalMinutes += c.minutes;
  }
  return { totalCost: total, totalMinutes };
}

module.exports = { calcJobCost, calcRunCost, getMinuteRate, PRICING, FREE_MINUTES };
