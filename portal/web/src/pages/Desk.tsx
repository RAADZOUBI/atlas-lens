import { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { BuyerPage, Buyers } from '../desk/buyers';
import { Overview } from '../desk/company';
import { DealRoom, Deals } from '../desk/deals';
import { Calendar, Finance, HQ, Licences, Replies, Team } from '../desk/hq';
import { Calc, Dashrooms, Import, Integrations } from '../desk/links';
import { BuildingPage, Changes, DeveloperPage, Launches, News, ProjectPage } from '../desk/places';
import { Compare, Listings, Market, Watchlist } from '../desk/stock';
import { AlertsPage, Today } from '../desk/today';
import { usePortal } from '../lib/portal';
import { DeskSide, Frame, Wait } from '../shell/Frame';
import '../desk/desk.css';

// The Engine page, exactly as it was designed, in its own frame.
function Engine() {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const f = () => {
      const w = box.current?.clientWidth ?? 1440;
      setK(w < 1400 && w > 860 ? w / 1400 : 1);
    };
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return (
    <Frame mood="desk" side={<DeskSide />} tabs title="Engine" flush panel>
      <div ref={box} style={{ height: '100%', overflow: 'hidden' }}>
        <iframe className="fr-frame" title="The Atlas Engine" src="/engine-app/" style={{ width: 100 / k + '%', height: 100 / k + '%', transform: k === 1 ? undefined : `scale(${k})`, transformOrigin: '0 0' }} />
      </div>
    </Frame>
  );
}

export function Desk() {
  const { portal } = usePortal();
  if (!portal.me.desk)
    return (
      <Frame mood="studio" title="The Desk">
        <Wait title="The Desk is the CEO’s">Your buyers, your listings and your pieces are in the Studio. <Link to="/studio">Open the Studio</Link></Wait>
      </Frame>
    );
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="today" element={<Today />} />
      <Route path="alerts" element={<AlertsPage />} />
      <Route path="hq" element={<HQ />} />
      <Route path="buyers" element={<Buyers />} />
      <Route path="buyers/:id" element={<BuyerPage />} />
      <Route path="replies" element={<Replies />} />
      <Route path="deals" element={<Deals />} />
      <Route path="deals/:id" element={<DealRoom />} />
      <Route path="calendar" element={<Calendar />} />
      <Route path="team" element={<Team />} />
      <Route path="licences" element={<Licences />} />
      <Route path="finance" element={<Finance />} />
      <Route path="listings" element={<Listings />} />
      <Route path="market" element={<Market />} />
      <Route path="buildings" element={<Market />} />
      <Route path="compare" element={<Compare />} />
      <Route path="watchlist" element={<Watchlist />} />
      <Route path="news" element={<News />} />
      <Route path="news/changes" element={<Changes />} />
      <Route path="news/launches" element={<Launches />} />
      <Route path="building/:key" element={<BuildingPage />} />
      <Route path="project/:key" element={<ProjectPage />} />
      <Route path="developer" element={<DeveloperPage />} />
      <Route path="calc" element={<Calc />} />
      <Route path="plan" element={<Calc />} />
      <Route path="integrations" element={<Integrations />} />
      <Route path="dashrooms" element={<Dashrooms />} />
      <Route path="import" element={<Import />} />
      <Route path="engine" element={<Engine />} />
      <Route path="*" element={<Frame mood="desk" side={<DeskSide />} tabs title="Not here"><Wait title="Not here">There is no page at this address. <Link to="/desk">Back to the overview</Link></Wait></Frame>} />
    </Routes>
  );
}
