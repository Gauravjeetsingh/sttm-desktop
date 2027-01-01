// The setup's first look at this computer: memory and processor, at once and without the speech model.
// It says nothing about speed; that is measured with the model (hwcheck.js).
const os = require('os');
const { LIMITS } = require('./hwcheck');
const { runsHere } = require('../access');

const quickCheck = ({
  platform = process.platform,
  arch = process.arch,
  ramGb = os.totalmem() / 1024 ** 3,
} = {}) => {
  const gb = Number(ramGb.toFixed(1));
  if (!runsHere(platform, arch)) return { ok: false, why: 'processor', ramGb: gb };
  if (gb < LIMITS.minRamGb) return { ok: false, why: 'memory', ramGb: gb };
  return { ok: true, why: null, ramGb: gb };
};

module.exports = { quickCheck };
