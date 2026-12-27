import Link from 'next/link';
import MailList from './MailList';

const COLS: [string, [string, string][]][] = [
  ['Explore', [['/map', 'Map'], ['/tour', 'Tour'], ['/secrets', 'Secrets'], ['/quiz', 'Quiz'], ['/progress', 'My progress'], ['/forum', 'Forum']]],
  ['Guide', [['/missions', 'Missions'], ['/cheats', 'Cheat codes'], ['/collectibles', 'Collectibles'], ['/garage', 'Cars and garages'], ['/weapons', 'Weapons'], ['/locations', 'Districts']]],
  ['About', [['/news', 'News'], ['/about', 'About'], ['/contact', 'Contact'], ['/credits', 'Data credits'], ['/privacy', 'Privacy'], ['/terms', 'Terms']]],
];
const SOCIAL: [string, string][] = [['Instagram', 'https://www.instagram.com/leonidathecity/'], ['TikTok', 'https://www.tiktok.com/@leonida.city8'], ['YouTube', 'https://www.youtube.com/@LeonidaCity1'], ['Facebook', 'https://www.facebook.com/cityofleonida']];

export default function SiteFooter() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <div><p className="foot-mark">Leonida City</p><MailList /><p>{SOCIAL.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener noreferrer" style={{ marginRight: 16 }}>{n}</a>)}</p></div>
          {COLS.map(([t, l]) => <nav key={t} aria-label={t}><ul>{l.map(([h, n]) => <li key={h}><Link href={h}>{n}</Link></li>)}</ul></nav>)}
        </div>
        <small>Leonida City is an unofficial fan site. It isn’t affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto and related names are trademarks of their owners. The 3D map is modelled from the GTA VI community map by Yanis and the GTA Mapping Community, CC BY 4.0. Building heights and colours are our own estimates. <Link href="/credits">Full credits</Link></small>
      </div>
    </footer>
  );
}
