"""Rescore saved raw synthetic OCR outputs without rerunning OCR or altering text."""
import pathlib, re, json,unicodedata
root=pathlib.Path(__file__).parent
def normalize(s):return unicodedata.normalize('NFKC',s).replace(' ','').replace('\t','').replace(',','').replace('\u3000','')
def score(output,truth):
    lines=[normalize(x) for x in output.splitlines()[1:] if normalize(x)]
    blocks={}; duplicates=[];cur=None
    # Date lines begin YYYY/, never treat as a ticker.
    for ln in lines:
        m=re.match(r'^(\d{4})(?![\d/])',ln)
        if m:
            cur=m.group(1)
            if cur in blocks:duplicates.append(cur)
            blocks.setdefault(cur,[])
        if cur:blocks[cur].append(ln)
    fields=['code','name','qty','current','entry','kind','lot'];rows=[]
    for expected in truth['rows']:
        b=blocks.get(expected['code'],[])
        a=re.fullmatch(r'(\d{4})(.*?)(\d+)株([\d.]+)円',b[0]) if b else None
        z=re.fullmatch(r'(\d{4}/\d{2}/\d{2})(買建|売建)([\d.]+)円',b[1]) if len(b)>1 else None
        got=dict(code=expected['code'] if b else None,name=a.group(2) if a else None,qty=int(a.group(3)) if a else None,current=a.group(4) if a else None,entry=z.group(3) if z else None,kind=z.group(2) if z else None,lot=z.group(1) if z else None)
        exact={k:got[k]==expected[k] for k in fields}
        rows.append({'expected':expected,'got':got,'exact':exact,'complete':all(exact.values()) and len(b)==2 and expected['code'] not in duplicates,'raw':b})
    errors=[{'code':r['expected']['code'],'field':k,'expected':r['expected'][k],'got':r['got'][k]} for r in rows for k in fields if not r['exact'][k]]
    header=('合成試験専用・実口座ではありません' in lines and '架空建玉一覧' in lines)
    return {'rows':len(rows),'completeRows':sum(r['complete'] for r in rows),'fields':len(rows)*len(fields),'exactFields':sum(sum(r['exact'].values()) for r in rows),'errors':errors,'unexpectedCodes':sorted(set(blocks)-{r['code'] for r in truth['rows']}),'duplicates':duplicates,'headerExact':header,'wholePageConfirmed':False,'details':rows}
report=json.loads((root/'logs/batch-smoke.json').read_text())
for c in report['cases']:
    c['ocrOriginalScore']=c.pop('ocr',None)
    c['ocrCorrected']=score(c['output'],json.loads((root/'fixtures'/(c['fixture']+'.json')).read_text()))
    x=c['ocrCorrected']
    print(c['fixture'],x['completeRows'],x['rows'],x['exactFields'],x['fields'],'headerExact',x['headerExact'],'errors',x['errors'])
report['scoreNote']='Original scoring accidentally recognized YYYY date lines as codes. Rescoring excludes YYYY/ without altering OCR output or correcting fields. Header and page coverage remain separate.'
(root/'logs/batch-rescored.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
