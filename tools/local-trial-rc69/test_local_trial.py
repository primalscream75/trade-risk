import urllib.request,json,hashlib,http.client
base='http://127.0.0.1:48769'
m=json.load(open('TradeRisk-RC69/ASSET-MANIFEST.json'))
for name,meta in m['assets'].items():
 r=urllib.request.urlopen(base+'/'+name)
 b=r.read();assert r.status==200 and hashlib.sha256(b).hexdigest()==meta['sha256']
 assert hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==meta['gitBlobSha']
 assert "connect-src 'self'" in r.headers['Content-Security-Policy']
for method,path,host,origin,status in [('GET','/../ASSET-MANIFEST.json',None,None,404),('GET','/ASSET-MANIFEST.json',None,None,404),('GET','/fixtures/fabricated-plan-history.json',None,None,404),('GET','/fabricated-plan-history.json',None,None,404),('GET','/app/../fixtures/fabricated-plan-history.json',None,None,404),('GET','/?finance=secret',None,None,404),('POST','/',None,None,405),('GET','/','evil.example',None,400),('GET','/',None,'https://evil.example',403),('HEAD','/index.html',None,None,200)]:
 c=http.client.HTTPConnection('127.0.0.1',48769);headers={}
 if host:headers['Host']=host
 if origin:headers['Origin']=origin
 c.request(method,path,headers=headers);r=c.getresponse();assert r.status==status,(path,r.status,status);r.read();c.close()
print('PASS all',len(m['assets']),'exact runtime assets, allowlist/path, Host/Origin rejection, unsupported methods, CSP')

assert len(m['assets'])==77 and m['sourceCommit']=='b61f649112f810485a326463f4b0bee490d2e15b'
