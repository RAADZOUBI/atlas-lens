// The sums of the approved boards, always at the asking price. Each rule carries who sets it.
// Checked on the boards: The Cove II at AED 2.95M, 20% down = 795,870; 40% = 1,381,445; cash = 3,134,730.

export const RULES = {
  dld_pct: 4, // Dubai Land Department
  fee_pct: 2, // our fee, plus 5% VAT
  vat_pct: 5,
  trustee: 4200, // trustee office, AED 4,000 + VAT
  title_deed: 580,
  mortgage_reg_pct: 0.25,
  mortgage_reg_fixed: 290,
  valuation: 3150, // a bank's usual charge, sample
  arrangement_pct: 0.5, // a bank's usual charge, sample
  min_down_pct: 20, // Central Bank: an expatriate's first home under AED 5M
  offplan_loan_max_pct: 50,
  years_max: 25,
  checked_on: '2026-12-19',
};
export const SAMPLE_RATE = 4.5;

export type Costs = {
  price: number;
  down: number;
  loan: number;
  dld: number;
  fee: number;
  rest: number;
  start: number;
  monthly: number;
  interest: number;
  extras: number;
};

export function monthly(loan: number, years: number, rate = SAMPLE_RATE): number {
  if (loan <= 0 || years <= 0) return 0;
  const r = rate / 100 / 12;
  const n = Math.round(years * 12);
  return r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
}

export function costs(price: number, downPct: number, years: number, opts: { rate?: number; feePct?: number; offPlan?: boolean } = {}): Costs {
  const rate = opts.rate ?? SAMPLE_RATE;
  const feePct = opts.feePct ?? RULES.fee_pct;
  const down = Math.round((price * downPct) / 100);
  const loan = Math.max(0, price - down);
  const dld = Math.round((price * RULES.dld_pct) / 100);
  const fee = Math.round(price * (feePct / 100) * (1 + RULES.vat_pct / 100));
  let rest = opts.offPlan ? 0 : RULES.trustee + RULES.title_deed;
  if (loan > 0)
    rest += Math.round((loan * RULES.mortgage_reg_pct) / 100) + RULES.mortgage_reg_fixed + RULES.valuation + Math.round((loan * RULES.arrangement_pct) / 100);
  const m = monthly(loan, years, rate);
  return { price, down, loan, dld, fee, rest, start: down + dld + fee + rest, monthly: m, interest: Math.max(0, m * years * 12 - loan), extras: dld + fee + rest };
}

export const aed = (n: number | null | undefined, dash = '—'): string => {
  if (n == null || !Number.isFinite(n)) return dash;
  const a = Math.abs(n);
  if (a >= 1e6) return 'AED ' + (n / 1e6).toFixed(2) + 'M';
  if (a >= 1e5) return 'AED ' + Math.round(n / 1e3) + 'k';
  if (a >= 1e4) return 'AED ' + (n / 1e3).toFixed(1) + 'k';
  return 'AED ' + Math.round(n).toLocaleString('en-US');
};
export const short = (n: number | null | undefined): string => aed(n).replace('AED ', '');
export const full = (n: number): string => Math.round(n).toLocaleString('en-US');
