// How each animal's coat is drawn, and how it holds itself. The shapes and colours are in pets/*.py.
export const LOOK = {
  mocha: {
    dens: 1150,
    clump: 0.38,
    hairs: 26000,
    thick: 0.00052,
    layers: 32,
    pupil: 0.66,
    iris: 0.96,
    eye: [0.028, 0.048, 0.1],
    lid: [0.7, 0.46, 0.26],
    lid2: [0.8, 0.65, 0.5],
  },
  dog: {
    dens: 660,
    clump: 0.62,
    hairs: 30000,
    thick: 0.0007,
    layers: 40,
    pupil: 0.56,
    iris: 0.94,
    eye: [0.17, 0.078, 0.032],
    lid: [0.8, 0.66, 0.52],
    lid2: [0.87, 0.78, 0.67],
    apart: 0.2,
    gloss: { nose: 0.3, tongue: 0.2, fangs: 0.5 },
    // the tail stays rolled up over the back
    body: {
      poses: {
        sit: { tp: -0.2, tc: 0, tw: 0.12, tk: 0.05 },
        wash: { tp: -0.2, tc: 0, tw: 0.12, tk: 0.05 },
        lie: { tp: -0.15, tc: 0, tw: 0.2, tk: 0.05 },
        flat: { tp: -0.15, tc: 0, tw: 0.2, tk: 0.05 },
        curl: { hp: -0.08, cp: -0.14, np: -1.2, dp: 1.1, dr: -0.4, tp: -0.5, tc: 0.1, tw: -0.5, tk: -0.2 },
        roll: { hy: -0.5, np: -1.05, dp: -0.55, cp: -0.15, tp: -0.9, tc: -0.6 },
      },
    },
  },
};
