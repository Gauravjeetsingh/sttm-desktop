// The wave of the start screen (StartScreen.jsx): still before Autopilot listens, moving while it does. It
// is a sign of listening, not a meter: how loud the hall is heard stays in the bar at the foot of the
// panel. Motion and looks: _autopilot-start.scss.
import React from 'react';

const BAR_COUNT = 45;
// Where the wave swells, how tall (a share of the full height) and how wide.
const SWELLS = [
  [0.19, 0.22, 0.05],
  [0.33, 0.5, 0.06],
  [0.51, 0.9, 0.08],
  [0.69, 0.45, 0.06],
  [0.82, 0.16, 0.05],
];
const bell = (x, mid, width) => Math.exp(-(((x - mid) / width) ** 2) / 2);
const BARS = Array.from({ length: BAR_COUNT }, (_, i) => {
  const x = i / (BAR_COUNT - 1);
  const tall = SWELLS.reduce((sum, [mid, peak, width]) => sum + peak * bell(x, mid, width), 0.08);
  return {
    height: `${Math.round(Math.min(tall, 1) * 100)}%`,
    opacity: (0.1 + 0.85 * bell(x, 0.5, 0.22)).toFixed(2),
    // Each bar is at another point of the same movement; the steps never line up into a pattern.
    animationDelay: `-${((i * 0.37) % 3.2).toFixed(2)}s`,
  };
});

const ListeningWave = () => (
  <div className="vf-wave" aria-hidden="true">
    {BARS.map((style, i) => (
      <i key={i} style={style} />
    ))}
  </div>
);

export default ListeningWave;
