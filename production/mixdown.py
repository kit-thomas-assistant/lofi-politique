"""Render the stereo music, mono archive channel and stereo listening masters."""
import json, time, sys, os, math, subprocess
from pathlib import Path
import numpy as np
from scipy import signal, ndimage
import soxr, pyloudnorm
from pedalboard import Reverb, Chorus, Compressor, HighpassFilter, PeakFilter
from instruments import R,T,db,fade,filt,tbase
from players import Players
from arrangements import songs

meter=pyloudnorm.Meter(R)
def lufs(x):return float(meter.integrated_loudness(x))
def match(x,target):return x*db(target-lufs(x))
def dbfs(x):return float(20*np.log10(np.max(np.abs(x))+1e-10))

def effect(x, unit):
    y=unit(np.ascontiguousarray(x.T),R,buffer_size=8192)
    if x.ndim==1:return y.reshape(-1)
    return np.ascontiguousarray(y.T)

def saturation(x,amount=1.2):
    return np.tanh(x*amount)/amount

def air(x, room=.45):
    # Filter out low bloom and add a short early reflection.
    late=effect(filt(x,250,'highpass'),Reverb(room_size=room,damping=.62,wet_level=.41,dry_level=0,width=1))
    return np.roll(filt(late,6900),int(.021*R),axis=0)

def stereo_echo(x,delay):
    y=np.zeros_like(x)
    src=filt(filt(x,420,'highpass'),3500)
    for i,amt in enumerate([.21,.103,.057,.032],1):
        m=int(delay*i*R)
        y[m:,i%2]+=amt*src[:-m].mean(axis=1)
    return y

def masterglue(x, ceiling=-1.42):
    # Linked look-ahead with a smooth release, shared by the two game channels.
    peak=np.max(abs(x),axis=1) if x.ndim>1 else np.abs(x)
    ahead=ndimage.maximum_filter1d(peak,round(.055*R),origin=-int(.008*R))
    gain=np.minimum(1,db(ceiling)/(ahead+1e-6))
    return ndimage.uniform_filter1d(gain,size=round(R*.018))

# High-pass, low-pass, chest, presence, upper mid, and reduction limit in dB.
# The filters on the public-address systems are intentionally narrower.
treatment={
  1: (114,5200,-1.7,1.0,-2.4,5.8), 2:(124,5160,-2.5,1.1,-2.3,5.5),
  3: (108,5800,-2.2,1.3,-1.8,4.6), 4:(96,7090,-1.1,1.5,-1.0,3.8),
  5: (97,7450,-1.5,.9,-1.1,3.1),   6:(75,8230,-1.8,.85,-.8,2.4),
  7: (115,6450,-2.2,1.1,-1.4,4.3), 8:(80,7800,-2.2,1.2,-1.3,2.5),
  9: (95,7510,-2.3,.7,-.9,3.3),   10:(90,7530,-1.6,.65,-1.5,3.0),
  11:(85,8200,-1.7,1.0,-1.3,1.5),12:(115,7000,-1.4,-1.4,-1.9,4.9),
  13:(85,8400,-1.7,.75,-.8,.9)
}

def reduce_steady(x,limit):
    # A gentle adaptive attenuation. Keep at least the given amount
    # of every band so the sound of the hall survives between phrases.
    _,_,X=signal.stft(x,fs=R,nperseg=1024,noverlap=768)
    mag=np.abs(X)
    base=np.percentile(mag,14,axis=1,keepdims=True)
    gain=np.maximum(db(-limit),1-.76*base/(mag+1e-8))
    gain=ndimage.gaussian_filter(gain,(1.8,3.8))
    y=signal.istft(X*gain,fs=R,nperseg=1024,noverlap=768)[1]
    return y[:len(x)].astype('f')

def archive(n,s):
    import soundfile as sf
    src,rate=sf.read(f'archives/{n:02}.flac',dtype='float32')
    assert rate==R
    lo,hi,chest,presence,harsh,limit=treatment[n]
    speech=np.zeros(s.length*R,dtype='f')
    windows=[]
    for bar,a,b in s.voice:
        orig=src[round(a*R):round(b*R)].copy()
        assert abs(len(orig)/R-(b-a))<.002
        t=bar*240/s.bpm
        x=filt(orig,lo,'highpass',3)
        x=reduce_steady(filt(x,hi,'lowpass',3),limit)
        x=effect(x,PeakFilter(cutoff_frequency_hz=315,gain_db=chest,q=.87))
        x=effect(x,PeakFilter(cutoff_frequency_hz=1580,gain_db=presence,q=.76))
        x=effect(x,PeakFilter(cutoff_frequency_hz=3280,gain_db=harsh,q=1.09))
        x=match(x,-21.5)
        x=effect(x,Compressor(threshold_db=-22.5,ratio=2.75 if n in (3,7,12) else 1.94,attack_ms=8,release_ms=142))
        rms=ndimage.uniform_filter1d(x*x,size=int(1.7*R))
        x*=np.clip((.042/(np.sqrt(np.maximum(rms,0))+.003))**.45,.72,1.34)
        tail={(1,28):1.81,(3,16):2.73,(7,13):.81,(4,21):.49,(2,14):.97,(5,2):.7,(5,39):.7}.get((n,bar),.115)
        if n==3 and bar==16:x[-int(3.43*R):]*=np.linspace(1,.34,int(3.43*R))
        x=fade(x,.008 if a==0 or a==70 else .135 if n in (2,3,7) else .042,tail)
        x=match(x,-22.0)
        x=saturation(x,1.58)
        x*=masterglue(x,-4)
        i=int(t*R)
        speech[i:i+len(x)]=x
        windows.append((i/R,(i+len(x))/R))
    return speech,windows

def surface(length,n):
    rng=np.random.default_rng(358+n)
    sound=rng.standard_normal(length,dtype='f')
    haze=filt(filt(sound,4300),180,'highpass')*.0013
    if n in (2,7):
        haze+=filt(sound,2300)*.002
    # Uneven groove dust and a few soft double-ticks at the rotation period.
    dust=np.zeros(length,dtype='f')
    for pos in rng.integers(10,length-R*2,length*6//R):
        dust[pos]+=rng.uniform(-1,1)*rng.exponential(.013)
    for pos in range(int(.55*R),length-R,int(1.803*R)):
        dust[pos]+=.034
        dust[pos+38]+=.013
    return haze+filt(dust,5600)

def ensemble(n,s):
    pl=Players(n,s)
    buses,dips=pl.render()
    keys=buses['keys'];lead=buses['lead']
    keys=effect(keys,Chorus(rate_hz=.33,depth=.141,centre_delay_ms=7,feedback=.06,mix=.225 if n in (1,7,8) else .084))
    # Slow pitch drift only on the sampled music bus, never on a historical voice.
    for a in (keys,lead):
        pos=np.arange(len(a),dtype='d')
        t=pos/R
        idx=pos+7.25*np.sin(t*T*.66+n)+2.85*np.sin(t*T*1.72+n*.5)+.28*np.sin(t*T*8.15)
        for k in range(2):a[:,k]=np.interp(idx,pos,a[:,k])
        del pos,t,idx
    keys=filt(filt(keys,95,'highpass'),4300 if n in (2,3,7) else 6200)
    lead=filt(filt(lead,110,'highpass'),5200)
    keys+=air(keys,.4 if n in (2,6) else .57)*.27
    lead+=air(lead,.60)*.40+stereo_echo(lead,pl.tempo*.75)
    bass=filt(filt(buses['bass'],37,'highpass',3),720)
    drums=filt(filt(buses['drums'],35,'highpass'),8000 if n not in (3,7) else 6050)
    drums=effect(drums,Compressor(threshold_db=-21.0,ratio=3.1,attack_ms=9,release_ms=102))
    drums=saturation(drums,2.38)
    drums+=air(drums,.31)*(.14 if n in (8,9) else .065)
    if n==8:
        # A short gated room on the backbeat, timed independently of the kick.
        phase=np.arange(len(drums),dtype='f')/R%(pl.tempo*2)-pl.tempo-.055
        gate=np.minimum(np.clip(phase/.018,0,1),np.clip((.207-phase)/.066,0,1))
        drums+=air(filt(drums,570,'highpass'),.65)*gate[:,None]*.37
    # Set each bus' level on played passages, not on pauses between phrases.
    keys=match(keys,-23.25)
    lead=match(lead,-25.15 if n not in (3,5,9) else -24.4)
    bass=match(bass,-25.3 if n in (1,7,8) else -26.05)
    drums=match(drums,-23.7 if n in (6,7,8) else -24.4)
    group=keys+lead
    # The room gradually opens out from a bandwidth-limited intro.
    for bar,part in s.sections:
        if part not in ('D','O'):continue
        start=round(bar*pl.tempo*R*4)
        length=min(int(pl.tempo*R*(5 if part=='O' else 6)),len(group)-start)
        a=group[start:start+length]
        m=np.linspace(0,1,length,dtype='f')
        mix=(.51*(1-m)**1.5 if part=='O' else .65*np.sin(m*math.pi)**2)[:,None]
        a[:]=mix*filt(a,1150)+(1-mix)*a
    bed=group*(1-dips[:,None])+bass*(1-dips[:,None]*1.3)+drums
    bed+=surface(len(bed),n)[:,None]
    bed=saturation(bed,1.43)
    return fade(bed,.022,2.7 if n!=1 else 2.3)

def write_audio(x,path,rate,fmt='mp3'):
    Path(path).parent.mkdir(exist_ok=True,parents=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac',str(1 if x.ndim==1 else 2),
        '-i','pipe:','-map_metadata','-1','-codec:a','libmp3lame','-b:a',rate+'k','-write_xing','1',str(path)],check=True,input=x.astype('<f4').tobytes())

def export(n):
    s=songs[n]
    started=time.monotonic()
    vox,windows=archive(n,s)
    bed=ensemble(n,s)
    active=np.zeros(len(bed),dtype='f')
    for a,b in windows:active[round(a*R):round(b*R)]=1
    duck=ndimage.uniform_filter1d(active,round(R*.72))
    # Keep the music alive under the speech. Cut a narrow pocket for consonants.
    pocket=effect(bed,PeakFilter(cutoff_frequency_hz=1740,gain_db=-2.1,q=.88))
    bed+=(pocket-bed)*duck[:,None]
    bed*=1-duck[:,None]*.192
    del pocket
    # K-weighted readings of the same regions. A mono voice is played into both speakers.
    bed*=db(-19.1-lufs(bed[active==1]))
    for a,b in windows:
        seg=slice(round(a*R),round(b*R))
        target=lufs(bed[seg])+.10
        vox[seg]*=db(target-lufs(vox[seg])-3.0103)
    for i in range(2):
        combo=bed+vox[:,None]
        scale=db(-15.42-lufs(combo))
        control=scale*masterglue(combo*scale,-1.85)
        bed*=control[:,None];vox*=control
    full=bed+vox[:,None]
    file=f'{n:02}'
    # Compensate for LAME's different attenuation at each bitrate.
    write_audio(bed*db(.26),Path('mix')/(file+'-beat.mp3'),'144')
    write_audio(vox*db(.26),Path('mix')/(file+'-voice.mp3'),'64')
    write_audio(full,Path('masters')/(file+'.mp3'),'224')
    # A lossless intermediate for video muxing. Apply the same integrated level as the MP3.
    import soundfile as sf
    sf.write(Path('masters')/(file+'.flac'),full*db(-15.60-lufs(full)),R,subtype='PCM_24')
    report=dict(number=n,seconds=s.length,bpm=s.bpm,phrase_windows=windows,
        music_talk=lufs(bed[active==1]),voice_talk=lufs(vox[active==1])+3.0103,
        music_integrated=lufs(bed),peak=dbfs(full),mix_lufs=lufs(full),
        true_stereo=float(np.corrcoef(bed[::12,0],bed[::12,1])[0,1]))
    Path(f'analysis/{n:02}-master.json').write_text(json.dumps(report,indent=2))
    print(file,round(time.monotonic()-started,2),{k:round(v,2) for k,v in report.items() if isinstance(v,float)},flush=True)

if __name__=='__main__':
    for n in sys.argv[1:]:export(int(n))
