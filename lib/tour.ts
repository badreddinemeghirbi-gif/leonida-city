import { districts } from '@/lib/places';
import garage from '@/data/garage.json';
import secrets from '@/data/secrets.json';

export type Stop = { id: string; name: string; county: string; line: string; facts: [string, number][]; cars: string[]; secret: string | null; view: { x: number; y: number; dist: number; tilt: number; turn: number }; light: number };
/* district, camera, time of day: one full day from sunrise on the beach to midnight Downtown */
const PLAN: [string, number, number, number, number, number, string][] = [
  ['ocean-beach', 1760, 620, 430, 345, 400, 'Hotels, palms and a beach that runs down the whole east side. More is mapped here than anywhere else in Leonida.'],
  ['washington-beach', 1900, 1900, 640, 200, 470, 'The quieter end of the same beach, with the Museum of Art and the Crystal Beach Club.'],
  ['port-vice-city', 660, -516, 1300, 20, 560, 'The container port in the middle of the bay, between Downtown and the beach.'],
  ['tequesta', -500, -950, 1050, 330, 640, 'Towers on the water just south of Downtown.'],
  ['vice-city-international-airport', -2405, -678, 1900, 60, 720, 'Two long runways and the biggest patch of open ground in the city.'],
  ['key-lento', 0, 0, 1500, 20, 800, 'The first of the Keys. Jason’s house and Brian’s boat yard are both here.'],
  ['mariana-county', 0, 0, 2600, 330, 880, 'Swamp country, with the Grassrivers visitor center and the Marshland Animal Park.'],
  ['port-gellhorn', 0, 0, 1700, 300, 980, 'The coast town on the west side, next to the big raceway.'],
  ['ambrosia', 0, 0, 1800, 330, 1050, 'Sugar country, with a raceway, a rodeo and a big lake next door.'],
  ['kelly-county', 0, 0, 2600, 300, 1105, 'Farms, back roads and the state prison.'],
  ['starfish-island', 550, 1850, 1500, 250, 1150, 'An island in the bay. The Vercetti Estate stands here.'],
  ['downtown', -500, -40, 1250, 262, 1215, 'The middle of the city, seen from across the water as the windows light up.'],
];
const S = secrets as unknown as Record<string, { name: string; at: string; areaId: string }[]>;
export const stops: Stop[] = PLAN.map(([id, x, y, dist, turn, light, line]) => {
  const d = districts.find((q) => q.id === id)!; const egg = S['easter-eggs'].find((e) => e.areaId === id);
  return { id, name: d.name, county: d.county, line, light, facts: d.topCategories.slice(0, 4).map((c) => [c.name, c.count]), cars: (garage.standout as { name: string; districtId: string | null }[]).filter((c) => c.districtId === id).slice(0, 3).map((c) => c.name), secret: egg ? egg.name + (egg.at ? `, ${egg.at}` : '') : null, view: { x: x || d.game.x, y: y || d.game.y, dist, tilt: 74, turn } };
});
