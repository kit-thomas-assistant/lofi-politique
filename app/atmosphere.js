// Calque indépendant. L'image d'origine ne subit ni déformation ni panoramique.
const W=836, H=470;
const paths={
  rain:[.26,0,.92,.57], courtyard:[0,0,.675,.96], snow:[0,0,1,.62], snowRight:[.6,.02,1,.8],
  confetti:[.07,.03,.87,.64], petals:[0,.06,.65,.94], leaves:[.04,.02,.56,.8],
  lantern:[.2,.04,.86,.54], comet:[.26,.025,.78,.46], wall:[.17,0,.7,.42],
  dust:[.06,.02,.93,.91], garden:[.32,.06,.96,.93], console:[.1,.02,.91,.85],
  spark:[.42,.02,.95,.45], mire:[.23,.04,.9,.42], neon:[.59,.01,.95,.52],
  chicago:[.14,0,.553,.67]
};
const lightPoints={
 fr01:[.905,.695],fr02:[.802,.713],fr03:[.34,.08],fr04:[.203,.35],fr05:[.88,.4],fr06:[.2,.46],
 fr07:[.793,.60],fr08:[.682,.33],fr09:[.57,.344],fr10:[.115,.212],fr11:[.245,.502],fr12:[.328,.291],fr13:[.234,.372],
 us01:[.775,.46],us02:[.8,.47],us03:[.67,.36],us04:[.801,.384],us05:[.15,.21],us06:[.854,.375],
 us07:[.35,.405],us08:[.946,.349],us09:[.736,.268],us10:[.874,.49]
};
const rnd=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
export class Picture{
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.time=0;this.last=null;this.lastPaint=0}
  set(item){
    this.item=item;
    this.ctx.clearRect(0,0,W,H);this.time=0;this.last=null;
    const random=rnd(item.year);
    this.dots=Array.from({length:140},()=>[random(),random(),random(),random()]);
  }
  frame(now,enabled,level){
    if(!this.item)return;
    const c=this.ctx;
    if(!enabled){
      if(this.last!==null){c.clearRect(0,0,W,H);this.last=null}
      return;
    }
    if(this.last&&now-this.last<52)return;
    this.time+=this.last?Math.min(.13,(now-this.last)/1000):0;
    this.last=now;
    const t=this.time;
    const e=this.item.effect;
    const [l,u,r,d]=paths[e]||paths.dust;
    const w=(r-l)*W,h=(d-u)*H;
    c.clearRect(0,0,W,H);
    c.save();
    const [a,b]=lightPoints[this.item.id];
    const g=c.createRadialGradient(a*W,b*H,3,a*W,b*H,70);
    g.addColorStop(0,this.item.id==='fr05'?'#86bcff':'#ffb35a');g.addColorStop(1,'#ffb05000');
    c.globalCompositeOperation='screen';
    c.globalAlpha=.085+.042*Math.sin(t*1.76)+level*.22;c.fillStyle=g;
    c.fillRect(a*W-74,b*H-74,148,148);
    c.restore();
    c.save();c.beginPath();c.rect(l*W,u*H,w,h);c.clip();c.translate(l*W,u*H);
    const rain=['rain','courtyard','neon'].includes(e);
    const snow=['snow','snowRight','chicago'].includes(e);
    const air=['petals','leaves','confetti'].includes(e);
    const count=rain?139:snow?87:air?29:37;
    for(let i=0;i<count;i++){
      const [x0,y0,j,k]=this.dots[i];
      let x=x0*w,y=y0*h;
      c.fillStyle='#ffebb3';
      if(rain){
        const dist=t*(150+j*255);
        y=(y+dist)%h;x-=y*.045;
        c.fillStyle='#c2d5ff';c.globalAlpha=.11+k*.26;
        c.fillRect(x|0,y|0,1,6+(k*11|0));
      }else if(snow){
        x+=Math.sin(t*.83+i)*10;y=(y+t*(7+j*27))%h;
        c.fillStyle='#e6edff';c.globalAlpha=.22+k*.64;
        c.fillRect(x|0,y|0,j>.75?3:2,j>.75?3:2);
      }else if(air){
        x=(x+t*(18+j*22))%w;y=(y+t*(8+k*19)+Math.sin(t*1.8+i)*7)%h;
        c.fillStyle=(e==='confetti'?['#ffe2b0','#ff6e4b','#b7c8ff']:e==='petals'?['#ffc8d2','#fec4e3','#f69eba']:['#ffc15b','#ce7132','#ff8640'])[i%3];
        c.globalAlpha=(.46+k*.42)*Math.min(1,x/20,(w-x)/25,y/20,(h-y)/20);
        c.fillRect(x|0,y|0,2+(j*4|0),1+(2*Math.abs(Math.sin(t*2+i))|0));
      }else{
        const fixed=['comet','mire','wall','spark','neon'].includes(e);
        if(!fixed){x+=8*Math.sin(t*.51+i);y=(h+y-(t*(3.3+j*5.8))%h)%h}
        const alpha=Math.pow((1+Math.sin(k*7+t*(.92+j*1.12)))/2,4);
        c.globalAlpha=alpha*(fixed?.81:.52);c.fillRect(x|0,y|0,2,2);
        if(fixed&&alpha>.73){c.globalAlpha=(alpha-.73)*1.6;c.fillRect(x-2|0,y|0,6,2);c.fillRect(x|0,y-2|0,2,6)}
      }
    }
    if(e==='comet'||e==='mire'||e==='wall'){
      const phase=t%11-3;
      if(phase>0&&phase<1.38){
        for(let i=0;i<22;i++){
          c.globalAlpha=.94*(1-i/22)*Math.max(0,Math.sin(phase*Math.PI/1.38));
          c.fillStyle='#fff9dd';c.fillRect(w*.56-phase*85+i*3|0,18+phase*52-i*2|0,4,2)
        }
      }
    }
    if(e==='spark'){
      for(let f=0;f<3;f++){
        const step=(t+f*2.15)%6.45;
        if(step>=1.6)continue;
        c.fillStyle=['#86fff3','#fdb8ec','#ffe19d'][f];
        for(let i=0;i<25;i++){
          const [rx,ry,p]=this.dots[i+f*28];
          const v=17+p*32,theta=i*.25133;
          c.globalAlpha=(1-step/1.6)*.88;
          c.fillRect(w*(.48+f*.154)+Math.cos(theta)*v*step|0,h*(.45-f*.075)+Math.sin(theta)*v*step+step*step*13|0,2.7,2.7);
        }
      }
    }
    c.restore();
  }
}
export function drawWave(canvas,track,position,showVoice){
  const c=canvas.getContext('2d'), w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  }
  c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
  const x=w*position/track.duration;
  const count=Math.floor(w/4),ww=w/count;
  for(let i=0;i<count;i++){
    const k=Math.floor(i/count*track.wave.length);
    let sz=track.wave[k]/100;
    const t=i/count*track.duration;
    const speech=track.windows.some(([a,b])=>t>=a&&t<=b);
    if(showVoice&&!speech)sz=.025;
    const hh=Math.max(2,Math.round((.09+sz*.83)*h*.72));
    c.fillStyle=i*ww<=x?'#ffc270':(speech?'#be885c':'#85655a');
    c.fillRect(Math.floor(i*ww),Math.round((h-hh)*.5),Math.max(2,Math.floor(ww-1.6)),hh);
  }
  c.fillStyle='#ffcd89';c.fillRect(Math.min(w-2,x),h*.105,2,h*.79)
}
