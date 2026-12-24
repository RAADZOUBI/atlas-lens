import type { User } from './auth';

// Who sees what. These checks run on the server for every request; hiding something on the screen
// is never the check.
//
// - The CEO sees everything.
// - A buyer, what the buyer told us, the buyer's deals and the buyer's pieces are seen only by that
//   buyer's agent and the CEO.
// - Listings, the market and the pieces made for them are seen by everyone who is signed in.
// - The Desk is the CEO's in the demo.

export function isCeo(u: User): boolean {
  return u.role === 'ceo';
}

export function canSeeBuyer(u: User, buyer: { agent_id: string }): boolean {
  return isCeo(u) || buyer.agent_id === u.id;
}

export function canSeeDeal(u: User, deal: { agent_id: string }): boolean {
  return isCeo(u) || deal.agent_id === u.id;
}

export function canSeePiece(u: User, piece: { audience: string; owner_id: string; buyer_agent_id?: string | null }): boolean {
  if (isCeo(u)) return true;
  if (piece.audience !== 'buyer') return true;
  return piece.buyer_agent_id ? piece.buyer_agent_id === u.id : piece.owner_id === u.id;
}

export function canOpenDesk(u: User): boolean {
  return isCeo(u);
}
