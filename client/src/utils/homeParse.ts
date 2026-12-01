import { fieldTested, guides, mostRecent, site, type Article } from '@/data/site';
import { decode } from '@/utils/extract';

/** The article lists on the website's home page (Most Recent, Field Tested, Our Guides). */
export interface HomeLists {
  mostRecent: Article[];
  fieldTested: { title: string; category: string; articles: Article[] };
  guides: Article[];
}

/** Copy saved in the app, used until the live lists load (or when offline). */
export const FALLBACK_HOME: HomeLists = {
  mostRecent,
  fieldTested,
  guides,
};

/** Parse one post card from the home page's post grids. */
function parseCard(block: string): Article | null {
  const titleA = /<h\d[^>]*class="[^"]*uagb-post__title[^"]*"[^>]*>\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(block);
  if (!titleA) return null;
  return {
    url: titleA[1],
    title: decode(titleA[2]),
    image: /<img[^>]*\ssrc="([^"]+)"/i.exec(block)?.[1] ?? site.logo,
    author: decode(/class="uagb-post__author"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i.exec(block)?.[1] ?? ''),
    date: decode(/<time[^>]*class="uagb-post__date"[^>]*>([\s\S]*?)<\/time>/i.exec(block)?.[1] ?? ''),
  };
}

/**
 * Split the home page at its section headings (<h2 class="uagb-ifb-title">) and read the
 * post cards under each. Returns null if the page layout isn't recognised.
 */
export function parseHome(html: string): HomeLists | null {
  const headingRe =
    /(?:<h4 class="uagb-ifb-title-prefix">([\s\S]*?)<\/h4>\s*)?<h2 class="uagb-ifb-title">([\s\S]*?)<\/h2>/gi;
  const heads: { prefix?: string; title: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = headingRe.exec(html))) {
    heads.push({
      prefix: m[1] ? decode(m[1]) : undefined,
      title: decode(m[2]),
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  const sections = heads.map((h, i) => {
    const region = html.slice(h.end, heads[i + 1]?.start ?? html.length);
    const cards = region.split(/<article class="uagb-post__inner-wrap">/i).slice(1);
    return { ...h, articles: cards.map(parseCard).filter((a): a is Article => !!a) };
  });

  const find = (re: RegExp) => sections.find((s) => re.test(s.title) || (s.prefix && re.test(s.prefix)));
  const recent = find(/most recent/i);
  const tested = find(/field tested/i);
  const ourGuides = find(/our guides/i);

  if (!recent?.articles.length) return null;
  return {
    mostRecent: recent.articles,
    fieldTested: tested?.articles.length
      ? { title: tested.prefix ?? 'Field Tested', category: tested.title, articles: tested.articles }
      : FALLBACK_HOME.fieldTested,
    guides: ourGuides?.articles.length ? ourGuides.articles : FALLBACK_HOME.guides,
  };
}
