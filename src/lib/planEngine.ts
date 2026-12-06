export type DistanceId = '5k' | '10k' | 'half' | 'full';
export type PhaseId = 'base' | 'build' | 'peak' | 'taper' | 'race';

export interface DistanceSpec {
  id: DistanceId;
  label: string;
  km: number;
  minWeeks: number;
  defaultWeeks: number;
  peakKm: number;
  taper: number;
  longCap: number;
}

export interface PlanInput {
  dist: DistanceId;
  weeks: number;
  days: number;
  km: number;
}

export interface PlanWeek {
  week: number;
  phase: PhaseId;
  km: number;
  raceKm: number;
  long: number;
  stepBack: boolean;
  quality: number;
  easy: number;
}

export interface GeneratedPlan {
  spec: DistanceSpec;
  weeks: PlanWeek[];
  peak: number;
  longest: number;
  total: number;
  runs: number;
}

export const MAX_WEEKS = 24;
export const GROWTH_RATE = 1.09;

export const DAY_SCALE: Record<number, number> = {
  3: 0.78,
  4: 0.9,
  5: 1,
  6: 1.1,
};

export const DISTANCES: DistanceSpec[] = [
  { id: '5k', label: '5K', km: 5, minWeeks: 4, defaultWeeks: 8, peakKm: 42, taper: 1, longCap: 14 },
  { id: '10k', label: '10K', km: 10, minWeeks: 6, defaultWeeks: 10, peakKm: 56, taper: 1, longCap: 18 },
  { id: 'half', label: 'Half', km: 21.1, minWeeks: 8, defaultWeeks: 12, peakKm: 72, taper: 2, longCap: 24 },
  { id: 'full', label: 'Marathon', km: 42.2, minWeeks: 12, defaultWeeks: 16, peakKm: 96, taper: 3, longCap: 34 },
];

export const DEFAULT_PLAN_INPUT: PlanInput = {
  dist: 'half',
  weeks: 12,
  days: 4,
  km: 30,
};

const roundKm = (value: number) => Math.max(0, Math.round(value));

export function generatePlan(input: PlanInput): GeneratedPlan {
  const spec = DISTANCES.find((d) => d.id === input.dist) ?? DISTANCES[2];
  const weeksTotal = Math.max(spec.minWeeks, input.weeks);
  const days = Math.min(6, Math.max(3, input.days));
  const startKm = Math.max(5, input.km);

  const taperWeeks = spec.taper;
  const buildWeeks = weeksTotal - taperWeeks;
  const targetPeak = spec.peakKm * (DAY_SCALE[days] ?? 1);
  // Compound 9% weekly progression capped at the distance & frequency ceiling
  const maxAchievable = startKm * Math.pow(GROWTH_RATE, Math.max(0, buildWeeks - 1));
  const peakKm = Math.max(startKm, Math.min(targetPeak, maxAchievable));

  const longShare = days <= 3 ? 0.38 : days === 4 ? 0.34 : 0.3;
  const qualitySessions = days >= 6 ? 2 : days >= 4 ? 1 : 0;
  const baseThreshold = Math.max(1, Math.ceil(buildWeeks * 0.35));

  const weeks: PlanWeek[] = [];

  for (let week = 1; week <= buildWeeks; week++) {
    const progress = buildWeeks === 1 ? 1 : (week - 1) / (buildWeeks - 1);
    let volume = startKm + (peakKm - startKm) * Math.pow(progress, 0.85);
    // Every 4th week drops 22% as a step-back recovery week unless right before taper
    const stepBack = week % 4 === 0 && week < buildWeeks - 1;
    if (stepBack) {
      volume *= 0.78;
    }

    const phase: PhaseId =
      week > buildWeeks - 2 && buildWeeks > 4
        ? 'peak'
        : week <= baseThreshold && buildWeeks > 5
          ? 'base'
          : 'build';

    const km = roundKm(volume);
    const longRun = Math.min(spec.longCap, roundKm(km * longShare));
    const quality = stepBack ? 0 : qualitySessions;

    weeks.push({
      week,
      phase,
      km,
      raceKm: 0,
      long: longRun,
      stepBack,
      quality,
      easy: Math.max(0, days - 1 - quality),
    });
  }

  const taperFactors: Record<number, number[]> = {
    1: [0.45],
    2: [0.7, 0.4],
    3: [0.78, 0.6, 0.38],
  };
  const factors = taperFactors[taperWeeks] ?? [0.45];

  for (let i = 0; i < taperWeeks; i++) {
    const isRaceWeek = i === taperWeeks - 1;
    const shakeoutKm = roundKm(peakKm * factors[i]);
    const raceKm = isRaceWeek ? Math.round(spec.km) : 0;
    const totalKm = shakeoutKm + raceKm;
    const longRun = isRaceWeek
      ? Math.round(spec.km)
      : Math.min(spec.longCap, roundKm(shakeoutKm * longShare * 1.1));

    weeks.push({
      week: buildWeeks + i + 1,
      phase: isRaceWeek ? 'race' : 'taper',
      km: totalKm,
      raceKm,
      long: longRun,
      stepBack: false,
      quality: isRaceWeek ? 0 : Math.min(1, qualitySessions),
      easy: Math.max(1, days - 2),
    });
  }

  const nonRaceWeeks = weeks.filter((w) => w.phase !== 'race');
  const total = weeks.reduce((acc, w) => acc + w.km, 0);
  const longest = Math.max(...nonRaceWeeks.map((w) => w.long));
  const peak = Math.max(...nonRaceWeeks.map((w) => w.km));

  return {
    spec,
    weeks,
    peak,
    longest,
    total,
    runs: weeksTotal * days - 1,
  };
}

export function formatPlanSummary(input: PlanInput): string {
  const spec = DISTANCES.find((d) => d.id === input.dist) ?? DISTANCES[2];
  return `${spec.label} / ${input.weeks} weeks / ${input.days} days a week / from ${input.km} km`;
}
