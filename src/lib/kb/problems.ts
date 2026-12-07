import { causeOf, uniqueById, type Cause, type Report, type Tenant } from '#lib/kb/causes';

export type Problem = Cause | 'one-day-move' | 'unplaced';

export type ProblemGroup = {
  problem: Problem;
  reports: Report[];
  tenants: string[];
  channels: Record<string, number>;
  taggedAs: Record<string, number>;
  firstSeen: string;
  lastSeen: string;
  filedUnder: Problem[];
};

const tally = (rs: Report[], key: (r: Report) => string) =>
  rs.reduce<Record<string, number>>((n, r) => ({ ...n, [key(r)]: (n[key(r)] ?? 0) + 1 }), {});

export function mergedInto(rows: Report[], ticket: number): Report[] {
  return uniqueById(rows).filter((r) => r.mergedInto === ticket);
}

function summarize(problem: Problem, rs: Report[], filedUnder: Problem[] = []): ProblemGroup {
  const days = rs.map((r) => r.receivedAt.slice(0, 10)).sort();
  return {
    problem,
    reports: [...rs].sort((a, b) => a.id.localeCompare(b.id)),
    tenants: [...new Set(rs.map((r) => r.tenant))].sort(),
    channels: tally(rs, (r) => r.channel),
    taggedAs: tally(rs, (r) => r.meta.intakeTag),
    firstSeen: days[0],
    lastSeen: days[days.length - 1],
    filedUnder,
  };
}

export function groupByProblem(
  reports: Report[],
  tenantOf: (r: Report) => Tenant | undefined,
  oneDayMove: readonly string[],
): ProblemGroup[] {
  const filed = (r: Report): Problem => causeOf(r, tenantOf(r)) ?? 'unplaced';
  const byCause = new Map<Problem, Report[]>();
  for (const r of reports) byCause.set(filed(r), [...(byCause.get(filed(r)) ?? []), r]);
  const groups = [...byCause.entries()].map(([p, rs]) => summarize(p, rs));
  const moved = reports.filter((r) => oneDayMove.includes(r.id));
  if (moved.length) groups.push(summarize('one-day-move', moved, [...new Set(moved.map(filed))]));
  return groups.sort((a, b) => b.reports.length - a.reports.length);
}
