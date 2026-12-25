// The engine's facts as the portal passes them around: a type of home, a building, a project.
export type UnitType = {
  type: string;
  size_ft2: number | null;
  price_aed: number | null;
  price_ft2: number | null;
  fair_ft2: number | null;
  reading: string | null;
  sales_12m: number | null;
  leases_12m: number | null;
  gross_yield: number | null;
  net_yield: number | null;
};

export type Building = {
  key: string;
  name: string;
  short: string;
  tower: string | null;
  project: string | null;
  project_no: string | null;
  area: string;
  area_id: string;
  developer: string | null;
  off_plan: boolean | null;
  handover: string | null;
  pct_built: number | null;
  late: string | null;
  rating: string | null;
  outlook: number | null;
  odds_1y: number | null;
  odds_3y: number | null;
  odds_dubai_3y: number | null;
  sales_6m: number | null;
  timing: string | null;
  risk: string | null;
  risk_note: string | null;
  place: { rank: number; of: number; fifth: string } | null;
  life: { places: number | null; brands: number | null; beach_km: number | null; schools: number | null; rank: number | null };
  sale_ft2: number | null;
  fair_ft2: number | null;
  usual_error: number | null;
  charge_ft2: number | null;
  charge_source: string | null;
  net_yield: number | null;
  sales_12m: number | null;
  homes: number | null;
  units: UnitType[];
  picture: { src: string; label: string } | null;
  pictures: { src: string; label: string; name: string }[];
  late_pct: number | null;
  built_on: string | null;
  life_why: string | null;
  scores: Record<'atlas' | 'asset' | 'pulse' | 'alpha' | 'gravity', { v: number | null; sure: number | null }>;
  pulse_zone: string | null;
};

export type Project = {
  key: string; // p:<DLD project number>
  pn: string;
  name: string;
  area: string;
  dld_area: string;
  developer: string | null;
  off_plan: boolean;
  handover: string | null;
  pct_built: number | null;
  late_pct: number | null;
  built_on: string | null;
  months_late: number | null;
  rating: string | null; // the engine's v4 preview
  live: string | null; // the live Atlas Outlook rating, where there is one
  outlook: number | null;
  timing: string | null;
  verdict: string | null;
  sale_ft2: number | null;
  fair_ft2: number | null;
  reading: string | null; // about fair, below fair, above fair
  usual_error: number | null;
  net_yield: number | null;
  charge_ft2: number | null;
  sales_12m: number | null;
  leases_12m: number | null;
  homes: number | null;
  renewals: number | null;
  resale_12m: number | null;
  risk_dev: { done: number | null; building: number | null; late: number | null };
  edge: { mid: number | null; low: number | null; high: number | null };
  units: UnitType[];
  pictures: string[];
  picture_from: string | null;
  spot: [number, number] | null;
  buildings: string[]; // the engine's building keys in it
};

