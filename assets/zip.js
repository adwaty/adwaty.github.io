/* stored (uncompressed) ZIP writer + batch download wiring for the batch tools */
(function(){
  var UI = window.UI = window.UI || {};
  var T=(function(){var t=[],c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++){c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);}t[n]=c>>>0;}return t;})();
  function crc32(u8){var c=0xFFFFFFFF;for(var i=0;i<u8.length;i++){c=T[(c^u8[i])&255]^(c>>>8);}return (c^0xFFFFFFFF)>>>0;}
  function u16(n){return [n&255,(n>>>8)&255];}
  function u32(n){return [n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];}
  function ab(blob){
    if(blob.arrayBuffer) return blob.arrayBuffer();
    return new Response(blob).arrayBuffer();
  }
  UI.zip = function(files){
    return Promise.all(files.map(function(f){
      return ab(f.blob).then(function(b){ return {name:f.name, data:new Uint8Array(b)}; });
    })).then(function(es){
      var parts=[], cen=[], off=0;
      es.forEach(function(e){
        var nm=new TextEncoder().encode(e.name), size=e.data.length, crc=crc32(e.data);
        var loc=new Uint8Array([].concat([80,75,3,4],u16(20),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(size),u32(size),u16(nm.length),u16(0)));
        parts.push(loc, nm, e.data);
        cen.push(new Uint8Array([].concat([80,75,1,2],u16(20),u16(20),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(size),u32(size),u16(nm.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(off))), nm);
        off += loc.length + nm.length + size;
      });
      var csize=cen.reduce(function(s,c){return s+c.length;},0);
      var end=new Uint8Array([].concat([80,75,5,6],u16(0),u16(0),u16(es.length),u16(es.length),u32(csize),u32(off),u16(0)));
      return new Blob(parts.concat(cen,[end]),{type:'application/zip'});
    });
  };
  UI.batchReady = function(files){
    var a=document.getElementById('dl'), acts=document.getElementById('acts');
    if(!a||!acts) return Promise.resolve(null);
    if(!files||!files.length){ acts.hidden=true; a.removeAttribute('href'); return Promise.resolve(null); }
    return UI.zip(files).then(function(z){
      a.href=URL.createObjectURL(z);
      a.setAttribute('download','adwaty-batch.zip');
      acts.hidden=false;
      return z;
    });
  };
})();
