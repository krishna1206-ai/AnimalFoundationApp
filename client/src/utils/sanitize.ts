/**
 * Make admin-written post HTML safe to display: removes scripts, embeds, event handlers
 * and javascript: links, and keeps only harmless inline styles (colour, alignment, weight…)
 * so the formatting chosen in the admin editor still shows.
 */
const ALLOWED_STYLE = new Set([
  'color',
  'background-color',
  'text-align',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-decoration-line',
]);

function cleanStyle(style: string): string {
  return style
    .split(';')
    .map((d) => d.trim())
    .filter((d) => {
      const [prop, ...rest] = d.split(':');
      const value = rest.join(':').toLowerCase();
      return (
        prop &&
        ALLOWED_STYLE.has(prop.trim().toLowerCase()) &&
        !/url\(|expression|javascript:/.test(value)
      );
    })
    .join('; ');
}

export function sanitizeHtml(html: string): string {
  return (
    html
      // dangerous elements, with their content
      .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '')
      // dangerous elements without closing tag
      .replace(/<(script|iframe|object|embed|link|meta|base|form|input|button|textarea|select)\b[^>]*>/gi, '')
      .replace(/<\/(form|button|textarea|select)>/gi, '')
      // event handlers: onclick=, onerror=, …
      .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      // javascript:/data: URLs in links and images (allow https/http/mailto/tel only)
      .replace(
        /\s(href|src)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
        (_m, attr: string, _q, d1?: string, d2?: string, d3?: string) => {
          const url = (d1 ?? d2 ?? d3 ?? '').trim();
          return /^(https?:|mailto:|tel:)/i.test(url) ? ` ${attr}="${url.replace(/"/g, '&quot;')}"` : '';
        },
      )
      // keep only safe inline styles
      .replace(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi, (_m, _q, d1?: string, d2?: string) => {
        const s = cleanStyle(d1 ?? d2 ?? '');
        return s ? ` style="${s.replace(/"/g, '&quot;')}"` : '';
      })
  );
}
