import {
  CATEGORY_META,
  type CategoryId,
  type CategoryScore,
  type SecurityCheck,
} from "./types";

const MAX_POINTS: Record<CategoryId, number> = {
  transport: 30,
  headers: 25,
  email: 30,
  dns: 15,
};

export function computeScore(checks: SecurityCheck[]): {
  score: number;
  grade: string;
  categories: CategoryScore[];
} {
  const earned = new Map<CategoryId, number>();
  const possible = new Map<CategoryId, number>();

  for (const check of checks) {
    earned.set(check.category, (earned.get(check.category) ?? 0) + check.points);
    possible.set(
      check.category,
      (possible.get(check.category) ?? 0) + check.maxPoints,
    );
  }

  const categories = (Object.keys(CATEGORY_META) as CategoryId[]).map((id) => ({
    id,
    label: CATEGORY_META[id].label,
    earned: Math.round(earned.get(id) ?? 0),
    max: possible.get(id) ?? MAX_POINTS[id],
  }));

  const totalEarned = categories.reduce((sum, item) => sum + item.earned, 0);
  const totalMax = categories.reduce((sum, item) => sum + item.max, 0);
  const score = totalMax === 0 ? 0 : Math.round((totalEarned / totalMax) * 100);

  return { score, grade: gradeFor(score), categories };
}

export function gradeFor(score: number): string {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export function statusFor(points: number, maxPoints: number): SecurityCheck["status"] {
  if (points >= maxPoints) return "pass";
  if (points > 0) return "warn";
  return "fail";
}
