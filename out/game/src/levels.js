// Level definitions. Each level uses a seed to generate a unique scene and differences.
// Difficulty ramps by tightening time and making differences subtler (controlled in differences.js).

export const LEVELS = [
  {
    name: "Dusk Harbor",
    seed: 1337,
    time: 90,
    hintCostScore: 100,
    hintCostTime: 8,
    wrongPenaltyScore: 40,
    wrongPenaltyTime: 3,
    subtlety: 0, // 0 = easiest (more obvious color/size/missing)
  },
  {
    name: "Moonlit Cove",
    seed: 4207,
    time: 75,
    hintCostScore: 120,
    hintCostTime: 10,
    wrongPenaltyScore: 50,
    wrongPenaltyTime: 4,
    subtlety: 1,
  },
  {
    name: "Storm Watch",
    seed: 9001,
    time: 65,
    hintCostScore: 150,
    hintCostTime: 10,
    wrongPenaltyScore: 60,
    wrongPenaltyTime: 5,
    subtlety: 2,
  },
  {
    name: "Starfall Point",
    seed: 7331,
    time: 55,
    hintCostScore: 180,
    hintCostTime: 12,
    wrongPenaltyScore: 75,
    wrongPenaltyTime: 6,
    subtlety: 3,
  },
];

export const DIFFS_PER_LEVEL = 8;
