// One line for each page, written by hand from the demo's own records, not by the AI. For tests/review.test.mjs and review-list.mjs.
const NONE = { kind: 'open', buyer: '', deal: '', listing: '', home: '', buyers: [], agent: '', aed: 0, day: '', title: '', channel: 'WhatsApp', text: '' };
const line = (page, text, open, action) => ({ page, line: text, open, action: { ...NONE, title: open, ...action } });
export const LINES = [
  line('hq', 'December stands at 10 of 20 reservations, and nobody has called the new buyers yet: start there.', 'page:team', { title: 'page:team' }),
  line('buyers', 'Mei L. has waited since 13 Dec, and her A.file is at 30%: call her and ask what is missing.', 'buyer:mei', { kind: 'meeting', buyer: 'mei', title: 'Call', day: '2026-12-19' }),
  line('deals', 'Lucas G. is quiet for 8 days and his second viewing is 2 days late: set a new date.', 'deal:d17', { kind: 'step', deal: 'd17', title: 'Book the second viewing', day: '2026-12-20' }),
  line('listings', 'Creek Edge Tower 1 asks 11% over fair and had 2 leads in 64 days: agree a lower price.', 'listing:l04', { kind: 'price', listing: 'l04', aed: 2750000 }),
  line('team', 'James P. has both late next steps, and his first answer takes 160 minutes: give him a hand.', 'agent:James', { title: 'agent:James' }),
  line('finance', 'Dar Al Karama owes us AED 19.6k, and Fatima Z. waits for her keys from the same developer: ask for both.', 'page:finance', { kind: 'message', buyer: 'fatima', text: 'Hi Fatima, we are asking the developer for the new handover date of Sapphire 32 in writing. Can I call you this afternoon?' }),
  line('licences', 'The permit of Harbour Views Tower 1 ends on 24 Dec, and the renewal task names another listing.', 'listing:l05', { kind: 'task', agent: 'Noor', title: 'Renew the advert permit of Harbour Views Tower 1', day: '2026-12-21' }),
];
