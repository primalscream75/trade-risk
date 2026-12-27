import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const port=Number(process.env.OCR_SPIKE_PORT||18764);
const assets=JSON.parse(await fs.readFile(path.join(root,'asset-manifest.json'),'utf8'));
const allow=new Set(['/','/index.html','/ocr.js','/asset-manifest.json','/probe-worker.js',...Object.keys(assets).map(x=>'/'+x)]);
for(const f of await fs.readdir(path.join(root,'fixtures')))if(/^synthetic-[a-z0-9-]+\.(png|json)$/.test(f))allow.add('/fixtures/'+f);
const mime={'.js':'text/javascript','.json':'application/json','.html':'text/html','.wasm':'application/wasm','.gz':'application/octet-stream','.png':'image/png'};
const policy="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; img-src 'self' blob:; style-src 'none'; font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; frame-src 'none'";
const server=http.createServer(async(req,res)=>{
 const stamp=new Date().toISOString(), raw=String(req.url||'');
 const locked=await fs.access(path.join(root,'network-locked')).then(()=>true,()=>false);
 // All attempts are recorded; this server is for synthetic-only tests.
 await fs.appendFile(path.join(root,'logs/server-requests.jsonl'),JSON.stringify({stamp,method:req.method,url:raw,locked})+'\n');
 res.setHeader('Content-Security-Policy',policy);
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(locked||req.method!=='GET'||!allow.has(raw)){res.writeHead(403);res.end('blocked');return}
 try{const file=path.join(root,raw==='/'?'index.html':raw.slice(1)); const body=await fs.readFile(file);res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(body)}
 catch{res.writeHead(404);res.end('missing');}
});
server.listen(port,'127.0.0.1',()=>console.log('SYNTHETIC-ONLY OCR test http://127.0.0.1:'+port));
