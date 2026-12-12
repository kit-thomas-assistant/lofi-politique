import {channels as scenes} from './catalogue.js';
const clamp=(v,min,max)=>Math.max(min, Math.min(v,max));

export const asset = path => window.__lpAssets?.[path] || path;
const waitFor = ms => new Promise(resolve=>setTimeout(resolve,ms));

/** Both tracks share one Web Audio clock. Never let a late fetch restart an old room. */
export class Jukebox {
  constructor(settings,notify){
    this.settings=settings;
    this.notify=notify;
    this.context=null;
    this.current=null;
    this.active=false;
    this.started=false;
    this.loading=false;
    this.number=0;
    this.offset=0;
    this.version=0;
    this.cache=new Map();
    this.pending=new Map();
    this.compressed=new Map();
    this.lastError='';
  }
  loadBytes(number,kind){
    const path='media/son/'+scenes[number].id+'-'+kind+'.mp3';
    if(!this.compressed.has(path)){
      const request=(async()=>{
        for(let tries=0;tries<2;tries++){
          try{
            const r=await fetch(asset(path));
            if(!r.ok)throw Error('audio '+r.status);
            const bytes=await r.arrayBuffer();
            if(bytes.byteLength<10000)throw Error('audio incomplet');
            return bytes;
          } catch(e) {
            if(tries)throw e;
            await waitFor(400);
          }
        }
      })().catch(err=>{this.compressed.delete(path);throw err;});
      this.compressed.set(path,request);
      if(this.compressed.size>8)this.compressed.delete(this.compressed.keys().next().value);
    }
    return this.compressed.get(path);
  }
  prefetch(number){
    if(navigator.connection?.saveData||window.__lpAssets)return;
    for(const k of ['instru','voix'])this.loadBytes(number,k).catch(()=>{});
  }
  init(){
    if(!this.context){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw Error('Web Audio indisponible');
      try{this.context=new Audio({sampleRate:32000})}catch{this.context=new Audio()}
      const c=this.context;
      this.master=c.createGain();
      this.music=c.createGain();
      this.speech=c.createGain();
      this.fx=c.createGain();
      for(const node of [this.music,this.speech,this.fx])node.connect(this.master);
      this.vinyl=c.createGain();
      const groove=c.createBuffer(1,c.sampleRate*12,c.sampleRate);
      const data=groove.getChannelData(0);
      let low=0;
      for(let i=0;i<data.length;i++){
        low=.8*low+.2*(Math.random()*2-1);
        data[i]=low*.018;
        if(Math.random()<.00042)data[i]+=Math.pow(Math.random(),2)*.128*(Math.random()>.5?1:-1);
      }
      this.needle=c.createBufferSource();
      this.needle.buffer=groove;this.needle.loop=true;
      this.needle.connect(this.vinyl);this.vinyl.connect(this.master);this.needle.start();
      this.space=c.createGain();
      const room=c.createConvolver();
      const impulse=c.createBuffer(2,Math.round(c.sampleRate*1.15),c.sampleRate);
      for(let chan=0;chan<2;chan++){
        const s=impulse.getChannelData(chan);
        for(let i=0;i<s.length;i++)s[i]=(Math.random()*2-1)*Math.pow(1-i/s.length,4);
      }
      room.buffer=impulse;
      this.music.connect(room);room.connect(this.space);this.space.connect(this.master);
      this.meter=c.createAnalyser();
      this.meter.fftSize=1024;
      this.master.connect(this.meter);this.meter.connect(c.destination);
      this.apply(true);
    }
    if(this.context.state!=='running')return this.context.resume();
  }
  apply(now=false){
    if(!this.context)return;
    const c=this.context;
    const s=this.settings;
    for(const {node} of this.current?.channels||[])node.loop=!s.autoplay;
    for(const [key,value] of [['master',s.mute?0:s.volume],['music',s.beat],['speech',s.voice],['fx',0.75],['vinyl',this.active&&!this.loading&&!!this.current?s.vinyl:0],['space',s.space*.55]]){
      const g=this[key].gain;
      g.cancelScheduledValues(c.currentTime);
      if(now)g.value=value; else g.setTargetAtTime(value,c.currentTime,.018);
    }
  }
  async decode(i) {
    if(this.cache.has(i)){
      const item=this.cache.get(i);this.cache.delete(i);this.cache.set(i,item);
      return item;
    }
    if(this.pending.has(i))return this.pending.get(i);
    const work=Promise.all(['instru','voix'].map(async kind=>{
      const bytes=await this.loadBytes(i,kind);
      try{return await this.context.decodeAudioData(bytes.slice(0))}
      catch(error){
        this.compressed.delete('media/son/'+scenes[i].id+'-'+kind+'.mp3');
        throw error;
      }
    })).then(pair=>{
      this.cache.set(i,pair);
      while(this.cache.size>2)this.cache.delete(this.cache.keys().next().value);
      return pair;
    }).finally(()=>this.pending.delete(i));
    this.pending.set(i,work);
    return work;
  }
  position(){
    const t=this.current;
    if(!t||this.number!==t.idx)return this.offset;
    const pos=Math.max(0,this.context.currentTime-t.startAt), d=scenes[t.idx].duration;
    return this.settings.autoplay?Math.min(d,pos):pos%d;
  }
  fadeOut(track,seconds){
    if(!track)return;
    const now=this.context.currentTime;
    for(const {node,envelope} of track.channels){
      const g=envelope.gain;
      const level=g.value;
      g.cancelScheduledValues(now);
      g.setValueAtTime(level,now);
      g.linearRampToValueAtTime(0,now+seconds);
      try{node.stop(now+seconds+.02)}catch{}
      node.onended=()=>{node.disconnect();envelope.disconnect()};
    }
  }
  async sync(){
    const version=++this.version;
    if(!this.active)return;
    this.loading=true;this.lastError='';this.apply();this.notify();
    try{
      const idx=this.number;
      await this.init();
      if(version!==this.version)return;
      const buffers=await this.decode(idx);
      if(version!==this.version||!this.active)return;
      const ctx=this.context;
      const old=this.current;
      const duration=old ? .055 : .19;
      const start=ctx.currentTime+.04;
      const offset=clamp(this.offset,0,scenes[idx].duration-.09);
      const channels=buffers.map((buffer,k)=>{
        const node=ctx.createBufferSource(), envelope=ctx.createGain();
        node.buffer=buffer;node.loop=!this.settings.autoplay;
        node.loopEnd=Math.min(buffers[0].duration,buffers[1].duration,scenes[idx].duration);
        node.connect(envelope);
        envelope.connect(k===0?this.music:this.speech);
        envelope.gain.setValueAtTime(0,ctx.currentTime);
        envelope.gain.setValueAtTime(0,start);
        envelope.gain.linearRampToValueAtTime(1,start+duration);
        node.start(start,offset);
        return {node,envelope};
      });
      this.current={channels,idx,startAt:start-offset};
      // A suspended animation clock in a background tab must not trap the
      // listener on one track. Natural audio ends are distinct from fades.
      channels[0].node.onended=()=>{
        if(this.active&&this.settings.autoplay&&this.version===version&&this.current?.channels===channels){
          this.onEnd?.();
        }
      };
      this.fadeOut(old,duration+.04);
      this.loading=false;this.apply();this.notify();
    }catch(e){
      if(version!==this.version)return;
      this.fadeOut(this.current,.1);
      this.current=null;this.active=false;this.loading=false;this.apply();
      this.lastError='Son indisponible. Relance la lecture.';
      this.notify();
    }
  }
  select(i,second=0){
    if(i!==this.number&&this.current){
      this.fadeOut(this.current,.31);
      this.current=null;
    }
    this.lastError='';
    this.number=i;
    this.offset=second;
    if(this.active)this.sync();
    else this.notify();
  }
  play(){
    if(this.active)return;
    this.active=true;this.started=true;
    this.sync();
  }
  pause(){
    if(!this.active)return;
    this.offset=this.position();
    this.version++;this.loading=false;this.active=false;
    this.fadeOut(this.current,.09);this.current=null;this.apply();this.notify();
  }
  toggle(){this.active?this.pause():this.play()}
  seek(t,play=false){
    this.offset=clamp(t,0,scenes[this.number].duration-.1);
    if(this.active)this.sync();
    else if(play)this.play();
    else this.notify();
  }
}
