// Edge-docked dialogue journal. It does not track heads or alter the camera;
// the compact panel sits above the scene beneath any overlapping HUD items.
export function dialogueDock({W,H,w,h,controls=[],margin=10}) {
 const x=Math.max(margin,(W-w)/2),right=x+w;
 const relevant=controls.filter(c=>c.y<H*.38&&c.x<right+4&&c.x+c.w>x-4);
 const top=Math.max(margin,...relevant.map(c=>c.y+c.h+8));
 return {x,y:Math.max(margin,Math.min(top,H-h-margin)),w,h};
}
