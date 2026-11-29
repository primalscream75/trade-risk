'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync('index.html','utf8'),service=fs.readFileSync('sw.js','utf8');
let total=0;function check(v,m){assert.ok(v,m);total++;}
check(/1\.15\.1-rc1/.test(html),'version label');
const src=[...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)].map(m=>m[1]);
check(src.length>=14,'all app modules included');
for(const s of src){check(!/^https?:/.test(s),'no remote app module '+s);check(fs.existsSync(path.join(__dirname,s)),'file exists '+s);check(service.includes("'./"+s+"'"),'PWA caches script '+s);}
const cached=[...service.matchAll(/'\.\/([^']+)'/g)].map(m=>m[1]);
for(const file of cached){check(fs.existsSync(path.join(__dirname,file)),'PWA listed file exists '+file);}
check(src.indexOf('sbi-cash.js')<src.indexOf('sbi-image-ocr.js'),'cash parser loads before OCR');
check(src.indexOf('portfolio.js')<src.indexOf('import.js'),'portfolio API initialized before import');
check(html.includes('id="qualityReport"'),'quality report panel exists');
check(service.includes('trade-risk-v1151rc1'),'fresh PWA cache version');
check(html.includes('name="sbiDisplayedRate"'),'manual SBI ratio form');
check(html.includes('name="sbiRateBasis"'),'rate-type selector exists');
check(html.includes('id="pretradeDetailsContent"'),'detail panel exists');
check(html.includes('id="pretradeNewOrder"'),'safe next order reset exists');
check(html.includes('data-stop-percent="3"'),'quick stop shortcut exists');
check(src.indexOf('pretrade-quick.js')<src.indexOf('pretrade.js'),'quick core load order');
check(src.indexOf('pretrade-view-core.js')<src.indexOf('pretrade.js'),'verdict model available');
check(src.indexOf('sbi-compare.js')<src.indexOf('pretrade.js'),'SBI comparison available before UI');
check(html.includes('id="pretradeThemes"'),'pretrade theme suggestions wired');
check(html.includes('class="pretrade-advanced"'),'advanced fields collapsed');
check(html.includes('data-tab="pretrade" class="active"'),'pretrade stays first');
check(html.includes('id="extraTools"'),'secondary navigation is collapsible');
check(src.indexOf('pretrade-adjust.js')<src.indexOf('pretrade.js'),'share adjustment model loaded before order view');
check(html.includes('class="risk-adjust"')||html.includes('risk-adjust{'),'risk reduction mobile styling exists');
check(html.includes('min-height:44px'),'mobile touch targets at least 44px');
check(html.includes('data-tab="portfolio"'),'portfolio remains easy to reach');
console.log('PASS '+total+' release/static integrity checks');
