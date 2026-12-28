import { Link, Route, Routes } from 'react-router-dom';
import { Frame, Wait } from '../shell/Frame';
import { Ask } from '../studio/Ask';
import { KitPage } from '../studio/BrandKit';
import { MarketBrief } from '../studio/Brief';
import { Brochure } from '../studio/Brochure';
import { Building } from '../studio/Building';
import { Calculators } from '../studio/Calculators';
import { Create } from '../studio/Create';
import { Editor, PiecePage, Print, Send } from '../studio/Editor';
import { JobPage } from '../studio/Job';
import { Library, OpenPiece } from '../studio/Library';
import { Pack } from '../studio/Pack';
import { Photos } from '../studio/Photos';
import { Pix } from '../studio/Pix';
import { Posts } from '../studio/Posts';
import { Ready } from '../studio/Ready';
import { Reel } from '../studio/Reel';
import { EarnSums, HomesSums, PlanSums } from '../studio/Sums';
import { ListingText } from '../studio/Text';
import { Workbench } from '../studio/Workbench';
import '../studio/tools.css';

// The Studio. Every tool works on any listing or building, from the Desk's records and the engine's files.
export function Studio() {
  return (
    <Routes>
      <Route index element={<Workbench />} />
      <Route path="building/:key" element={<Building />} />
      <Route path="create" element={<Create />} />
      <Route path="edit/:id" element={<Editor />} />
      <Route path="send/:id" element={<Send />} />
      <Route path="piece/:id" element={<PiecePage />} />
      <Route path="open/:id" element={<OpenPiece />} />
      <Route path="print/:id" element={<Print />} />
      <Route path="pack" element={<Pack />} />
      <Route path="posts" element={<Posts />} />
      <Route path="reel" element={<Reel />} />
      <Route path="brochure" element={<Brochure />} />
      <Route path="text" element={<ListingText />} />
      <Route path="brief" element={<MarketBrief />} />
      <Route path="pix" element={<Pix />} />
      <Route path="photos" element={<Photos />} />
      <Route path="library" element={<Library />} />
      <Route path="kit" element={<KitPage />} />
      <Route path="ready" element={<Ready />} />
      <Route path="job/:id" element={<JobPage />} />
      <Route path="ask" element={<Ask />} />
      <Route path="calculators" element={<Calculators />} />
      <Route path="calculators/plan" element={<PlanSums />} />
      <Route path="calculators/homes" element={<HomesSums />} />
      <Route path="calculators/earn" element={<EarnSums />} />
      <Route path="*" element={<Frame mood="studio" title="Not here"><Wait title="Not here">There is no page at this address. <Link to="/studio">Back to the workbench</Link></Wait></Frame>} />
    </Routes>
  );
}
