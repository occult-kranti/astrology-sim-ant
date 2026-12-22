import * as THREE from '../lib/three.module.min.js';

const deg=Math.PI/180;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const xyz=(lon,lat,r)=>{
  const c=Math.cos(lat*deg)*r;
  return new THREE.Vector3(c*Math.cos(lon*deg),r*Math.sin(lat*deg),-c*Math.sin(lon*deg));
};
function line(points,color,radius,dash,opacity=1) {
  // Subdivide sparse edges to hug the sphere; use shortest longitude deltas.
  const vertices=[];
  points.forEach(([lon,lat],i)=>{
    if(i){
      const [l0,p0]=points[i-1], dx=((lon-l0+540)%360)-180, dy=lat-p0;
      const count=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/2);
      for(let j=1;j<count;j++)vertices.push(xyz(l0+dx*j/count,p0+dy*j/count,radius));
    }
    vertices.push(xyz(lon,lat,radius));
  });
  const options={color,opacity,transparent:opacity<1};
  const material=dash?new THREE.LineDashedMaterial({...options,dashSize:dash[0],gapSize:dash[1]}):new THREE.LineBasicMaterial(options);
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(vertices),material).computeLineDistances();
}
function release(group) {
  for(const child of [...group.children]){
    group.remove(child);child.geometry.dispose();child.material.map?.dispose();child.material.dispose();
  }
}
const patterns={IC:[.07,.027],ASC:[.015,.024],DSC:[.105,.037],ALIGNMENT:[.024,.024]};
export function createAstroGlobe(host,{land:coastlines=[],onUnavailable}={}) {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context) return null;
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Angular globe. Arrow keys rotate, plus and minus zoom, Home resets.');
  host.append(canvas);
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));

  const night=document.documentElement.dataset.uiTheme==='midnight';
  const scene=new THREE.Scene(), world=new THREE.Group();scene.add(world);
  const surfaces=new THREE.Group(), gridGroup=new THREE.Group(), tracks=new THREE.Group();
  world.add(surfaces,gridGroup,tracks);
  const camera=new THREE.OrthographicCamera(-1.3,1.3,1.3,-1.3,.01,30);
  camera.position.z=5;
  const ocean=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.MeshPhongMaterial({color:night?0x242126:0xf0e4c8,shininess:0,specular:0x000000}));
  surfaces.add(ocean);
  scene.add(new THREE.HemisphereLight(0xffffff,0xd8c49a,2.5));
  const light=new THREE.DirectionalLight(0xffffff,.9);
  light.position.set(-3,4,5);scene.add(light);
  const plate=document.createElement('canvas');plate.width=1440;plate.height=720;
  const pen=plate.getContext('2d');
  const p=([lon,lat])=>[(lon+180)*4,(90-lat)*4];
  if(pen){
    pen.fillStyle=night?'#574c3f':'#cdb88a';pen.strokeStyle=night?'#eadfc8':'#24170e';pen.lineWidth=2;
    for(const polygon of coastlines){
      if(polygon.length<3)continue;
      pen.beginPath();pen.moveTo(...p(polygon[0]));
      for(const point of polygon.slice(1))pen.lineTo(...p(point));
      pen.closePath();pen.fill();pen.stroke();
    }
  }
  const texture=new THREE.CanvasTexture(plate);texture.colorSpace=THREE.SRGBColorSpace;
  const terrain=new THREE.Mesh(new THREE.SphereGeometry(1.002,96,64),new THREE.MeshPhongMaterial({map:texture,transparent:true,alphaTest:.15,shininess:0,specular:0x000000}));
  surfaces.add(terrain);
  for(let lon=-180;lon<180;lon+=30)gridGroup.add(line([[lon,-89.98],[lon,89.98]],night?0xb5a88f:0x5c4733,1.005,null,.44));
  for(let lat=-60;lat<=60;lat+=30){
    const points=[]; for(let lon=-180;lon<=180;lon+=15)points.push([lon,lat]);
    gridGroup.add(line(points,night?0xb5a88f:0x5c4733,1.005,null,lat===0?.61:.44));
  }

  let disposed=false,frame=0,drag=null,zoomLevel=1;
  const draw=()=>{
    if(disposed||frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(!disposed){renderer.render(scene,camera);canvas.dispatchEvent(new Event('atlas-render'));}});
  };
  function resize(){
    const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;
    const aspect=width/height,half=1.26*Math.max(1,1/aspect);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();renderer.setSize(width,height,false);draw();
  }
  function rotate(dx,dy){
    world.rotation.y=(world.rotation.y+dx*deg)%(2*Math.PI);
    world.rotation.x=clamp(world.rotation.x+dy*deg,-Math.PI*.48,Math.PI*.48);
    draw();
  }
  function zoom(factor){zoomLevel=clamp(zoomLevel*factor,.65,2.5);camera.zoom=zoomLevel;camera.updateProjectionMatrix();draw();}
  function reset(){world.rotation.set(.18,-1.73,0,'XYZ');zoomLevel=1;camera.zoom=1;camera.updateProjectionMatrix();draw();}
  const stop=()=>{drag=null;};
  const down=e=>{if(e.isPrimary&&e.button===0){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}};
  const move=e=>{if(drag?.id===e.pointerId){rotate((e.clientX-drag.x)*.42,(e.clientY-drag.y)*.42);drag.x=e.clientX;drag.y=e.clientY;}};
  const actions=new Map([
    ['ArrowLeft',()=>rotate(-12,0)],['ArrowRight',()=>rotate(12,0)],['ArrowUp',()=>rotate(0,-12)],['ArrowDown',()=>rotate(0,12)],
    ['+',()=>zoom(1.15)],['=',()=>zoom(1.15)],['-',()=>zoom(1/1.15)],['Home',reset]
  ]);
  const key=e=>{const fn=actions.get(e.key);if(fn){e.preventDefault();fn();}};
  const lost=e=>{e.preventDefault();destroy();onUnavailable?.();};
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',stop],['pointercancel',stop],['lostpointercapture',stop],['keydown',key],['webglcontextlost',lost]];
  for(const [type,listener] of listeners)canvas.addEventListener(type,listener);
  const observer=new ResizeObserver(resize);observer.observe(host);
  function update({lines={},colors={},grid=true,land=true}={}){
    if(disposed)return;
    gridGroup.visible=!!grid;terrain.visible=!!land;release(tracks);
    for(const [name,points] of Object.entries(lines)){
      if(points?.length>=2)tracks.add(line(points,colors[name]||0xe9c384,1.014,patterns[name]));
    }
    draw();
  }
  function destroy(){
    if(disposed)return;
    disposed=true; cancelAnimationFrame(frame);observer.disconnect();
    for(const [type,listener] of listeners)canvas.removeEventListener(type,listener);
    [surfaces,gridGroup,tracks].forEach(release);
    renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }
  reset();resize();return {update,rotate,zoom,reset,resize,destroy};
}
