"""Sampler and synthesizers for the ten History on Vinyl arrangements."""
from functools import lru_cache
from pathlib import Path
import math
import re
import numpy as np
from scipy import signal
import soundfile as sf
import soxr

R = 32000
T = math.tau
def db(d): return 10 ** (d / 20)
def filt(a, hz, kind='lowpass', order=2):
    return signal.sosfilt(signal.butter(order, hz, kind, fs=R, output='sos').astype('f'), a, axis=0).astype('f')

def fade(a, attack=0, release=.01):
    for sec, desc in ((attack,False),(release,True)):
        m=min(round(sec*R),len(a))
        if m:
            curve=np.sin(np.linspace(0,math.pi/2,m,dtype='f'))**2
            if desc: (a[-m:] if a.ndim==1 else a[-m:,:]).__imul__(curve[::-1] if a.ndim==1 else curve[::-1,None])
            else: a[:m]*=curve if a.ndim==1 else curve[:,None]
    return a

def normalize(a, peak=.24, rms=.085, duration=.18):
    """Keep attack and mid-note levels in range, retaining the natural decay."""
    level=np.sqrt(np.mean(a[:round(duration*R)]**2))
    return a*min(peak/(np.max(np.abs(a))+.00001),rms/(level+.00001))

def noteid(name):
    m=re.match('([A-G])([#sb]?)(-?[0-9])',name)
    return 12*(int(m[3])+1)+[0,2,4,5,7,9,11]['CDEFGAB'.index(m[1])]+{'#':1,'s':1,'b':-1,'':0}[m[2]]

library = {}
for inst,sub in [('pno','meta-piano'),('ny','meta-nylon-guitar'),('steel','meta-steel-guitar'),
                 ('fm','fm'),('vib','vibes'),('harp','harp'),('sax','sax'),('mar','marimba')]:
    for file in sorted(Path('instruments',sub).glob('*')):
        note=re.search(r'_([A-G][#s]?\d)_',file.name)
        if note is None: continue
        key=inst+('2' if inst=='pno' and 'Vel02' in file.name else '')
        library.setdefault(key,{})[noteid(note[1])+(12 if inst in ('vib','harp','sax','mar') else 0)]=file
drums={}
for kit,folder in [('jaz','virtuosity-jazz'),('brush','swirly-brushes'),('funk','gogodze-seventies'),('per','virtuosity-percussion')]:
    for path in Path('instruments',folder).rglob('*.wav'):
        name=path.stem.split(' - ')[-1]
        name,_,vol=name.partition(' (')
        drums.setdefault((kit,name),{})[vol.strip(')') or 'medium']=path

def load(file, seconds=5):
    with sf.SoundFile(str(file)) as f:
        data=f.read(round(seconds*f.samplerate),dtype='float32',always_2d=True)
        a=soxr.resample(data.mean(axis=1),f.samplerate,R,quality='HQ')
    start=np.argmax(np.abs(a)>max(np.abs(a))*.028)
    a=a[max(0,start-round(.003*R)):].copy()
    return fade(a,.001,.04)

@lru_cache(maxsize=256)
def sample(inst,note):
    bank=library[inst]
    base=min(bank,key=lambda x:abs(x-note))
    a=load(bank[base])
    # Median pitch of the attack and two sustain windows, in cents.
    # Leave natural small fluctuations in place. Some upper nylon samples sit
    # almost one third of a semitone below the matching piano and bass.
    nylon={42:-25,51:-8,54:-24,63:-11,66:-23,69:-30,72:-29,75:-24,78:-24,81:-30}
    cents=nylon.get(base,0) if inst=='ny' else {54:-12,78:-8}.get(base,0) if inst=='steel' else 0
    if base!=note or cents: a=soxr.resample(a, R, R*2**(((base-note)*100+cents)/1200),quality='HQ')
    freq=440*2**((note-69)/12)
    if inst=='sax':
        a=filt(a,1480+freq)
        a=fade(a,.033)
    if inst in ('vib','mar'): a=filt(a,3000)
    if inst.startswith('pno'): a=filt(a,2900)
    if inst in ('ny','steel'): a=filt(a,4400 if inst=='steel' else 3200)
    a=filt(a, min(freq*.8,115),'highpass')
    return normalize(a,.30,.080,.25)

@lru_cache(maxsize=180)
def drum(kit,name,vol='medium',tune=0):
    options=drums[kit,name]
    path=options.get(vol,options.get('medium',next(iter(options.values()))))
    a=load(path,2.4)
    if tune: a=soxr.resample(a,R, R*2**(-tune/12),quality='HQ')
    # A gentle reduction in cymbal harshness before bus EQ.
    a=filt(a, 7800 if name in ('Closed Hat','Tight Hat','Half Hat','Open Hat') else 11500)
    return normalize(a,.55,.13,.09)

def tbase(sec): return np.arange(max(1,round(R*sec)),dtype='f')/R

@lru_cache(maxsize=220)
def synth(kind,midi):
    # Detune the higher partials slightly. Tines decay much faster than the body.
    f=440*2**((midi-69)/12)
    t=tbase(4.5 if kind!='bass' else 3.8)
    p=T*t*f
    if kind=='rh':
        d=.0022*np.sin(t*T*1.09)+.00085*np.sin(t*T*5.25)
        b=p+T*f*d*.24
        x=np.sin(b+(.61*np.exp(-t*5.3)+.09)*np.sin(2.005*p))
        x+=.24*np.sin(b*2.002+.16)*np.exp(-2.2*t)+.18*np.sin(5.012*b)*np.exp(-6.3*t)
        x+=.042*np.sin(12.05*b)*np.exp(-11*t)
        x*=np.exp(-(.73+.00046*f)*t)*(.95+.05*np.cos(t*T*4.25))
        attack=.005
    elif kind=='pad':
        x=(np.sin(p*.9975)+np.sin(p*1.002)+np.sin(p)*1.5+.23*np.sin(2*p)+.075*np.sin(3*p))
        x*=np.exp(-.32*t)*(.95+.05*np.sin(t*T*1.83))
        attack=.22
    elif kind=='bass':
        b=p+.62*(1-np.exp(-53*t))+.042*np.sin(23*t)
        x=(np.sin(b)+(.34+.16*np.exp(-6*t))*np.sin(2*b+.5)+.22*np.sin(3*b+.7)*np.exp(-4*t)+.094*np.cos(4*b)*np.exp(-6*t))
        x=np.tanh(1.05*x+.12*np.sin(p*8.01)*np.exp(-32*t))*np.exp(-1.22*t)
        attack=.008
    elif kind=='organ':
        # A soft 8-foot drawbar tone, percussion and a slowly rotating speaker.
        rot=T*1.14*t
        b=p+.00036*T*f*np.sin(rot)
        x=np.sin(b)+.41*np.sin(b*2+.11)+.13*np.sin(3*b-.08)+.12*np.sin(b*.5)
        x+=.43*np.sin(b*3)*np.exp(-13*t)
        x=np.tanh(.94*x)*(.92+.08*np.cos(rot))*np.exp(-t*.46)
        attack=.007
    elif kind=='pulse':
        x=signal.sawtooth(p*.997,.5)+.9*signal.sawtooth(p*1.004,.38)+.31*np.sin(p*2+.5)
        x=filt(x.astype('f'),1800)
        x*=np.exp(-1.55*t)
        attack=.017
    elif kind=='glass':
        b=p+.053*np.sin(28*t)
        x=(np.sin(b)+.21*np.cos(3.003*b)*np.exp(-2*t)+.09*np.sin(5.033*b)*np.exp(-5*t))*np.exp(-2.21*t)
        attack=.009
    else: raise ValueError(kind)
    return normalize(fade(x.astype('f'),attack,.09),.27,.079,.35)

def key(inst,midi,duration):
    if inst in library: src=sample(inst,midi)
    else: src=synth(inst,midi)
    rel={'bass':.05,'sax':.11,'pad':.53,'vib':.34,'glass':.42,'mar':.16,'pulse':.19,'ny':.105,'steel':.145}.get(inst,.215)
    return fade(src[:max(1,round((duration+rel)*R))].copy(),0,rel)

def thump():
    t=tbase(.38)
    return fade((np.sin(T*(51*t+2.18*(1-np.exp(-42*t))))*np.exp(-12*t)).astype('f'),.002,.08)*.43

def pan(x):
    theta=(x+1)*math.pi/4
    return np.array([math.cos(theta),math.sin(theta)],dtype='f')

def add(stereo,mono,when,gain,loc):
    start=round(when*R)
    if start<0:
        mono=mono[-start:]; start=0
    count=min(len(mono),len(stereo)-start)
    if count>0: stereo[start:start+count]+=mono[:count,None]*(pan(loc)*gain)
