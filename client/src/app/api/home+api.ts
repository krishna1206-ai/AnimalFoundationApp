import { site } from '@/data/site';
import { parseHome } from '@/utils/homeParse';

/**
 * GET /api/home — the website home page's article lists (Most Recent, Field Tested, Our Guides),
 * fetched on the server so the web build isn't blocked by CORS.
 */
export async function GET() {
  try {
    const res = await fetch(site.url + '/');
    if (!res.ok) return Response.json({ error: `Website returned ${res.status}` }, { status: 502 });
    const lists = parseHome(await res.text());
    if (!lists) return Response.json({ error: 'Home page layout not recognised' }, { status: 502 });
    return Response.json(lists, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch {
    return Response.json({ error: 'Could not load the website' }, { status: 502 });
  }
}
