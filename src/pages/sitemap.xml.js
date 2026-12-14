import { work } from '../data/projects.js';

export function GET({site}) {
  const paths = ['/', ...work.map(({id}) => `/work/${id}/`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => `  <url><loc>${new URL(path, site)}</loc></url>`).join('\n')}
</urlset>`, { headers: {'Content-Type': 'application/xml; charset=utf-8'} });
}
