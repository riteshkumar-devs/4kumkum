import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const output = new URL('cloudflare-dist/', root);
await mkdir(output, {recursive:true});
for (const path of ['index.html','home.html','second.html','third.html','opening','assets','audio']) {
  await cp(new URL(path, root), new URL(path, output), {recursive:true});
}
const routing = await readFile(new URL('cloudflare/release.mjs',root),'utf8');
const template = await readFile(new URL('cloudflare/countdown.html',root),'utf8');
const worker = routing + '\nconst countdownTemplate = ' + JSON.stringify(template) +
  ';\nexport default { fetch(request, env) { return routeRelease(request, env.ASSETS, countdownTemplate); } };\n';
const routes = JSON.stringify({version:1,include:['/*'],exclude:[]});
const notFound = '<!doctype html><html lang="en"><title>Page not found · 4kumkum</title><h1>Page not found</h1><a href="/">Kumkum by Me</a></html>';
for (const dir of [root, output]) {
  await writeFile(new URL('_worker.js',dir), worker);
  await writeFile(new URL('_routes.json',dir), routes);
  await writeFile(new URL('404.html',dir), notFound);
}
console.log('Cloudflare Pages worker files updated in root and:', fileURLToPath(output));

