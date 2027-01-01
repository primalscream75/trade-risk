'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync('index.html','utf8'),service=fs.readFileSync('sw.js','utf8');
let total=0;function check(v,m){assert.ok(v,m);total++;}
const version=html.match(/TRADE RISK MANAGER \/ (\d+)\.(\d+)\.(\d+)-rc(\d+)/);
check(!!version,'version label');
const readme=fs.readFileSync('README.md','utf8');
check(readme.startsWith('# 株トレード防衛 Ver.'+version.slice(1,4).join('.')+' RC'+version[4]),'README version agrees with UI');
const src=[...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)].map(m=>m[1]);
check(src.length>=14,'all app modules included');
for(const s of src){check(!/^https?:/.test(s),'no remote app module '+s);check(fs.existsSync(path.join(__dirname,s)),'file exists '+s);check(service.includes("'./"+s+"'"),'PWA caches script '+s);}
const cached=[...service.matchAll(/'\.\/([^']+)'/g)].map(m=>m[1]);
for(const file of cached){check(fs.existsSync(path.join(__dirname,file)),'PWA listed file exists '+file);}
check(src.indexOf('sbi-cash.js')<src.indexOf('import.js'),'cash parser loads before manual/text importer');
check(!src.includes('sbi-image-ocr.js')&&!service.includes("'./sbi-image-ocr.js'"),'paused image OCR implementation not loaded or precached');
check(fs.existsSync('sbi-image-ocr.js'),'image OCR source retained for tests and eventual audited restoration');
check(src.indexOf('portfolio.js')<src.indexOf('import.js'),'portfolio API initialized before import');
check(src.indexOf('price-update-core.js')<src.indexOf('portfolio-core.js'),'quote provenance helper initialized before consumers');
check(src.indexOf('portfolio-core.js')<src.indexOf('pretrade-view-core.js')&&src.indexOf('pretrade-view-core.js')<src.indexOf('dashboard.js'),'read-only event helper loaded before holding dashboard');
check(html.includes('name="quoteObservation"'),'explicit manual price observation input');
const pausedOCR=fs.readFileSync('import.js','utf8');
check(/<input id="importFiles"[^>]* disabled>/.test(html)&&/<button[^>]*id="importScan" disabled>/.test(html),'image OCR inputs disabled in initial HTML');
check(!/https?:\/\/|createWorker\(|loadOCR\(|SbiImageOcr\.parseFile\(/.test(pausedOCR),'paused import handler has no external code or image worker path');
check(pausedOCR.includes("$('importScan').onclick=()=>p(OCR_PAUSED)"),'programmatic OCR click remains blocked');
check(pausedOCR.includes("$('importParse').onclick")&&pausedOCR.includes("$('importAddRow').onclick")&&pausedOCR.includes('BatchCore.checkDrafts'),'local text/manual candidate and validation retained');

check(fs.readFileSync('app.js','utf8').includes("!['importFiles','backupFile','dashboardStopDistance','bulkPriceTime'].includes(e.id)"),'temporary stop distance and candidate price observation time excluded from generic settings hydration and persistence');
check(fs.readFileSync('app.js','utf8').includes("e.id!=='periodHoldingsConfirm'"),'ephemeral period holdings confirmation excluded from saved settings');
check(html.includes('id="qualityReport"'),'quality report panel exists');
check(service.includes("CACHE='trade-risk-v"+version.slice(1,4).join('')+'rc'+version[4]+"'"),'PWA cache version agrees with UI');
check(service.includes("new Request(f,{cache:'reload'})"),'precache bypasses stale browser HTTP cache on app-shell updates');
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
check(html.includes('data-tab="dashboard" class="active" aria-current="page"'),'Today dashboard starts active');
check(html.match(/<nav[^>]*>[\s\S]*?<\/nav>/)?.[0].match(/data-tab=/g)?.length===5,'five major navigation entries');
check(html.includes('id="extraTools"'),'secondary navigation is collapsible');
check(src.indexOf('pretrade-adjust.js')<src.indexOf('pretrade.js'),'share adjustment model loaded before order view');
check(html.includes('class="risk-adjust"')||html.includes('risk-adjust{'),'risk reduction mobile styling exists');
check(html.includes('min-height:44px'),'mobile touch targets at least 44px');
check(html.includes('data-tab="portfolio"'),'portfolio remains easy to reach');
const creditEditSource=fs.readFileSync('portfolio.js','utf8');
check(creditEditSource.includes("invalidateReconciliation(a.id);a.margin=num(raw")&&creditEditSource.includes("invalidateReconciliation(p.account);state.positions=state.positions.filter"),'historical credit presence captured before margin replacement or deletion');
check(creditEditSource.indexOf('Portfolio.money.storableMoney(raw.effective')>=0&&creditEditSource.indexOf('Portfolio.money.storableMoney(raw.effective')<creditEditSource.indexOf('invalidateReconciliation(a.id);a.margin=num(raw'),'margin raw precision validation precedes historical marker invalidation and commit');
check(creditEditSource.includes("source:'manual-comparison'};\n  delete a.creditHistoryRequired;"),'only successful explicit comparison removes historical marker');
console.log('PASS '+total+' release/static integrity checks');

