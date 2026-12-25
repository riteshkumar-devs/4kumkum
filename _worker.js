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


const countdownTemplate = "<!doctype html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <meta name=\"theme-color\" content=\"#190e16\">\n  <meta name=\"google-site-verification\" content=\"8-WFj_2IJHgbrpkwex7hRqZDUW6hHDEqG-xCgy-enZM\">\n  <link rel=\"icon\" type=\"image/svg+xml\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23190e16'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-size='36' fill='%23ecc196'%3E%E2%99%A1%3C/text%3E%3C/svg%3E\">\n  <title>4kumkum · Kumkum by Me (kumkumbyme) | Birthday Countdown</title>\n  <meta name=\"description\" content=\"Kumkum by Me (kumkumbyme) is Ritesh’s birthday surprise for Kumkum. Follow the 4kumkum countdown to midnight on 27 December 2026, India time.\">\n  <link rel=\"canonical\" href=\"{{ORIGIN}}/\">\n  <meta property=\"og:title\" content=\"4kumkum · Kumkum by Me (kumkumbyme)\">\n  <meta property=\"og:description\" content=\"A birthday wish for Kumkum, waiting for midnight on 27 December. Part of 4kumkum / kumkumbyme.\">\n  <meta property=\"og:type\" content=\"website\">\n  <meta property=\"og:url\" content=\"{{ORIGIN}}/\">\n  <meta property=\"og:site_name\" content=\"4kumkum\">\n  <meta name=\"twitter:card\" content=\"summary\">\n  <meta name=\"twitter:title\" content=\"4kumkum · Kumkum by Me (kumkumbyme)\">\n  <meta name=\"twitter:description\" content=\"A birthday wish for Kumkum, waiting for midnight on 27 December.\">\n  <script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"WebSite\",\"name\":\"4kumkum\",\"alternateName\":[\"kumkumbyme\",\"Kumkum by Me\",\"4UKumkum\"],\"url\":\"{{ORIGIN}}/\"}</script>\n  <noscript><meta http-equiv=\"refresh\" content=\"{{SECONDS}};url=/\"></noscript>\n  <style>\n    * { box-sizing:border-box }\n    html { color-scheme:dark; background:#190e16 }\n    body { margin:0; min-height:100vh; min-height:100svh; display:grid; place-items:center; padding:24px; text-align:center;\n      color:#ffecdf; background:radial-gradient(ellipse at 50% 26%,#532438 0,transparent 64%),#190e16;\n      font:16px/1.55 system-ui,sans-serif }\n    main { width:min(100%,42rem) }\n    .brand { color:#ecc196; letter-spacing:.18em; font-size:14px }\n    h1 { font:italic 600 clamp(42px,9vw,86px)/1.04 Georgia,serif; margin:18px 0 }\n    .date { color:#eac8cb }\n    .clock { display:grid; grid-template-columns:repeat(4,1fr); gap:clamp(5px,2vw,16px); margin:32px auto; max-width:520px }\n    .clock span { display:grid; padding:12px 2px; border-block:1px solid #cc9b8b55 }\n    b { font:500 clamp(28px,8vw,60px)/1.15 Georgia,serif; font-variant-numeric:tabular-nums }\n    small { font-size:12px; color:#e9c1b2 }\n    .wish { color:#e4bac8; font:italic 18px/1.5 Georgia,serif }\n  </style>\n</head>\n<body>\n  <main>\n    <div class=\"brand\">4kumkum</div>\n    <h1>Kumkum by Me</h1>\n    <p class=\"date\">A birthday surprise for Kumkum opens<br><time datetime=\"{{RELEASE}}\">27 December 2026 at midnight, India time</time>.</p>\n    <div class=\"clock\" role=\"timer\" aria-label=\"Time until the birthday surprise\" aria-live=\"off\">\n      <span><b>{{D}}</b><small>Days</small></span><span><b>{{H}}</b><small>Hours</small></span>\n      <span><b>{{M}}</b><small>Minutes</small></span><span><b>{{S}}</b><small>Seconds</small></span>\n    </div>\n    <p class=\"wish\">For you, Kumkum. May 2027 bring you even more reasons to smile.<br>— Ritesh</p>\n  </main>\n  <script>\n    const digits = document.querySelectorAll('.clock b');\n    let end = performance.now() + {{REMAINING}};\n    let timer, checking = false;\n    async function sync() {\n      if (checking) return;\n      checking = true;\n      let retry = false;\n      try {\n        const response = await fetch('/release-status', {cache:'no-store'});\n        if (!response.ok) throw Error();\n        const state = await response.json();\n        if (state.open) { location.replace('/'); return; }\n        end = performance.now() + state.remaining;\n      } catch { retry = true; }\n      finally { checking = false; }\n      clearTimeout(timer);\n      timer = setTimeout(retry ? sync : tick, retry ? 2000 : 0);\n    }\n    function tick() {\n      const seconds = Math.max(0, Math.ceil((end-performance.now())/1000));\n      const values = [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];\n      values.forEach((value,i) => { digits[i].textContent = String(value).padStart(2,'0'); });\n      if (!seconds) { sync(); return; }\n      clearTimeout(timer);\n      timer = setTimeout(tick, Math.min(1000, end-performance.now()));\n    }\n    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });\n    window.addEventListener('pageshow', event => { if (event.persisted) sync(); });\n    tick();\n  </script>\n</body>\n</html>\n\r\n";
export default { fetch(request, env) { return routeRelease(request, env.ASSETS, countdownTemplate); } };
