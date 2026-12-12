"""Ensemble de la session française. Chaque musicien suit le même tempo."""
import math
import random
from functools import lru_cache
import numpy as np
from instruments import R,T,add,key,drum,thump,tbase,noteid,db,filt
from responses import responses

def parse(ch): return [noteid(x) for x in ch.split()]

class Players:
    def __init__(self,num,song):
        self.n=num
        self.s=song
        self.tempo=60/song.bpm
        self.rng=random.Random(479+num)
        self.time=self.tempo/4
        self.bars=round(song.length/(4*self.tempo))
        self.length=R*song.length
        self.buses={k:np.zeros((self.length,2),dtype='f') for k in ('keys','lead','drums','bass')}
        self.dips=np.zeros(self.length,dtype='f')
        self.punch=thump()
        self.plan=[]
        for m in range(self.bars+1):
            start,part=next((x for x in reversed(song.sections) if m>=x[0]))
            k=(m-start)%8 if part=='B' else m%8
            ch=(song.bridge if part=='B' else song.harmony)[k]
            if m==self.bars-1:
                ch={2:'E2 G3 B3 C4 E4',6:'C2 G3 C4 D4 E4',13:'E2 G3 B3 E4 F#4'}.get(num,song.harmony[0])
            self.plan.append((part,k,parse(ch),m-start))
    def clock(self,step,human=.008):
        s=self.s
        # Push only weak sixteenths, then allow small delays of eighths too.
        return (self.bar*16+step+(s.swing if step%2==1 else 0)+(.36*s.swing if step%4==2 else 0))*self.time+self.rng.uniform(-human,human)+.033
    def quiet(self,step):
        return any(self.bar==m and a<=step<b for m,a,b in self.s.breaks)
    def speaking(self,time):
        return any(-.04 <= time-bar*16*self.time < stop-start+.35 for bar,start,stop in self.s.voice)
    def play(self,bus,instrument,note,t,dur,vol,pan=0):
        line=key(instrument,note,dur*self.time)
        add(self.buses[bus],line,t,vol*self.rng.uniform(.94,1.05),pan)
    def percussion(self):
        p=self.part
        n=self.n
        s=self.s
        m=self.bar
        final=self.bars-m
        rng=self.rng
        swing=s.swing
        kit=s.kit
        mass=dict(O=.76,V=.95,C=1,B=.94,S=.94,D=.56,R=1,E=.66)[p]
        if final==1:return
        if p=='O' and self.age==0 and n in (1,2,4,6,9,13):return
        if n==13 and p=='D' or n==6 and m in (2,33):return
        def put(step,name,gain,vol='medium',pos=0,kit=kit,tune=0,behind=0,fill=False):
            if self.quiet(step):return
            pos+=rng.uniform(-.06,.06)
            t=self.clock(step,.004 if name.endswith('Kick') else .01)+behind
            if (p=='D' or p=='E') and not fill and (step%4 or self.age==0 and step>0): return
            wave=drum(kit,name,vol,tune)
            add(self.buses['drums'],wave,t,gain*mass*rng.uniform(.925,1.065),pos)
            return t
        kicks=list(map(int,s.kick[m%2].split()))
        if n in (1,3,5,8,10) and m%4==3: kicks=[0,5,8,14] if n!=5 else [0,6,9,13]
        if p=='B':kicks=[0,6,11] if m%2 else [0,9,14]
        if p=='R':kicks=sorted(set(kicks+[8]))
        if p=='O' and not self.age: kicks=[0,10]
        for j,q in enumerate(kicks):
            if q>=14 and m%8==7:continue
            vol=1 if q==0 else .78 if q%4==0 else .62 if q in (3,15) else .83
            t=put(q,'Cajon Kick' if kit=='brush' else 'Kick',1.04*vol,'hard' if q==0 else 'medium',tune=-1 if n in (1,2,5,9) else -2)
            if t:
                add(self.buses['drums'],self.punch,t+.001,vol*mass*.82,0)
                offset=int(t*R)
                tt=tbase(.32)
                a=(np.exp(-tt*14)-np.exp(-tt*460))*.32*vol*mass
                e=min(len(a),self.length-offset)
                if e>0:self.dips[offset:offset+e]=np.maximum(self.dips[offset:offset+e],a[:e])
        side='Side Stick' if kit=='funk' else 'Snare Edge' if kit=='brush' else 'Cross Stick'
        half_time=n in (4,9,13) and p not in ('S','C','R') or n==12 and p in ('O','B')
        for q in ((8,) if half_time else (4,12)):
            if m==0 and q==4 and n not in (7,8):continue
            if p=='D' and q==4:continue
            is_stick=n in (1,2,4,6,9,11,13) and p not in ('C','R') or p in ('O','E') or n==10 and m%4 in (0,1)
            t=put(q,side if is_stick else 'Snare',.59 if is_stick else .76,
                'hard' if q==12 and p in ('C','R') else 'medium',.06,kit,-1,.012+swing*.095)
            if t and p in ('R','C') and n not in (3,5):
                add(self.buses['drums'],drum('brush','Snare','hard',1),t+.019,.23,-.16)
        # Loose ghost strokes and turnarounds.
        if m%2 and p not in ('D','O'):
            put(7,'Snare',.135,'soft',-.11,kit,0,.02)
        if m%4==2:put(11,'Snare',.145,'soft',.06,kit,1)
        if (m+1)%4==0 and p not in ('O','D','E'):
            if n==5:
                put(12,'Low Bongo',.3,'soft',.25,'per')
                put(14,'Hi Bongo',.29,'medium',.28,'per')
                put(15,'Hi Bongo',.19,'soft',.3,'per')
            elif m%8==7 and n not in (2,9,13):
                put(13,'Snare',.21,'soft',.04)
                put(14,dict(funk='High Tom',brush='Tom 10',jaz='Rack Tom')[kit],.34,'medium',-.2)
                put(15,dict(funk='Low Tom',brush='Tom 16',jaz='Floor Tom')[kit],.32,'medium',.26)
            else:
                put(14,'Snare',.18,'soft',.11,tune=1)
                put(15,'Snare',.24,'medium',.09,tune=1)
        for q in range(0,16,2):
            if q in (0,8) and m%4==3:continue
            if p=='O' and self.age==0 and q%4==2:continue
            accent=q%4==0
            name='Closed Hat'
            if q==14 and m%2==1:name='Half Hat'
            if n==4 and q%4==0:name='Pedal Hat'
            if half_time and q%4==2 and m%2==0:continue
            if kit!='funk' and (p=='S' or n==2 and p in ('B','R')):
                name='Ride'
            put(q,name,(.205 if accent else .127)*(.7 if name=='Ride' else 1),'medium' if accent else 'soft',-.33,kit,-3 if n in (2,6,7) else -2,.009)
        if p in ('C','R','B') and n not in (3,9):
            for q in ([1,3,6,9,11,14,15] if m%2 else [1,3,7,9,10,13,15]):
                put(q,'Shaker Up' if q%4 else 'Shaker Down',.070 if q%4!=3 else .095,'medium',.50,'per',-2,.01)
        if kit=='brush' and m%2==0:
            put(0,'Stir',.125,'medium',.21,'brush',-2)
        if n==5:
            for q in (0,3,6,10,12) if not m%2 else (2,4,8,11,14):
                put(q,'Claves',.11,'soft',.41,'per',-3)
        if n==8 and m%2:
            put(2,'Mute Hi Conga',.19,'medium',.38,'per')
            put(10,'Open Hi Conga',.22,'medium',.38,'per')
        if n==8 and not m%2:
            for q in (0,6,12):put(q,'Low Conga',.17,'medium',.28,'per')
            put(11,'Low Agogo',.082,'medium',-.42,'per',-2)
        if n==2 and p not in ('O','E'):
            for q in ([0,3,10] if not m%2 else [0,5,9,14]):
                put(q,'Darbouka',.19 if q%2 else .24,'medium',.38,'brush',-3 if q%2 else -7)
        if n==3 and p in ('C','R','S'):
            for q in (4,12):put(q,'Tambourine',.14,'soft',.32,'per',-1,.018)
        if n==12 and p not in ('D','O','E'):
            for q in ((2,7,10,15) if m%2 else (1,5,11,14)):
                put(q,'Tight Hat',.103,'soft',.20,'funk',q%3+1)
        if n==11 and m%2:
            for i,q in enumerate([0,3,6]):
                put(q,'Low Woodblock' if i==2 else 'Hi Woodblock',.067+i*.018,'medium',.41,'per',-4)
        if self.age==0 and p in ('C','S','R'):
            put(0,'Crash Sizzle',.095,'soft',-.34,'jaz',-2)
        if self.age==0 and p in ('R','C') and n in (9,10):
            put(0,'Sleigh Bells',.073,'medium',.29,'per',-4)
    def baseline(self):
        root,*chord=self.ch
        nxt=self.plan[self.bar+1][2][0]
        if self.part=='O' and self.age==0 and self.n not in (6,7,8):return
        if self.part=='D' and not self.age:return
        steps=list(map(int,self.s.bass[self.bar%2].split()))
        if self.part in ('E','D','O'):steps=[0,10] if self.part!='E' else [0]
        if self.part=='B':steps=[0,6,10,14] if self.bar%2 else [0,9,14]
        if self.bar==self.bars-1:steps=[0]
        for j,q in enumerate(steps):
            if self.quiet(q):continue
            m=root
            if self.n==5 and q>=8:m+=7
            elif q>=13:
                m=nxt+(-1 if self.bar%4 in (1,3) else 2 if self.n not in (1,4,9) else -2)
                if self.bar%4==0:m=root+7
            elif q in (3,5,6,7):
                m+=12 if self.n in (6,7,8) or self.bar%4==3 else 7
            elif q>8:
                m=chord[self.bar%2]
                while m>root+9:m-=12
            if m<30:m+=12
            gain=(1.34 if not j else 1.03 if q in (6,10) else .92)
            if self.part in ('O','D','E'):gain*=.77
            dur=(steps[j+1] if j+1<len(steps) else 16)-q
            length=dur*(.92 if q==0 or self.part=='B' else .74)
            t=self.clock(q)+.014
            self.play('bass','bass',m,t,length,gain)
            # Quiet finger/noise layer follows rather than masking the bass transient.
            if self.n in (2,3,4,5,9,10):
                self.play('bass','ny' if self.n!=3 else 'steel',m+12,t+.009,min(length,3),.24)
    def chords(self):
        part=self.part
        s=self.s
        n=self.n
        m=self.bar
        odd=m%2
        notes=self.ch[1:]
        hitmap={
            1:([0,7,10],[0,6,13]),2:([0,3,10],[0,5,9,14]),3:([0,6,11],[0,3,10,14]),4:([0,11],[0,6]),
            5:([0,3,6,10,12],[2,4,8,11,14]),6:([0,9],[0,6,14]),7:([0,6,11],[0,3,9,14]),
            8:([0,3,6,10],[0,3,7,11,14]),9:([0,10],[0,7,13]),10:([0,7,12],[0,5,10,14]),
            11:([0,3,6,11],[0,6,13]),12:([0,7,11],[0,6,10]),13:([0],[0,10])}
        hits=hitmap[n][odd]
        if part in ('O','D','E'):hits=[0,10] if odd and part!='E' else [0]
        if part=='B':hits=[0,9] if not odd else [0,6,12]
        if m==self.bars-1: hits=[0]
        for j,q in enumerate(hits):
            if j and self.quiet(q):continue
            name=s.key
            if part=='S' and self.n in (7,10,4,5):name='rh'
            if part=='B' and self.n in (1,6,8):name='pno'
            short=not(j==0 or n in (3,9)) and q%4!=0
            gain=(.49 if not j else .34 if short else .40) * (1 if part!='E' else .76)
            if n==5:gain*=1.13
            if part=='D':gain*=.81
            when=self.clock(q)
            dur=(hits[j+1] if j<len(hits)-1 else 16)-q
            if n==5 or short and n in (6,7,8):dur*=.48
            else: dur*=.91 if not j else .72
            if part=='E' and self.age==0: dur=12
            order=notes[:] if j==0 else notes[1:]+([notes[0]+12] if short and m%4==3 else [])
            for k,nn in enumerate(order):
                delay=(k if j%2==0 else len(order)-k)*(.016 if n==5 else .011)+self.rng.uniform(0,.009)
                amp=gain*(.94 if k in (0,len(order)-1) else .86)
                self.play('keys',name,nn,when+delay,dur,amp,(k-1.6)*.18-.05)
        if part in ('B','C','R') or n in (3,8,9) and part in ('O','V'):
            for j in (0,2,3):
                self.play('keys','pad',notes[j],self.clock(0),13,.225,(-.49 if j==0 else .41))
        if (part in ('C','R','B','S') and n in (1,3,4,8,9,13)) or n in (5,10,11,12) and part=='S':
            arp={1:'ny',3:'mar',4:'harp',5:'mar',8:'ny',9:'harp',10:'fm',11:'ny',12:'pulse',13:'ny'}[n]
            for k,q in enumerate({3:[2,5,8,11,14],4:[0,6,11,14],9:[2,5,8,11,14],13:[0,7,10,13],12:[3,7,10,13,15]}.get(n,[0,3,6,9,12,14])):
                if self.quiet(q):continue
                idx=([0,1,3,2,1,0] if not odd else [1,2,1,3,2,0])[k]
                self.play('keys',arp,notes[idx]+(12 if n in (1,4,9) else 0),self.clock(q),2.05,.216 if k%2==0 else .16,.32)
        if n in (2,3,6,7,10,11) and part in ('S','C','R'):
            for j in (0,1):
                q=6+j*8
                if self.quiet(q):continue
                for nn in notes[-2:]:
                    self.play('keys','ny' if n!=7 else 'steel',nn,self.clock(q)+.032,1.6,.255,.32)
    def melody(self):
        p=self.part
        k=self.index
        response=responses[self.n].get(self.bar)
        if response:
            inst,notes=response
            for j,event in enumerate(notes.split()):
                step,nn,dur,velocity=event.split(':')
                step,dur,velocity=float(step),float(dur),int(velocity)
                if self.quiet(step):continue
                t=self.clock(step,.005)+(.048 if inst=='sax' else .021)
                # Let the last horn note breathe, then let the room ring out.
                length=dur*(1.025 if inst=='sax' else .94)
                gain=(.55 if inst in ('vib','sax','mar') else .68)*velocity/80
                if self.speaking(t):gain*=.44
                if inst=='sax' and j==0 and self.bar in (25,43,34):
                    self.play('lead',inst,noteid(nn)-1,t-.086,.27,gain*.49,-.13)
                if inst=='steel' and j==0:
                    self.play('lead','steel',noteid(nn)-12,t+.017,length*.76,gain*.57,-.23)
                self.play('lead',inst,noteid(nn),t,length,gain,-.13 if inst in ('sax','ny','harp') else .15)
            return
        name=self.s.lead
        if p in ('D',) or self.bar==self.bars-1:return
        # Leave space for the delivery; let the counter-melody answer the sentence.
        if p=='B':
            if k%2==0:
                phrase=[(2,self.ch[3],3),(8,self.ch[2]+12,3),(12,self.ch[4],2)]
            else:phrase=[(1,self.ch[1]+12,5),(9,self.ch[2],4)]
            name=self.s.reply
        else:
            phrase=[(int(q),noteid(nn),int(d)) for q,nn,d in (h.split(':') for h in self.s.hook[k].split())]
        for j,(step,note,length) in enumerate(phrase):
            if self.quiet(step):continue
            when=self.clock(step)+.023
            voice=self.speaking(when)
            if voice and (j!=len(phrase)-1 or k%2==0 and p not in ('C','R')):continue
            inst=name
            if p=='S' and self.age%4>=2:
                inst=self.s.reply
                note+=12 if note<62 and inst!='sax' else -12 if note>=74 and inst=='sax' else 0
            if p=='R' and k%2 and self.n not in (6,7,8,10):
                inst=self.s.reply
            amp=.69 if inst in ('ny','steel','harp','pno') else .54 if inst in ('vib','sax','mar') else .61
            if voice:amp*=.52
            if p=='E': amp*=.72
            if p=='S' and j==0 and self.age%2 and inst not in ('sax','pulse'):
                self.play('lead',inst,note-1,when-.074,.29,.26,.23)
            self.play('lead',inst,note,when,length,amp,.125 if inst==name else -.13)
            if p in ('C','R') and not j and not voice:
                self.play('lead','rh',note-12,when+.014,length,.32,-.22)
            if p=='S' and not voice and j==len(phrase)-1:
                self.play('lead',inst,note,when+self.tempo*.72,length*.58,.135,-.54)
    def render(self):
        for i in range(self.bars):
            self.bar=i
            self.part,self.index,self.ch,self.age=self.plan[i]
            self.percussion()
            self.baseline()
            self.chords()
            self.melody()
        return self.buses,self.dips
