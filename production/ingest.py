from pathlib import Path
import numpy as np
import sys, subprocess, hashlib, json
from scipy import signal
import soundfile as sf

path=Path(sys.argv[1]) if len(sys.argv)>1 else Path('origin')
a=Path(sys.argv[2]) if len(sys.argv)>2 else path
paths=['degaulle_paris_libere','degaulle_je_vous_ai_compris','degaulle_quebec_libre','veil_ivg','mitterrand_10_mai','badinter_abolition','chirac_bruit_odeur','chirac_notre_maison_brule','villepin_onu_irak','sarkozy_casse_toi','hollande_moi_president','melenchon_republique_cest_moi','macron_en_guerre']
def read(p):
    data=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ar','32000','-ac','1','-'])
    return np.frombuffer(data,dtype='<f4').copy()
def checksum(f):return hashlib.sha256(f.read_bytes()).hexdigest()
Path('archives').mkdir(exist_ok=True)
manifest={}
for i,name in enumerate(paths,1):
    f=path/(name+'.mp3')
    files=[f]
    x=read(f)
    if i in (2,13):
        f2=a/(('degaulle_compris' if i==2 else 'macron_guerre')+'.mp3')
        files.append(f2)
        x=np.concatenate([x,np.zeros(70*32000-len(x),'f'),read(f2)])
    x=x/max(1,np.max(np.abs(x))/.96)
    sf.write(f'archives/{i:02}.flac',x,32000,subtype='PCM_24')
    manifest[str(i)]={f.name:checksum(f) for f in files}
    print(i,name,round(len(x)/32000,3),round(np.max(abs(x)),2))
Path('archives/empreintes.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
