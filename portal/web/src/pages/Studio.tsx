import { useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { usePortal } from '../lib/portal';
import { Board } from '../shell/Board';
import { Dialogs, type Ask } from '../shell/Dialogs';
import { Frame, Wait } from '../shell/Frame';
import { Building } from '../studio/Building';
import { Calculators } from '../studio/Calculators';
import { Create } from '../studio/Create';
import { Editor, PiecePage, Print, Send } from '../studio/Editor';
import { Library } from '../studio/Library';
import { Workbench } from '../studio/Workbench';

// The Studio. The workbench, a building, and everything made for a buyer run on the real data. The
// listing, market and picture tools are the approved boards for Creek Waters 2, with their buttons connected.
const TOOL: [string, string, string][] = [
  ['pack', 'PackPage', 'Listing pack'],
  ['pack/follow', 'PackFollow', 'Listing pack'],
  ['posts', 'PostWall', 'Posts'],
  ['posts/open', 'PostOpen', 'Post'],
  ['reel', 'ReelCuts', 'Reel'],
  ['reel/open', 'ReelOpen', 'Reel'],
  ['brochure', 'BroDesigns', 'Brochure'],
  ['brochure/open', 'BroOpen', 'Brochure'],
  ['text', 'TextFacts', 'Listing text'],
  ['text/long', 'TextLong', 'Listing text'],
  ['brief', 'BriefPage', 'Market brief'],
  ['brief/lead', 'BriefLead', 'Market brief'],
  ['brief/shapes', 'BriefShapes', 'Market brief'],
  ['brief/send', 'BriefSend', 'Market brief'],
  ['pix', 'PixLib', 'PIX'],
  ['pix/home', 'PixHome', 'PIX'],
  ['pix/room', 'PixRoom', 'PIX'],
  ['pix/keep', 'PixKeep', 'PIX'],
  ['photos', 'ViewSheet', 'Photos and map'],
  ['photos/open', 'ViewOpen', 'Photo'],
  ['photos/map', 'ViewMap', 'Map'],
  ['calculators/plan', 'CalcPlan', 'Payment plan'],
  ['calculators/homes', 'CalcHomes', 'Two homes'],
  ['calculators/earn', 'CalcEarn', 'What it earns'],
  ['kit', 'KitBoard', 'Brand kit'],
  ['kit/design', 'KitDesign', 'Brand kit'],
  ['kit/people', 'KitPeople', 'Brand kit'],
  ['kit/brand', 'KitBrand', 'Brand kit'],
  ['kit/agent', 'KitAgent', 'Brand kit'],
  ['library/wall', 'LibWall', 'Library'],
  ['library/shelves', 'LibShelves', 'Library'],
  ['library/days', 'LibDays', 'Library'],
  ['library/pictures', 'LibPictures', 'Pictures'],
  ['library/styles', 'LibStyles', 'PIX styles'],
  ['ready', 'ReadyDay', 'Ready for you'],
  ['ready/table', 'ReadyTable', 'Ready for you'],
  ['ask', 'AskThree', 'Ask Studio'],
  ['ask/talk', 'AskTalk', 'Ask Studio'],
];
function Tool({ board: asked, title }: { board: string; title: string }) {
  const { portal } = usePortal();
  // The brand kit is the CEO's to change; an agent sees the page made for agents.
  const board = /^Kit/.test(asked) && portal.me.role !== 'ceo' ? 'KitAgent' : asked;
  const [ask, setAsk] = useState<Ask>(null);
  return (
    <Frame mood="studio" title={title}>
      <p className="sl-note">This tool is drawn for a computer or an iPad. On a phone it shows small: swipe to move around.</p>
      <Board area="studio" name={board} onDialog={(id, arg) => setAsk({ id, arg })} key={board} />
      <Dialogs ask={ask} close={() => setAsk(null)} />
    </Frame>
  );
}
export function Studio() {
  return (
    <Routes>
      <Route index element={<Workbench />} />
      <Route path="building/:key" element={<Building />} />
      <Route path="create" element={<Create />} />
      <Route path="edit/:id" element={<Editor />} />
      <Route path="send/:id" element={<Send />} />
      <Route path="piece/:id" element={<PiecePage />} />
      <Route path="print/:id" element={<Print />} />
      <Route path="library" element={<Library />} />
      <Route path="calculators" element={<Calculators />} />
      {TOOL.map(([path, board, title]) => <Route key={path} path={path} element={<Tool board={board} title={title} />} />)}
      <Route path="*" element={<Frame mood="studio" title="Not here"><Wait title="Not here">There is no page at this address. <Link to="/studio">Back to the workbench</Link></Wait></Frame>} />
    </Routes>
  );
}
