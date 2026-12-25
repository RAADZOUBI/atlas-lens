// The A.file: ten questions about a buyer. Two points for a real answer (a Deep Dive), one for a first impression
// (a Cold Read). The share is the points out of twenty.
export type Answer = { d: number; a: string; on?: string; by?: string };
export type Afile = Record<string, Answer | undefined>;
export const QUESTIONS: { id: string; name: string; short: string; ask: string; picks: string[] }[] = [
  { id: 'purpose', name: 'Purpose', short: 'Purpose', ask: 'Will you live in it, or rent it out?', picks: ['Live in', 'Rent out', 'Both, over time'] },
  { id: 'stage', name: 'Life stage', short: 'Stage', ask: 'Who will live there with you?', picks: ['On my own', 'A couple', 'A young family', 'A family with teenagers'] },
  { id: 'work', name: 'Work pattern', short: 'Work', ask: 'Where do you work, and how often from home?', picks: ['At the office', 'Hybrid', 'From home', 'Own business'] },
  { id: 'community', name: 'Community', short: 'Community', ask: 'What do you want around you?', picks: ['Quiet and green', 'Lively, cafés below', 'The water', 'Other families'] },
  { id: 'around', name: 'Getting around', short: 'Getting around', ask: 'Will you drive, or take the metro?', picks: ['Drives', 'Takes the metro', 'Both'] },
  { id: 'horizon', name: 'Time horizon', short: 'Horizon', ask: 'How long do you want to keep it?', picks: ['Under 3 years', '3 to 5 years', 'Over 5 years'] },
  { id: 'price', name: 'Price sensitivity', short: 'Price', ask: 'What is the most you would pay, and what makes it worth it?', picks: ['A fixed limit', 'Value-driven', 'The right home first'] },
  { id: 'lifestyle', name: 'Lifestyle needs', short: 'Lifestyle', ask: 'What do you need close by every week?', picks: ['School or nursery', 'Gym and pool', 'Park', 'The beach'] },
  { id: 'language', name: 'Language and culture', short: 'Language', ask: 'Which languages do you prefer to speak with us?', picks: ['English', 'Arabic', 'English and Arabic', 'Hindi'] },
  { id: 'risk', name: 'Risk appetite', short: 'Risk', ask: 'If prices dipped 5% next year, would that worry you?', picks: ['Yes, a lot', 'A little', 'No, I hold for years'] },
];
export const points = (f: Afile): number => QUESTIONS.reduce((n, q) => n + Math.min(2, f?.[q.id]?.d ?? 0), 0);
export const answersPct = (f: Afile): number => Math.round((points(f) / 20) * 100);
export const sureness = (pct: number): string => (pct >= 70 ? 'high' : pct >= 30 ? 'medium' : 'low');
