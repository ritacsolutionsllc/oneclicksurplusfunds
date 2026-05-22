// Derives a county's difficulty bucket from existing fields so no schema change is needed.
// Easy   = easy_rating >= 4
// Hard   = easy_rating <= 2  OR  requires_court === true
// Else   = Moderate

export const DIFFICULTY = {
  easy: { key: 'easy', label: 'Easy', description: 'Online list, clear forms, low complexity.', classes: 'bg-green-100 text-green-800 border-green-200' },
  moderate: { key: 'moderate', label: 'Moderate', description: 'Some friction — forms, notarization, or modest legal nuance.', classes: 'bg-amber-100 text-amber-800 border-amber-200' },
  hard: { key: 'hard', label: 'Hard', description: 'Court filings, anti-assignment rules, or limited transparency.', classes: 'bg-red-100 text-red-800 border-red-200' },
};

export function getDifficultyKey(county) {
  if (!county) return 'moderate';
  if (county.requires_court) return 'hard';
  const r = county.easy_rating;
  if (typeof r !== 'number') return 'moderate';
  if (r >= 4) return 'easy';
  if (r <= 2) return 'hard';
  return 'moderate';
}

export function getDifficulty(county) {
  return DIFFICULTY[getDifficultyKey(county)];
}