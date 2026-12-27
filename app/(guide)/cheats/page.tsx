import type { Metadata } from 'next'; import raw from '@/data/cheats.json'; import CheatList, { type Cheat } from '@/components/guide/CheatList'; import AdUnit from '@/components/AdUnit';
const d = raw as unknown as { lastUpdated: string; total: number; categories: string[]; codes: Cheat[] };
export const metadata: Metadata = { title: `GTA 6 cheat codes: ${d.codes.length} confirmed for PS5 and Xbox`, description: 'Every GTA 6 cheat code printed identically by at least two independent guides, with the D-pad input and how to unlock it.', alternates: { canonical: '/cheats' } };
export default function Page() {
  return <main className="page"><h1>Cheat codes</h1><p className="lede">The game has {d.total} cheats. These {d.codes.length} are confirmed, meaning two independent guides print the same buttons in the same order. The rest get added when they pass that test.</p>
    <CheatList codes={d.codes} categories={d.categories} /><AdUnit />
    <div className="prose"><h2>How to enter one</h2><ol><li>Finish the main story. Cheats do nothing before that.</li><li>Do the cheat’s own unlock task.</li><li>In free roam, press up on the D-pad to bring out the phone.</li><li>Hold L1 and R1 on PS5, or LB and RB on Xbox, and keep holding.</li><li>Press the directions above. A sound and a message confirm it.</li></ol><p>Save before you start. Any cheat switches off saving and trophies for the rest of the session. Reloading your save brings both back.</p></div>
    <p className="fine">The inputs are the same on both consoles. Updated {d.lastUpdated}.</p></main>;
}
