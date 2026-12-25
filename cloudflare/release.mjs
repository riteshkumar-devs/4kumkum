// countdownTemplate is supplied by the Pages build. All requests enter here.
export const releaseAt = '2026-12-27T00:00:00+05:30';

export function routeRelease(request, assets, template, now = Date.now()) {
  const url = new URL(request.url);
  const remaining = Math.max(0, Date.parse(releaseAt) - now);
  const open = remaining === 0;
  const reply = (body, type, status = 200, extra = {}) => new Response(request.method === 'HEAD' ? null : body, {
    status, headers: {'Content-Type': type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', ...extra}
  });
  if (!['GET','HEAD'].includes(request.method)) return reply('', 'text/plain', 405, {Allow:'GET, HEAD'});
  if (url.pathname === '/release-status') return reply(JSON.stringify({open, remaining}), 'application/json', 200, {'X-Robots-Tag':'noindex'});
  if (url.pathname === '/robots.txt') {
    return reply(
      'User-agent: *\nAllow: /\nSitemap: ' + url.origin + '/sitemap.xml\n',
      'text/plain; charset=utf-8',
      200,
      { 'Cache-Control': 'public, max-age=300' },
    );
  }
  if (url.pathname === '/sitemap.xml') {
    const pages = open ? ['/', '/home', '/second', '/third'] : ['/'];
    const locations = pages.map(path => '  <url><loc>' + url.origin + path + '</loc></url>').join('\n');
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      locations +
      '\n</urlset>\n';
    return reply(xml, 'application/xml; charset=utf-8', 200, { 'Cache-Control': 'public, max-age=300' });
  }
  if (open) return assets.fetch(request);
  if (url.pathname !== '/') {
    if (request.headers.get('Accept')?.includes('text/html') || url.pathname.endsWith('.html'))
      return reply('', 'text/plain', 302, {Location:'/'});
    return reply('Available on 27 December.', 'text/plain', 404, {'X-Robots-Tag':'noindex'});
  }
  const seconds = Math.ceil(remaining / 1000);
  const html = template.replaceAll('{{ORIGIN}}', url.origin).replaceAll('{{RELEASE}}', releaseAt)
    .replaceAll('{{SECONDS}}', String(seconds)).replaceAll('{{REMAINING}}', String(remaining))
    .replace('{{D}}', String(Math.floor(seconds / 86400)).padStart(2,'0'))
    .replace('{{H}}', String(Math.floor(seconds / 3600) % 24).padStart(2,'0'))
    .replace('{{M}}', String(Math.floor(seconds / 60) % 60).padStart(2,'0'))
    .replace('{{S}}', String(seconds % 60).padStart(2,'0'));
  return reply(html, 'text/html; charset=utf-8');
}

