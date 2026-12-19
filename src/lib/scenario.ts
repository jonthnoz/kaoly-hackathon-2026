type Pool = typeof import("./portfolio").pool;

export function scenario(pool: Pool, percent: number, avoidedPercent: number) {
  const rate = percent / 100;
  const acquisition = Math.round(pool.annualFees * rate * 0.4);
  const renewal = Math.round(pool.renewalSales * rate * 0.65);
  const service = Math.round((pool.financeable * 49 * 12 * 0.4 - pool.lostRepairSales * 0.15) * rate);
  const saved = Math.round(pool.returns * avoidedPercent / 100);
  const productivity = saved * 95;
  const subscription = 490 * 12 * 2;
  const recurring = acquisition + renewal + service + productivity - subscription;
  const extra = Math.round(pool.checkSales * rate * 0.4);
  const visits = Math.ceil((pool.prospects + pool.renewals + pool.financeable) * rate);
  return { acquisition, renewal, service, saved, productivity, subscription, recurring, extra, visits };
}
