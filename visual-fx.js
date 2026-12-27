// Lightweight, original depth-based room lighting. No additional models,
// external textures, libraries or shadow maps. Off on low-power devices.
export function makeDepthLighting(T,renderer,enabled){
 let disabled=!enabled,sceneTarget=null,aoTarget=null,validated=false,screenScene=null,screenCam=null,quad=null,aoMat=null,compositeMat=null,warmup=0,slow=0,avg=.022,scale=.55;
 const size=new T.Vector2(),gl=renderer.getContext();
 const vertex='varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
 function init(){
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float'))throw Error('HDR offscreen target unavailable');
  sceneTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false});
  sceneTarget.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);sceneTarget.depthTexture.minFilter=T.NearestFilter;sceneTarget.depthTexture.magFilter=T.NearestFilter;
  aoTarget=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false});
  const uniforms={depthTex:{value:sceneTarget.depthTexture},resolution:{value:new T.Vector2(1,1)},invProjection:{value:new T.Matrix4()},projectionScale:{value:new T.Vector2(1,1)}};
  aoMat=new T.ShaderMaterial({uniforms,vertexShader:vertex,depthTest:false,depthWrite:false,toneMapped:false,fragmentShader:`
   varying vec2 vUV;uniform sampler2D depthTex;uniform vec2 resolution;uniform mat4 invProjection;uniform vec2 projectionScale;
   vec3 viewPoint(vec2 uv){float z=texture2D(depthTex,uv).r;vec4 p=invProjection*vec4(uv*2.0-1.0,z*2.0-1.0,1.0);return p.xyz/p.w;}
   void main(){
    float depth=texture2D(depthTex,vUV).r;if(depth>.99998){gl_FragColor=vec4(1.0);return;}
    vec3 p=viewPoint(vUV);vec2 px=1.5/resolution;
    vec3 a=p-viewPoint(vUV-vec2(px.x,0.0)),b=viewPoint(vUV+vec2(px.x,0.0))-p;
    vec3 d=p-viewPoint(vUV-vec2(0.0,px.y)),e=viewPoint(vUV+vec2(0.0,px.y))-p;
    vec3 n=normalize(cross(dot(a,a)<dot(b,b)?a:b,dot(d,d)<dot(e,e)?d:e)+vec3(0.0,0.0,.000001));if(n.z<0.0)n=-n;
    float occ=0.0;
    for(int i=0;i<12;i++){
     float fi=float(i);float phi=fi*2.39996323;
     float radius=(mod(fi,3.0)==0.0?.25:(mod(fi,3.0)==1.0?.52:.83));
     vec2 offset=vec2(cos(phi),sin(phi))*projectionScale*(radius*.5/max(.25,-p.z));
     vec2 uv=vUV+offset;if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0)continue;
     vec3 diff=viewPoint(uv)-p;float len=length(diff);
     float facing=max(0.0,dot(n,diff)/max(.001,len)-.075);
     float falloff=(1.0-smoothstep(.16,1.08,len))*smoothstep(.015,.055,len);
     occ+=facing*falloff;
    }
    float shade=clamp(1.0-occ*.235,.60,1.0);gl_FragColor=vec4(shade,shade,shade,1.0);
   }`});
  compositeMat=new T.ShaderMaterial({uniforms:{colorTex:{value:sceneTarget.texture},aoTex:{value:aoTarget.texture},aoEnabled:{value:1}},vertexShader:vertex,depthTest:false,depthWrite:false,toneMapped:true,fragmentShader:`
   varying vec2 vUV;uniform sampler2D colorTex;uniform sampler2D aoTex;uniform float aoEnabled;
   void main(){
    vec4 col=texture2D(colorTex,vUV);float shadow=mix(1.0,texture2D(aoTex,vUV).r,aoEnabled);
    gl_FragColor=vec4(col.rgb*shadow,col.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  screenScene=new T.Scene();screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  quad=new T.Mesh(new T.PlaneGeometry(2,2),aoMat);quad.frustumCulled=false;screenScene.add(quad);
 }
 function dispose(){sceneTarget?.dispose();aoTarget?.dispose();aoMat?.dispose();compositeMat?.dispose();quad?.geometry.dispose();sceneTarget=aoTarget=null;}
 return {
  render(scene,camera,dt=0){
   if(disabled){renderer.render(scene,camera);return;}
   // Adaptive load: lower AO resolution on a slow GPU, then transparently
   // switch to standard rendering if the device still struggles.
   if(warmup++>55&&dt>.001&&dt<.20){avg=avg*.94+dt*.06;slow=avg>.047?slow+1:Math.max(0,slow-2);if(slow>48){if(scale>.4){scale=.36;slow=0;warmup=0;}else{disabled=true;dispose();renderer.render(scene,camera);return;}}}
   const previousError=renderer.debug.onShaderError;let shaderFailed=false;
   try{
    if(!sceneTarget)init();
    renderer.getDrawingBufferSize(size);const width=Math.max(1,Math.floor(size.x)),height=Math.max(1,Math.floor(size.y)),aw=Math.max(1,Math.floor(width*scale)),ah=Math.max(1,Math.floor(height*scale));
    if(sceneTarget.width!==width||sceneTarget.height!==height){sceneTarget.setSize(width,height);validated=false;}
    if(aoTarget.width!==aw||aoTarget.height!==ah)aoTarget.setSize(aw,ah);
    renderer.debug.onShaderError=(...args)=>{shaderFailed=true;previousError?.(...args);};
    renderer.setRenderTarget(sceneTarget);
    if(!validated){if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Scene framebuffer unavailable');validated=true;}
    renderer.clear();renderer.render(scene,camera);
    aoMat.uniforms.resolution.value.set(width,height);
    aoMat.uniforms.invProjection.value.copy(camera.projectionMatrixInverse);
    aoMat.uniforms.projectionScale.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
    quad.material=aoMat;renderer.setRenderTarget(aoTarget);renderer.clear();renderer.render(screenScene,screenCam);
    quad.material=compositeMat;renderer.setRenderTarget(null);renderer.clear();renderer.render(screenScene,screenCam);
    if(shaderFailed)throw Error('Depth lighting shader unavailable');
   }catch(err){
    disabled=true;console.warn('Adaptive lighting: standard rendering fallback',err);
    renderer.setRenderTarget(null);dispose();renderer.render(scene,camera);
   }finally{renderer.debug.onShaderError=previousError;}
  },
  dispose
 };
}
