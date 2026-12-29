// Pick a small speech balloon in free screen space. Coordinates are CSS
// pixels, including the player, speaker, guest silhouettes and HUD controls.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
export function speechPlacement({W,H,w,h,head,people=[],controls=[],top=58,previous=null}){
 const margin=9,lo=margin,hi=Math.max(lo,W-w-margin),minY=Math.max(top,margin),maxY=Math.max(minY,H-h-margin);
 const target=head??{x:W*.5,y:minY+h+18},candidates=[];
 function candidate(x,y,prior=0){const r={x:clamp(x,lo,hi),y:clamp(y,minY,maxY),w,h,prior};if(!candidates.some(v=>Math.abs(v.x-r.x)<2&&Math.abs(v.y-r.y)<2))candidates.push(r);}
 // Prefer the open area over heads, then quiet space alongside.
 candidate(target.x-w*.5,target.y-h-24,-18);
 candidate(target.x+26,target.y-h*.55,4);candidate(target.x-w-26,target.y-h*.55,4);
 candidate(W*.5-w*.5,minY,-16);candidate(lo,minY,-10);candidate(hi,minY,-10);
 for(const p of people){
  candidate(p.x-w-12,target.y-h*.6,5);candidate(p.x+p.w+12,target.y-h*.6,5);
  candidate(p.x+p.w*.5-w*.5,p.y-h-12,-6);
  candidate(p.x+p.w*.5-w*.5,p.y+p.h+13,20);
 }
 if(previous)candidate(previous.x,previous.y,-25);
 // Finite search for narrow portrait screens and furniture-heavy rooms.
 for(let y=minY;y<=maxY+.1;y+=Math.max(25,h*.52))for(let x=lo;x<=hi+.1;x+=Math.max(22,w*.42))candidate(x,y,15);
 candidate(hi,maxY,25);
 const score=r=>{
  const blocks=people.reduce((s,p)=>s+overlap(r,p)*(p.primary?1:0.6),0),ui=controls.reduce((s,p)=>s+overlap(r,p),0);
  const dx=target.x-clamp(target.x,r.x,r.x+r.w),dy=target.y-clamp(target.y,r.y,r.y+r.h);
  return {r,blocks,ui,value:Math.hypot(dx,dy)+r.prior+Math.max(0,r.y-target.y)*.17,overlap:blocks+ui*2};
 };
 const sorted=candidates.map(score).sort((a,b)=> (a.overlap-b.overlap)||a.value-b.value);
 const best=sorted[0]??score({x:lo,y:minY,w,h,prior:0});
 return {...best.r,covered:best.blocks,controlOverlap:best.ui};
}
// A compact curved tail points towards the speaker without crossing the
// speaker's face or the other player. Long-distance labels stay readable.
export function speechTail(rect,head,maxLength=43){
 if(!head)return '';
 const {x,y,w,h}=rect,cx=x+w*.5,cy=y+h*.5;
 const dx=head.x-cx,dy=head.y-cy;
 const vertical=Math.abs(dy)/(h*.5||1)>Math.abs(dx)/(w*.5||1);
 let sx,sy,ux,uy;
 if(vertical){sx=clamp(head.x,x+18,x+w-18);sy=dy>0?y+h-2:y+2;ux=1;uy=0;}
 else{sx=dx>0?x+w-2:x+2;sy=clamp(head.y,y+16,y+h-16);ux=0;uy=1;}
 const vx=head.x-sx,vy=head.y-sy,len=Math.hypot(vx,vy);
 if(len<5)return '';
 const length=Math.min(maxLength,Math.max(10,len-5)),tx=sx+vx/len*length,ty=sy+vy/len*length;
 return 'M '+(sx-ux*8)+' '+(sy-uy*8)+' Q '+(sx+vx/len*length*.45-ux*3)+' '+(sy+vy/len*length*.45-uy*3)+' '+tx+' '+ty+' Q '+(sx+vx/len*length*.36+ux*7)+' '+(sy+vy/len*length*.36+uy*7)+' '+(sx+ux*8)+' '+(sy+uy*8)+' Z';
}
