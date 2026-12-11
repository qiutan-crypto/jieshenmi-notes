// capture.js v2 — paste the WHOLE file into the javascript tool on a YouTube watch page (Trusted Types forbids eval of a URL/file).
// Re-paste after any page navigation. Every call returns fast; long work runs in the background and is polled.
//
//   __kick(id, hasSubs)  load video id, wait until playable, then run subtitle pass (if hasSubs) then board pass
//   await __wait()       waits ≤35 s, returns {id, ph:'subs'|'boards'|'done', t, n(strips), dur, rec, e}; when done also a board-range list
//   await __next()       draws the next 104 subtitle strips (4 columns) as a full-screen overlay → take a screenshot to read them
//   await __grid([sec,…], 4)  draws up to 16 frames at those seconds → screenshot to read whiteboards / handouts
//   __showR(a,b)         redraw strips a..b; __st() status without waiting; __hide() remove overlay
//
// Subtitle strip region assumes 1080p frame with white burned-in subtitles at y≈905–995 (譯經院 style). Adjust SUB_Y/SUB_H if different.
(()=>{
const SUB_X=360,SUB_Y=905,SUB_W=1200,SUB_H=90;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const V=()=>document.querySelector('video');
const seek=(v,t,w)=>new Promise(r=>{let d=false;const h=()=>{if(d)return;d=true;v.removeEventListener('seeked',h);requestAnimationFrame(()=>setTimeout(r,w))};v.addEventListener('seeked',h);v.currentTime=t;setTimeout(h,8000)});
window.__S={id:null,ph:'idle',t:0,dur:null,rec:0,e:null,strips:[],groups:[],cursor:0};
async function ready(){for(let i=0;i<60;i++){const v=V();if(v&&v.duration>0&&v.readyState>=2){v.pause();return v}await sleep(500)}throw new Error('video not ready')}
async function recover(){const S=window.__S;S.rec++;const v=V();if(v){try{await v.play()}catch(e){}await sleep(1500);v.pause()}return ready()}
async function subs(v,step){const S=window.__S;const SW=510,SH=38,N=SW*SH;const bc=document.createElement('canvas');bc.width=SW;bc.height=SH;const bx=bc.getContext('2d',{willReadFrequently:true});let prev=null,prevN=0;const offs=[-1,1,-2,2,-SW,SW,-2*SW,2*SW,-SW-1,-SW+1,SW-1,SW+1];
 for(let t=1;t<S.dur-0.5;t+=step){if(!(v.duration>0)){v=await recover()}await seek(v,t,40);S.t=t;bx.drawImage(v,SUB_X,SUB_Y,SUB_W,SUB_H,0,0,SW,SH);const d=bx.getImageData(0,0,SW,SH).data;const L=new Uint8Array(N),B=new Uint8Array(N);
  for(let i=0;i<N;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];const l=(r*3+g*6+b)/10;L[i]=l;B[i]=(l>200&&Math.min(r,g,b)>180)?1:0}
  const M=new Uint8Array(N);let n=0;for(let y=2;y<SH-2;y++)for(let x=2;x<SW-2;x++){const i=y*SW+x;if(!B[i])continue;for(const o of offs){if(L[i+o]<90){M[i]=1;n++;break}}}
  if(n>=70){let diff=0;if(prev)for(let i=0;i<N;i++)if(M[i]!==prev[i])diff++;if(!prev||diff/Math.max(n,prevN)>0.3){const sc=document.createElement('canvas');sc.width=SW;sc.height=SH;const sx=sc.getContext('2d');const o=sx.createImageData(SW,SH);for(let i=0;i<N;i++){const val=M[i]?255:0;o.data[i*4]=o.data[i*4+1]=o.data[i*4+2]=val;o.data[i*4+3]=255}sx.putImageData(o,0,0);S.strips.push({t,c:sc});prev=M;prevN=n}}}}
async function boards(v,step){const S=window.__S;const W=64,H=36,N=W*H;const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});let cur=null;
 for(let t=2;t<S.dur-1;t+=step){if(!(v.duration>0)){v=await recover()}await seek(v,t,40);S.t=t;x.drawImage(v,0,0,W,H);const d=x.getImageData(0,0,W,H).data;const M=new Uint8Array(N);let wh=0;
  for(let i=0;i<N;i++){const mn=Math.min(d[i*4],d[i*4+1],d[i*4+2]);if(mn>185)wh++;else M[i]=1}
  if(wh/N<0.45)continue;if(cur){let diff=0;for(let i=0;i<N;i++)if(M[i]!==cur.m[i])diff++;if(diff/N<0.09&&t-cur.e<=step*2){cur.e=t;cur.m=M;continue}}cur={s:t,e:t,m:M};S.groups.push(cur)}}
window.__kick=function(id,hasSubs){const S=window.__S=Object.assign(window.__S,{id,ph:'load',t:0,dur:null,rec:0,e:null,strips:[],groups:[],cursor:0});
 (async()=>{try{const u=new URL(location.href);if(u.searchParams.get('v')!==id){const p=document.querySelector('#movie_player');if(p&&p.loadVideoById){p.loadVideoById(id)}else{location.href='/watch?v='+id;return}}await sleep(2500);let v=await ready();S.dur=v.duration;
  if(hasSubs){S.ph='subs';await subs(v,1.5)}S.ph='boards';await boards(v,3);S.ph='done'}catch(e){S.e=String(e)}})();return 'kicked '+id};
window.__st=function(){const S=window.__S;return{id:S.id,ph:S.ph,t:Math.round(S.t),n:S.strips.length,dur:S.dur&&Math.round(S.dur),rec:S.rec,e:S.e}};
window.__wait=async function(){for(let i=0;i<35;i++){if(window.__S.ph==='done'||window.__S.e)break;await sleep(1000)}const r=JSON.stringify(window.__st());return window.__S.ph==='done'?r+' '+window.__S.groups.map(g=>g.s+'-'+g.e).join(' '):r};
function ov(){let o=document.getElementById('__cl');if(!o){o=document.createElement('canvas');o.id='__cl';o.style.cssText='position:fixed;left:0;top:0;z-index:999999;background:#000;width:100vw;height:100vh';document.body.appendChild(o)}o.style.display='block';o.width=innerWidth;o.height=innerHeight;const x=o.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,o.width,o.height);return[o,x]}
window.__hide=()=>{const o=document.getElementById('__cl');if(o)o.style.display='none';return'hidden'};
window.__showR=function(a,b){const S=window.__S;const[o,x]=ov();const cols=4,rows=26;const cw=Math.floor(innerWidth/cols),rh=Math.floor(innerHeight/rows);const st=S.strips.slice(a,b);
 st.forEach((s,i)=>{const col=Math.floor(i/rows),row=i%rows;x.drawImage(s.c,col*cw,row*rh,cw-2,rh-1);if(row===0){x.fillStyle='#ff0';x.font='11px monospace';x.fillText(Math.round(s.t)+'s',col*cw+2,10)}});
 return{a,b:a+st.length,done:S.ph!=='subs'&&S.ph!=='load'&&a+st.length>=S.strips.length,t:[0,1,2,3].map(c=>st[c*rows]?Math.round(st[c*rows].t):0),last:st.length?Math.round(st[st.length-1].t):null}};
window.__next=async function(){const S=window.__S;const r=window.__showR(S.cursor,S.cursor+104);S.cursor=r.b;return r};
window.__grid=async function(ts,cols){cols=cols||4;let v=V();const[o,x]=ov();const rows=Math.ceil(ts.length/cols);const W=innerWidth/cols,H=Math.min(innerHeight/rows,W*9/16);
 for(let i=0;i<ts.length;i++){if(!(v.duration>0))v=await recover();await seek(v,ts[i],120);const X=(i%cols)*W,Y=Math.floor(i/cols)*H;x.drawImage(v,0,0,v.videoWidth,v.videoHeight,X,Y,W-4,H-4);x.fillStyle='#000';x.fillRect(X,Y,52,15);x.fillStyle='#ff0';x.font='13px monospace';x.fillText(Math.round(ts[i])+'s',X+2,Y+12)}return'ok'};
return 'helpers ready';})()
