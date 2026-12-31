/* BUILD 0.5.438 — isolated city map pan, pinch and zoom controller. */
(() => {
  'use strict';
  const cityStage=document.getElementById('cityMapStage'), cityImage=document.getElementById('cityMapImage');
  if(cityStage&&cityImage){
    const target=document.getElementById('cityMapTarget'),flash=document.getElementById('cityMapFlash'),readout=document.getElementById('cityMapReadout'),zoomInButton=document.getElementById('cityMapZoomIn'),zoomOutButton=document.getElementById('cityMapZoomOut');
    const MIN_ZOOM=2.6,MAX_ZOOM=10;
    let scale=MIN_ZOOM,x=0,y=0,busy=false,down=null,moved=false;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    function limits(){
      const r=cityStage.getBoundingClientRect(),iw=cityImage.naturalWidth||r.width,ih=cityImage.naturalHeight||r.height;
      const fit=Math.min(r.width/iw,r.height/ih),w=iw*fit*scale,h=ih*fit*scale;
      return {x:Math.max(0,(w-r.width)/2),y:Math.max(0,(h-r.height)/2)};
    }
    const constrain=()=>{const l=limits();x=clamp(x,-l.x,l.x);y=clamp(y,-l.y,l.y);};
    const paint=()=>{constrain();cityImage.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale('+scale+')';readout.textContent='ZOOM '+scale.toFixed(1)+'×';if(zoomInButton)zoomInButton.hidden=scale>=MAX_ZOOM-.001;if(zoomOutButton)zoomOutButton.hidden=scale<=MIN_ZOOM+.001;};
    function transition(ns,nx,ny,tx,ty){
      if(busy)return;busy=true;
      const os=scale,ox=x,oy=y;
      target.style.left=clamp(tx,0,cityStage.clientWidth)+'px';
      target.style.top=clamp(ty,0,cityStage.clientHeight)+'px';
      const showTarget=ns>os+.001;
      // The targeting boxes only appear while zooming in; the scan flash plays in both directions.
      if(showTarget){
        target.style.width='78%';target.style.height='68%';
        target.style.transform='translate(-50%,-50%) scale(1)';
        target.classList.add('active');
      }else{
        target.classList.remove('active');
      }
      flash.classList.remove('flicker');void flash.offsetWidth;flash.classList.add('flicker');
      // Use identical, visibly stepped timing on touch and desktop instead of a continuous easing curve.
      const zoomRatio=Math.max(ns,os)/Math.max(.001,Math.min(ns,os));
      const stages=clamp(Math.ceil(Math.log(zoomRatio)/Math.log(1.35)),2,5);
      const stageDuration=250;
      let stage=0;
      const step=()=>{
        stage++;
        const t=stage/stages;
        scale=os+(ns-os)*t;x=ox+(nx-ox)*t;y=oy+(ny-oy)*t;
        if(showTarget)target.style.transform='translate(-50%,-50%) scale('+(1-.72*t)+','+(1-.72*t)+')';
        paint();
        if(stage<stages){setTimeout(step,stageDuration);return;}
        scale=ns;x=nx;y=ny;paint();
        target.classList.remove('active');
        target.style.transform='translate(-50%,-50%)';
        busy=false;
      };
      setTimeout(step,stageDuration);
    }
    function zoomAt(cx,cy,factor){
      const r=cityStage.getBoundingClientRect(),px=cx-r.left-r.width/2,py=cy-r.top-r.height/2,n=clamp(scale*factor,MIN_ZOOM,MAX_ZOOM),ratio=n/scale;
      const l=limits(),nx=clamp(px-(px-x)*ratio,-Math.max(0,(cityImage.naturalWidth*Math.min(r.width/cityImage.naturalWidth,r.height/cityImage.naturalHeight)*n-r.width)/2),Math.max(0,(cityImage.naturalWidth*Math.min(r.width/cityImage.naturalWidth,r.height/cityImage.naturalHeight)*n-r.width)/2));
      const ny=py-(py-y)*ratio,ty=cy-r.top,tx=cx-r.left;
      transition(n,nx,ny,tx,ty);
    }
    cityStage.addEventListener('click',e=>{if(busy||moved||e.target.closest('button')||scale>=MAX_ZOOM-.001)return;zoomAt(e.clientX,e.clientY,2.15);});
    const activePointers=new Map();let pinchStart=0,pinchScale=1;
    cityStage.addEventListener('pointerdown',e=>{
      if(busy||e.target.closest('button'))return;cityStage.setPointerCapture(e.pointerId);activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activePointers.size===1){moved=false;down={id:e.pointerId,x:e.clientX,y:e.clientY,mx:x,my:y};}
      else if(activePointers.size===2){const pts=[...activePointers.values()];pinchStart=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);pinchScale=scale;down=null;}
    });
    cityStage.addEventListener('pointermove',e=>{
      if(!activePointers.has(e.pointerId)||busy)return;activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activePointers.size===2){const pts=[...activePointers.values()],dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);if(pinchStart>0&&Math.abs(dist-pinchStart)>3){moved=true;scale=clamp(pinchScale*dist/pinchStart,MIN_ZOOM,MAX_ZOOM);paint();}}
      else if(down&&down.id===e.pointerId){const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)+Math.abs(dy)>7)moved=true;if(moved){x=down.mx+dx;y=down.my+dy;paint();}}
    });
    const endPointer=e=>{activePointers.delete(e.pointerId);if(activePointers.size<2)pinchStart=0;if(!activePointers.size)down=null;};
    cityStage.addEventListener('pointerup',endPointer);cityStage.addEventListener('pointercancel',endPointer);
    cityStage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.2:.84);},{passive:false});
    const center=()=>{const r=cityStage.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
    zoomInButton?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const [a,b]=center();zoomAt(a,b,1.5);});
    document.getElementById('cityMapZoomOut')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const [a,b]=center();zoomAt(a,b,.67);});
    document.getElementById('cityMapReset')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(busy){return;}const r=cityStage.getBoundingClientRect();transition(MIN_ZOOM,0,0,r.width-82,r.height-82);});
    cityImage.addEventListener('load',paint);
    if(cityImage.complete)paint();
    window.addEventListener('resize',paint);
  }
})();
