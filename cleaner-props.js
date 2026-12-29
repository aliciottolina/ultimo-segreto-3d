// Lightweight work equipment and two comic held props for the roaming NPCs.
export function makeCleanerProps(T,actor,{box,ball,cyl,material,batch}){
 const cart=new T.Group();cart.name='Carrello pulizie';cart.userData.interactionOutline=true;
 const metal=0x9ca9ab,frame=0x3c5458,base=0x6d8584;
 box(.57,.07,.63,frame,0,.14,0,cart);box(.57,.06,.63,base,0,.55,0,cart);
 for(const x of [-.245,.245])for(const z of [-.255,.255]){
  box(.035,.72,.035,metal,x,.51,z,cart);const wheel=cyl(.075,.052,0x263336,x,.075,z,cart);wheel.rotation.z=Math.PI/2;
  const hub=cyl(.029,.057,0xabb7b5,x,.075,z,cart);hub.rotation.z=Math.PI/2;
 }
 box(.52,.04,.04,metal,0,.90,-.27,cart);box(.53,.04,.04,metal,0,.90,.27,cart);
 // Bucket with wringer, water and folded cleaning cloths.
 const bucket=new T.Group();bucket.position.set(-.12,.18,.04);cart.add(bucket);
 cyl(.174,.30,0x267d91,0,.16,0,bucket);cyl(.18,.034,0x185d70,0,.31,0,bucket);cyl(.14,.013,0x7dbccd,0,.333,0,bucket);
 box(.19,.13,.14,0x627d83,0,.37,-.08,bucket);for(let i=0;i<4;i++)box(.023,.014,.1,0x324d52,-.065+i*.043,.442,-.08,bucket);
 for(let i=0;i<3;i++){const x=-.17+i*.17,col=[0xe8c05c,0x83b8bc,0xc17a82][i];cyl(.048,.20,col,x,.67,-.10,cart);cyl(.025,.055,0xe5ece7,x,.795,-.10,cart);box(.057,.025,.048,0xe5ece7,x+.014,.831,-.10,cart);}
 for(let i=0;i<3;i++)box(.17,.032,.17,[0xe7d9bd,0x7cb1b0,0xc9d2bc][i],.16,.60+i*.03,.15,cart);
 box(.14,.30,.23,0x475c61,.20,.32,.12,cart);
 batch(cart);batch(bucket);
 const mop=new T.Group();mop.name='Mocio';actor.add(mop);
 const shaft=cyl(.017,1,0xb6c4c6,0,.5,0,mop),grip=cyl(.026,.16,0x2d6872,0,1.04,0,mop);
 const head=new T.Group();mop.add(head);box(.35,.036,.16,0x377c8d,0,.038,0,head);
 for(let i=0;i<9;i++)box(.037,.045,.19,i%2?0xdddccd:0xf0f0e2,-.16+i*.04,.019,0,head);
 batch(head);mop.visible=false;
 const left=actor.userData.limbs.find(l=>l.side===-1),right=actor.userData.limbs.find(l=>l.side===1);
 const pack=new T.Group();left.hand.add(pack);pack.position.set(0,.039,.037);pack.rotation.x=-.22;
 box(.14,.21,.062,0xf5ab46,0,.09,0,pack);box(.139,.033,.066,0x9b443a,0,.179,0,pack);
 box(.139,.027,.066,0x9b443a,0,.001,0,pack);ball(0,.101,.034,.049,0xffe6a3,pack,[1.15,.85,.16]);pack.visible=false;
 const chip=new T.Group();right.hand.add(chip);box(.067,.043,.018,0xe8b755,0,.018,.037,chip).rotation.z=.22;chip.visible=false;
 const poms=[];
 for(const limb of [left,right]){
  const g=new T.Group();limb.hand.add(g);g.position.set(0,.015,.065);ball(0,0,0,.061,0xf8deb5,g);
  for(let i=0;i<27;i++){const a=i*2.399963,cy=1-2*(i+.5)/27,r=Math.sqrt(1-cy*cy),x=Math.cos(a)*r,z=Math.sin(a)*r;
   const o=ball(x*.083,cy*.083,z*.083,.048,i%3===0?0xffd865:i%2?0xc34a91:0xf4a9cf,g,[.50,1.08,.56]);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,cy,z));
  }batch(g);g.visible=false;poms.push(g);
 }
 return {cart,mop,shaft,grip,head,pack,chip,poms};
}
