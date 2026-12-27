import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {readFileSync, mkdirSync} from 'node:fs';
import {createStats, validEvent} from './stats.mjs';

const port = Number(process.env.PORT || 4173);
const enabled = process.env.STUDY_STATS === '1';
const origin = 'http://127.0.0.1:' + port;
const files = ['index.html','app.mjs','storage.mjs','quiz.mjs','bank.mjs','study.mjs','cloze.mjs',
  'question-quality.mjs','theme.mjs','dock.mjs','newyear.mjs','style.css','season.css','newyear.css',
  'tower.svg','skyline.svg','manifest.webmanifest','sw.js'];
const types = {html:'text/html',css:'text/css',mjs:'text/javascript',js:'text/javascript',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
const assets = new Map(files.map(file => ['/'+file, readFileSync(new URL('../web/'+file,import.meta.url))]));
let stats;
if (enabled) {
  const folder = new URL('../.runtime/',import.meta.url);
  mkdirSync(folder,{recursive:true,mode:0o700});
  stats = createStats(fileURLToPath(new URL('stats.sqlite',folder)));
}
const server = createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  res.setHeader('Cache-Control','no-store');
  const fail = code => {res.statusCode=code; res.end();};
  if (req.headers.host !== '127.0.0.1:'+port) return fail(403);
  const path = req.url.split('?')[0];
  if (req.method === 'GET') {
    if (path === '/api/config' || path === '/api/stats') {
      res.setHeader('Content-Type','application/json');
      return res.end(JSON.stringify({enabled,...(path === '/api/stats' && enabled ? stats.summary() : {})}));
    }
    const file = path === '/' ? '/index.html' : path;
    if (!assets.has(file)) return fail(404);
    res.setHeader('Content-Type',types[file.split('.').pop()]+'; charset=utf-8');
    return res.end(assets.get(file));
  }
  if (!enabled || req.method !== 'POST' || path !== '/api/stats') return fail(404);
  if (req.headers.origin !== origin || req.headers['content-type'] !== 'application/json') return fail(403);
  let body = '';
  try {
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 256) return fail(413);
    }
    const event = JSON.parse(body);
    if (!validEvent(event)) return fail(400);
    stats.record(event);
    fail(204);
  } catch (error) { fail(error instanceof SyntaxError ? 400 : 500); }
});
server.listen(port,'127.0.0.1',()=>console.log(origin));
