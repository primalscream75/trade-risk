from PIL import Image,ImageDraw,ImageFont
import json
from pathlib import Path
root=Path(__file__).parent/'fixtures'
root.mkdir(exist_ok=True)
fontpath='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
names=['架空電機','架空食品','架空化学','架空商運','架空製紙']
rows=[dict(code=str(1000+i),name=names[i%5],kind='売建' if i%3==1 else '買建',qty=100*(i+1),entry=f'{500+i*100}.5',current=f'{450+i*100}.0',lot=f'2026/12/{i+1:02}') for i in range(15)]
def draw(n,dark,small=False,cut=False):
    w=1170 if not small else 960
    height=180+n*104
    bg=(18,20,25) if dark else (248,248,248)
    fg='white' if dark else '#111111'
    img=Image.new('RGB',(w,height),bg);d=ImageDraw.Draw(img)
    f=ImageFont.truetype(fontpath,34,index=0)
    fs=ImageFont.truetype(fontpath,29,index=0)
    d.text((20,10),'合成試験専用・実口座ではありません',fill=fg,font=f)
    d.text((20,70),'架空建玉一覧',fill=fg,font=f)
    for i,r in enumerate(rows[:n]):
        y=145+i*104
        d.line((0,y-10,w,y-10),fill='#666666',width=2)
        d.text((20,y),r['code']+' '+r['name'],fill=fg,font=fs)
        d.text((20,y+45),r['lot']+' '+r['kind'],fill=fg,font=fs)
        d.text((int(w*.45),y),f"{r['qty']:,}株",fill=fg,font=fs)
        d.text((int(w*.7),y),r['current']+'円',fill='#60e094' if dark else '#225544',font=fs)
        d.text((int(w*.7),y+45),r['entry']+'円',fill=fg,font=fs)
    if cut:img=img.crop((0,83,w,height-30))
    base=f"synthetic-{n}-{'dark' if dark else 'light'}{'-small' if small else ''}{'-cut' if cut else ''}"
    img.save(root/(base+'.png'));(root/(base+'.json')).write_text(json.dumps({'synthetic':True,'rows':rows[:n],'cropped':cut},ensure_ascii=False,indent=2))
for n in [1,5,15]:
    for dark in [True,False]:draw(n,dark)
draw(5,True,True);draw(5,True,False,True)
