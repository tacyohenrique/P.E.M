/** PEM-051: cold, same-origin JavaScript measurement against isolated local production builds. */
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import {assertInitialJsBudget,MAX_ENCODED_BYTES} from './initial-js-budget.mjs';
import { gzipSync } from 'node:zlib';

const args = process.argv.slice(2);
const staticMode=args.includes('--static');
const origins = args.filter(value=>value!=='--static');
if (!origins.length || origins.length > 2) throw new Error('Usage: node scripts/measure-initial-js.mjs http://127.0.0.1:4280 [http://127.0.0.1:4281]');
const path = '/demonstracao';
const browser = staticMode?null:await chromium.launch({ executablePath: process.env.PEM_CHROMIUM_PATH || undefined });
function local(origin){
  const url=new URL(origin);
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.protocol==='http:','Use a local production build, never the live portal');
  return url;
}
async function measureStatic(origin){
  const url=local(origin);
  const page=await fetch(new URL(path,url),{redirect:'error'});
  assert.ok(page.ok,'Local production HTML was not available');
  const html=await page.text();
  // HTML script src and script preloads only. Client navigation and hydration can fetch more.
  const sources=new Map();
  for(const tag of html.matchAll(/<(?:script|link)\b[^>]*>/gi)){
    if(/^<link/i.test(tag[0])&&!/\bas=["\x27]script["\x27]/i.test(tag[0]))continue;
    const attr=tag[0].match(/\b(?:src|href)=["\x27]([^"\x27]+)["\x27]/i);
    if(!attr)continue;
    const src=new URL(attr[1],url);
    if(src.origin===url.origin&&src.pathname.endsWith('.js')){const legacy=/\bnomodule\b/i.test(tag[0]);sources.set(src.href,legacy&&(sources.get(src.href)??true));}
  }
  assert.ok(sources.size>0,'No script references in HTML');
  let decodedBodyBytes=0,gzipEstimateBytes=0,modernDecodedBodyBytes=0,modernGzipEstimateBytes=0;
  for(const [src,legacy] of sources){const r=await fetch(src,{redirect:'error'});assert.ok(r.ok,'Script response unavailable');const body=Buffer.from(await r.arrayBuffer());const gzipBytes=gzipSync(body).length;decodedBodyBytes+=body.length;gzipEstimateBytes+=gzipBytes;if(!legacy){modernDecodedBodyBytes+=body.length;modernGzipEstimateBytes+=gzipBytes;}}
  return {route:path,chunks:sources.size,decodedBodyBytes,gzipEstimateBytes,modernDecodedBodyBytes,modernGzipEstimateBytes,legacyChunks:[...sources.values()].filter(Boolean).length,encodedBodyBytes:null,limitation:'HTML references only; no hydration, interaction, LCP or actual encoded transfer measurement'};
}
async function measure(origin) {
  const url = local(origin);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  try {
    await ctx.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
    const page = await ctx.newPage();
    const bodies = new Map();
    page.on('response', response => {
      if (response.request().resourceType() === 'script' && new URL(response.url()).origin === url.origin && response.ok()) {
        bodies.set(response.url(), response.body().then(body => body.byteLength));
      }
    });
    await page.goto(new URL(path, url).href, { waitUntil: 'networkidle' });
    await page.locator('#main[aria-busy=false]').waitFor();
    await page.waitForLoadState('networkidle');
    const initial = [...bodies.keys()];
    const decoded = await Promise.all(initial.map(key => bodies.get(key)));
    const sizes = await page.evaluate(urls => {
      const byName = new Map(performance.getEntriesByType('resource').map(entry => [entry.name, entry]));
      return urls.map(name => ({ encoded: byName.get(name)?.encodedBodySize ?? null, decoded: byName.get(name)?.decodedBodySize ?? null }));
    }, initial);
    const measured = sizes.every(size => size.encoded !== null && size.encoded > 0);
    assert.ok(initial.length > 0 && decoded.every(bytes => bytes > 0), 'No scripts captured');
    await page.goto(new URL('/demonstracao/acervo', url).href, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Acervo organizado.' }).waitFor();
    await page.waitForLoadState('networkidle');
    const extra = [...bodies.keys()].filter(name => !initial.includes(name));
    const extraBody = await Promise.all(extra.map(key => bodies.get(key)));
    return {route:path, chunks:initial.length, decodedBodyBytes:decoded.reduce((n,b)=>n+b,0), encodedBodyBytes:measured?sizes.reduce((n,s)=>n+s.encoded,0):null, cache:'fresh context; service worker blocked', additionalAcervoChunks:extra.length, additionalAcervoDecodedBytes:extraBody.reduce((n,b)=>n+b,0), timingEncodingsMeasured:measured};
  } finally { await ctx.close(); }
}
try {
  const results=[];
  for(const origin of origins) results.push(await (staticMode?measureStatic(origin):measure(origin)));
  const method=staticMode?'Static same-origin script/preload references in local production HTML; decoded bytes plus gzip estimate (lower bound, not live browser measurement)':'same-origin browser script response bodies; ResourceTiming encoded HTTP bodies; Chromium 390×844, fresh context, production server required';
  const [reference,candidate] = results;
  console.log(JSON.stringify({method,browserVersion:browser?.version()??null,viewport:staticMode?null:{width:390,height:844},reference,candidate:candidate??null,delta:candidate?{decodedBodyBytes:candidate.decodedBodyBytes-reference.decodedBodyBytes,encodedBodyBytes:candidate.encodedBodyBytes!==null&&reference.encodedBodyBytes!==null?candidate.encodedBodyBytes-reference.encodedBodyBytes:null}:null},null,2));
  if(!staticMode) {
    const sample=candidate??reference;
    assertInitialJsBudget(sample.decodedBodyBytes, candidate?reference.decodedBodyBytes:undefined);
    assertInitialJsBudget(sample.encodedBodyBytes, candidate?reference.encodedBodyBytes:undefined, MAX_ENCODED_BYTES);
  }
} finally { await browser?.close(); }
