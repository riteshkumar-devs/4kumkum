import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { releaseAt, routeRelease } from '../cloudflare/release.mjs';

const template = await readFile(new URL('../cloudflare/countdown.html', import.meta.url),'utf8');
const midnight = Date.parse(releaseAt);
const request = (path, options) => new Request('https://birthday.example'+path, options);
const closed = { fetch() { assert.fail('Birthday content was requested before release'); } };

test('the public countdown is indexable and uses India midnight', async () => {
  assert.equal(new Date(midnight).toISOString(),'2026-12-26T18:30:00.000Z');
  const response = routeRelease(request('/?flower'),closed,template,midnight-12345);
  const html = await response.text();
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.match(html, /<title>4kumkum · Kumkum by Me \(kumkumbyme\)/);
  assert.match(html, /<b>13<\/b><small>Seconds/);
  assert.doesNotMatch(html, /\{\{|assets\/js\/app|<iframe/i);
  const sitemap = await routeRelease(request('/sitemap.xml'),closed,template,midnight-1).text();
  assert.equal((sitemap.match(/<loc>/g)||[]).length,1);
});

test('pages, photos, scripts and ranged audio requests stay gated until the last millisecond', () => {
  for (const path of ['/index.html?flower','/opening/index.html','/home','/third.html','/assets/js/config.js','/assets/images/pic_kumkum/img1.jpg','/audio/birthday-theme.wav','/media/preview.html']) {
    for (const method of ['GET','HEAD']) {
      const response = routeRelease(request(path,{method,headers:{Range:'bytes=0-99'}}),closed,template,midnight-1);
      assert.ok([302,404].includes(response.status), path);
      assert.equal(response.headers.get('Cache-Control'),'no-store');
    }
  }
});

test('at midnight and afterwards the original request goes directly to Pages assets', async () => {
  for (const now of [midnight,midnight+86400000]) {
    const req = request('/index.html?flower');
    const response = routeRelease(req,{fetch(received){assert.equal(received,req);return new Response('flower');}},template,now);
    assert.equal(await response.text(),'flower');
    const status = await routeRelease(request('/release-status'),closed,template,now).json();
    assert.deepEqual(status,{open:true,remaining:0});
  }
});

test('the open countdown tab reloads only when the server confirms midnight', async () => {
  const html = await routeRelease(request('/'), closed, template, midnight-1000).text();
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const digits = [{},{},{},{}], timers = new Map();
  let seq=0,elapsed=0,reloads=0,server=midnight-1000;
  runInNewContext(script,{
    document:{querySelectorAll:()=>digits,addEventListener(){}},window:{addEventListener(){}},
    performance:{now:()=>elapsed}, location:{replace(path){assert.equal(path,'/');reloads++;}},
    setTimeout(fn){timers.set(++seq,fn);return seq;}, clearTimeout(id){timers.delete(id);},
    fetch: async () => routeRelease(request('/release-status'),closed,template,server)
  });
  async function advance(ms) {
    elapsed+=ms;
    const [id,fn]=timers.entries().next().value;
    timers.delete(id); fn();
    await new Promise(resolve=>setImmediate(resolve));
  }
  await advance(1000);
  assert.equal(reloads,0);
  await advance(0);
  server=midnight;
  await advance(1000);
  assert.equal(reloads,1);
});

