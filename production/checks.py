import json
from pathlib import Path
import numpy as np,soundfile as sf,soxr
from scipy import signal
from mixdown import lufs,dbfs
from instruments import R
from arrangements import songs
lines=[]
for i,s in songs.items():
    no=f'{i:02}';d=json.loads(Path(f'analysis/{no}-master.json').read_text())
    bed,sr=sf.read(f'mix/{no}-beat.mp3',dtype='float32')
    vox,vr=sf.read(f'mix/{no}-voice.mp3',dtype='float32')
    out,mr=sf.read(f'masters/{no}.mp3',dtype='float32')
    assert sr==vr==mr==R and len(bed)==len(vox)==len(out)==s.length*R
    assert np.isfinite(out).all()
    mix=bed+vox[:,None]
    # Compare using stereo per-channel rather than a mono fold-down.
    peak=max(dbfs(soxr.resample(x, R,R*3)) for x in [mix,out])
    loud=lufs(mix); master=lufs(out)
    active=vox!=0
    region=np.zeros(len(bed),bool)
    diffs=[]
    for a,b in d['phrase_windows']:
        seg=slice(round(a*R),round(b*R))
        region[seg]=True
        diffs.append(round(lufs(vox[seg])+3.0103-lufs(bed[seg]),2))
    matching=lufs(vox[region])+3.0103-lufs(bed[region])
    bass,noise=signal.welch(np.mean(bed,axis=1),sr,nperseg=4096)
    bands=[10*np.log10(np.sum(noise[(bass>=a)&(bass<b)])) for a,b in [(25,140),(140,600),(600,2000),(2000,6000),(6000,15000)]]
    sfx=bed.mean(axis=1)
    windows=sfx[:len(sfx)//R*R].reshape(-1,R)
    levels=20*np.log10(np.std(windows,axis=1)+.0001)
    rng=np.percentile(levels,95)-np.percentile(levels,5)
    print(no,'master + game',round(master,2),round(loud,2),'peak',round(peak,2),'V-M',round(matching,2),diffs,'range',round(rng,1),'bands',np.round(np.asarray(bands)-bands[1],1),flush=True)
    lines.append([no,len(bed)/sr,round(master,3),round(loud,3),round(peak,2),round(matching,2),diffs,round(float(rng),1)])
Path('analysis/qc.json').write_text(json.dumps(lines))
