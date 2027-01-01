/* shared audio engine: decode, waveform, selection handles, playback, WAV export */
(function(){
  var UI = window.UI = window.UI || {};
  var A = UI.audio = {};
  var ctx = null, src = null, startedAt = 0, offset = 0;

  A.ctx = function(){
    if(!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if(ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  A.load = function(file){
    return file.arrayBuffer().then(function(buf){
      return A.ctx().decodeAudioData(buf);
    });
  };

  /* peaks per pixel column */
  A.peaks = function(buffer, columns){
    var ch = buffer.numberOfChannels, len = buffer.length, step = Math.max(1, Math.floor(len / columns));
    var data = [];
    for(var c = 0; c < ch; c++) data.push(buffer.getChannelData(c));
    var out = new Array(columns);
    for(var i = 0; i < columns; i++){
      var start = i * step, end = Math.min(len, start + step), min = 1, max = -1;
      for(var j = start; j < end; j += 4){
        var v = 0;
        for(var c2 = 0; c2 < ch; c2++) v += data[c2][j] || 0;
        v /= ch;
        if(v < min) min = v;
        if(v > max) max = v;
      }
      out[i] = [min, max];
    }
    return out;
  };

  A.drawWave = function(canvas, buffer, sel){
    var w = canvas.width, h = canvas.height, g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);
    var mid = h / 2;
    g.fillStyle = 'rgba(255,255,255,.06)';
    g.fillRect(0, 0, w, h);
    if(sel){
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(0, 0, sel.a * w, h);
      g.fillRect(sel.b * w, 0, w - sel.b * w, h);
    }
    var p = A.peaks(buffer, w);
    g.fillStyle = sel ? '#b9a6ff' : 'rgba(185,166,255,.85)';
    for(var i = 0; i < p.length; i++){
      var y1 = mid - p[i][1] * mid * 0.95, y2 = mid - p[i][0] * mid * 0.95;
      g.fillRect(i, y1, 1, Math.max(1, y2 - y1));
    }
    g.strokeStyle = 'rgba(255,255,255,.18)';
    g.beginPath(); g.moveTo(0, mid); g.lineTo(w, mid); g.stroke();
  };

  /* two draggable handles over the waveform */
  A.select = function(host, canvas, onChange){
    var a = document.createElement('div'), b = document.createElement('div');
    a.className = 'ah a-start'; b.className = 'ah a-end';
    host.appendChild(a); host.appendChild(b);
    var sel = { a: 0.15, b: 0.85 }, drag = null;
    function place(){
      a.style.left = (sel.a * 100) + '%';
      b.style.left = (sel.b * 100) + '%';
      if(onChange) onChange(sel);
    }
    function pt(e){
      var r = host.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    }
    function down(which){
      return function(e){
        drag = which; e.preventDefault(); e.stopPropagation();
        try{ (which === 'a' ? a : b).setPointerCapture(e.pointerId); }catch(err){}
      };
    }
    a.addEventListener('pointerdown', down('a'));
    b.addEventListener('pointerdown', down('b'));
    window.addEventListener('pointermove', function(e){
      if(!drag) return;
      var p = pt(e);
      if(drag === 'a') sel.a = Math.min(p, sel.b - 0.01);
      else sel.b = Math.max(p, sel.a + 0.01);
      place();
    });
    window.addEventListener('pointerup', function(){ drag = null; });
    place();
    return {
      get: function(){ return {a: sel.a, b: sel.b}; },
      set: function(x, y){ sel.a = x; sel.b = y; place(); },
      reset: function(){ sel.a = 0.15; sel.b = 0.85; place(); }
    };
  };


  /* sample-level transform into a new buffer */
  A.process = function(buffer, fn){
    var c = A.ctx();
    var out = c.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    for(var ch = 0; ch < buffer.numberOfChannels; ch++){
      var src = buffer.getChannelData(ch), dst = out.getChannelData(ch);
      for(var i = 0; i < src.length; i++) dst[i] = fn(src[i], i, ch, src.length, buffer.sampleRate);
    }
    return out;
  };

  A.stop = function(){
    if(src){ try{ src.onended = null; src.stop(); }catch(e){} src = null; }
  };

  A.play = function(buffer, start, end, onEnd){
    A.stop();
    var c = A.ctx();
    src = c.createBufferSource();
    src.buffer = buffer;
    src.connect(c.destination);
    var dur = Math.max(0.01, end - start);
    src.onended = function(){ src = null; if(onEnd) onEnd(); };
    src.start(0, start, dur);
  };

  A.wav = function(buffer, start, end, gain, rate){
    gain = gain == null ? 1 : gain;
    rate = rate || 1;
    var ch = buffer.numberOfChannels;
    var s0 = Math.floor(start * buffer.sampleRate);
    var s1 = Math.min(buffer.length, Math.floor(end * buffer.sampleRate));
    var inRate = buffer.sampleRate;
    var outRate = Math.round(inRate / rate);
    var frames = Math.max(1, Math.floor((s1 - s0) / rate));
    var data = [];
    for(var c = 0; c < ch; c++) data.push(buffer.getChannelData(c));
    var bytes = 44 + frames * ch * 2;
    var ab = new ArrayBuffer(bytes), view = new DataView(ab);
    function str(o, s){ for(var i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); view.setUint32(4, bytes - 8, true); str(8, 'WAVE');
    str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, ch, true); view.setUint32(24, outRate, true);
    view.setUint32(28, outRate * ch * 2, true); view.setUint16(32, ch * 2, true);
    view.setUint16(34, 16, true); str(36, 'data'); view.setUint32(40, frames * ch * 2, true);
    var off = 44;
    for(var i = 0; i < frames; i++){
      var pos = s0 + i * rate;
      var i0 = Math.floor(pos), frac = pos - i0;
      for(var c3 = 0; c3 < ch; c3++){
        var d = data[c3];
        var v = (d[i0] || 0) * (1 - frac) + (d[i0 + 1] || 0) * frac;
        v = Math.max(-1, Math.min(1, v * gain));
        view.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7FFF, true);
        off += 2;
      }
    }
    return new Blob([ab], {type: 'audio/wav'});
  };

  A.time = function(s){
    s = Math.max(0, s || 0);
    var m = Math.floor(s / 60), r = s - m * 60;
    return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
  };
})();
