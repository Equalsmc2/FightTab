/* Optional panorama for the existing sky and its reflection. Providers own their media and clocks. */
(function(g){
  'use strict';
  let provider=null,clock=null,previous=null,stamp=null,uploaded=false,texture=null,owner=null;
  const state={active:false,error:'',uploads:0};
  function set(next,getTime=null){
    if(next!==null&&typeof next!=='function')throw TypeError('Expected a frame provider or null');
    if(getTime!==null&&typeof getTime!=='function')throw TypeError('Expected a clock in seconds');
    if(!next&&owner)release(owner);
    provider=next;clock=getTime;previous=null;uploaded=false;state.active=false;state.error='';
  }
  function reset(){texture=null;owner=null;previous=null;uploaded=false;state.active=false;}
  function bind(gl,localTime){
    state.active=false;
    if(!provider)return 0;
    try{
      const time=clock?clock():localTime;
      const frame=provider(time);
      if(!frame?.source)return 0;
      const src=frame.source,revision=frame.revision??src.currentTime??0;
      const width=src.videoWidth??src.naturalWidth??src.width,height=src.videoHeight??src.naturalHeight??src.height;
      if(!(width>0&&height>0)||('readyState' in src&&src.readyState<2))return 0;
      gl.activeTexture(gl.TEXTURE3);
      if(!texture){
        owner=gl;texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      }else gl.bindTexture(gl.TEXTURE_2D,texture);
      if(!uploaded||src!==previous||stamp!==revision){
        if(width>gl.getParameter(gl.MAX_TEXTURE_SIZE)||height>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw RangeError('Panorama exceeds texture size');
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
        previous=src;stamp=revision;uploaded=true;state.uploads++;
      }
      state.active=true;
      return Math.min(.65,Math.max(0,Number.isFinite(frame.opacity)?frame.opacity:.36));
    }catch(err){
      set(null);state.error=String(err.message||err);return 0;
    }finally{gl.activeTexture(gl.TEXTURE0);}
  }
  function release(gl){if(texture)gl.deleteTexture(texture);reset();}
  g.FT.NonCannonProjection={set,bind,release,reset,state};
})(globalThis);
