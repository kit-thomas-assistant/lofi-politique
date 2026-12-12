from pathlib import Path
import numpy as np, soundfile as sf, shutil,sys,json, re
from arrangements import songs
repo=Path(sys.argv[1])
usa=Path(sys.argv[2])
old=json.loads((usa/'metadata.json').read_text())
us_notes=(usa.parent/'Album/Pistes-et-sources.txt').read_text()
us_parts=re.split(r'\n\d{2}   ',us_notes)[1:]
text=json.loads(Path('notices.json').read_text())
data=[]
def channel(region,n,where,info):
    code=region+f'{n:02}'
    details=json.loads((where/'analysis'/f'{n:02}-master.json').read_text())
    for stem,local in [('beat','instru'),('voice','voix')]:
        src=where/'mix'/f'{n:02}-{stem}.mp3'
        dst=repo/'media/son'/f'{code}-{local}.mp3'
        if not dst.exists() or dst.stat().st_mtime<src.stat().st_mtime:shutil.copy2(src,dst)
    a,sr=sf.read(where/'mix'/f'{n:02}-beat.mp3',dtype='float32')
    q,sr=sf.read(where/'mix'/f'{n:02}-voice.mp3',dtype='float32')
    assert abs(len(a)/sr-details['seconds'])<.01 and len(q)==len(a)
    loud=np.array([np.sqrt(np.mean(chunk**2)) for chunk in np.array_split(a+q[:,None],240)])
    peaks=[int(np.clip(i,5,100)) for i in (loud/np.percentile(loud,99))**.81*100]
    data.append({**info,'id':code,'region':region,'year':int(info['date'][-4:]),'duration':details['seconds'],'bpm':details['bpm'],
        'windows':[[round(t,3) for t in p] for p in details['phrase_windows']],'wave':peaks})
for n,meta in enumerate(text['fr'],1):
    score=songs[n]
    speech=score.voice[meta.pop('phrase')][0]
    meta.update(cue=round(max(0,speech*240/score.bpm-.15),2),solo=round(max(0,meta.pop('bar')*240/score.bpm-.1),2),musicTitle=score.texture)
    channel('fr',n,Path('.'),meta)
for n,meta in enumerate(text['us'],1):
    track=old[n-1]
    meta.update({k:track[k] for k in ['title','artist','place','date','color','detail','cue','solo','instruments']})
    raw=us_parts[n-1].splitlines()
    source=next(x for x in raw if x.startswith('Archive ·')).split(' · ')[1]
    if 'upload.wikimedia.org' in source:source='https://commons.wikimedia.org/wiki/File:'+source.split('/')[-1-int('/transcoded/' in source)]
    if n==7:meta.update(otherName='Miller Center',otherSource=raw[6].split(' ')[-1])
    meta.update(sourceName='Wikimedia Commons',source=source,production=raw[3],musicTitle='History on Vinyl · '+f'{n:02}')
    channel('us',n,usa,meta)
assert all(d['source'].startswith('https:') and d['cue']<d['duration'] and d['solo']<d['duration'] for d in data)
(repo/'app/catalogue.js').write_text('// Données et enveloppes sonores calculées depuis les pistes stéréo.\nexport const channels = '+json.dumps(data,ensure_ascii=False,indent=2).replace('"wave": [\n','"wave": [\n').replace(',\n      ',',\u0020')+';\n')
Path('catalogue.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
for d in data:print(d['id'], d['title'],d['bpm'],d['duration'],d['source'][:30], d.get('otherSource',''))
