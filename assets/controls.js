/* shared interactive controls: sliders, live preview, drag-select, swatches, chips */
(function(){
  var UI = window.UI = {};

  /* range slider with readout + optional paired number field */
  UI.slider = function(rangeEl, opts){
    opts = opts || {};
    if(!rangeEl) return null;
    var wrap = document.createElement('div'); wrap.className = 'sl';
    var out = document.createElement('span'); out.className = 'sl-out';
    rangeEl.parentNode.insertBefore(wrap, rangeEl);
    wrap.appendChild(rangeEl); wrap.appendChild(out);
    var numEl = opts.numberEl || null;
    function fmt(v){ return (opts.format ? opts.format(v) : String(v)) + (opts.suffix || ''); }
    function sync(from){
      var v = parseFloat(rangeEl.value);
      out.textContent = fmt(v);
      if(numEl && from !== 'num') numEl.value = v;
      if(opts.onInput) opts.onInput(v);
    }
    rangeEl.addEventListener('input', function(){ sync('range'); });
    if(numEl){
      numEl.addEventListener('input', function(){
        var v = parseFloat(numEl.value);
        if(!isFinite(v)) return;
        var min = parseFloat(rangeEl.min), max = parseFloat(rangeEl.max);
        if(isFinite(min) && v < min) v = min;
        if(isFinite(max) && v > max) v = max;
        rangeEl.value = v; sync('num');
      });
      numEl.addEventListener('change', function(){ numEl.value = rangeEl.value; });
    }
    sync();
    return { set: function(v){ rangeEl.value = v; sync(); }, get: function(){ return parseFloat(rangeEl.value); } };
  };

  /* debounced canvas preview */
  UI.preview = function(canvas, draw){
    var pending = false, last = 0;
    function run(){
      pending = false; last = Date.now();
      try { draw(canvas.getContext('2d'), canvas); } catch(e){}
    }
    return {
      schedule: function(){ if(pending) return; pending = true; (window.requestAnimationFrame || setTimeout)(run); },
      now: run
    };
  };

  /* drag-to-select box with four handles over a canvas */
  UI.dragBox = function(host, canvas, onChange){
    var box = document.createElement('div'); box.className = 'selbox';
    ['nw','ne','sw','se'].forEach(function(k){ var h = document.createElement('span'); h.className = 'h ' + k; h.dataset.h = k; box.appendChild(h); });
    host.appendChild(box);
    var rect = {x:0.1, y:0.1, w:0.8, h:0.8};
    var drag = null;
    function place(){
      box.style.left = (rect.x*100) + '%';
      box.style.top = (rect.y*100) + '%';
      box.style.width = (rect.w*100) + '%';
      box.style.height = (rect.h*100) + '%';
    }
    function clamp(v){ return Math.max(0, Math.min(1, v)); }
    function emit(){ place(); if(onChange) onChange({x:rect.x,y:rect.y,w:rect.w,h:rect.h}); }
    function point(e){
      var r = host.getBoundingClientRect();
      return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
    }
    function down(e){
      var t = e.target, mode = (t.dataset && t.dataset.h) ? t.dataset.h : 'move';
      drag = { mode: mode, start: point(e), r0: {x:rect.x,y:rect.y,w:rect.w,h:rect.h} };
      box.setPointerCapture && box.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
    function move(e){
      if(!drag) return;
      var p = point(e), dx = p.x - drag.start.x, dy = p.y - drag.start.y, r0 = drag.r0;
      if(drag.mode === 'move'){
        rect.x = clamp(Math.min(r0.x + dx, 1 - r0.w));
        rect.y = clamp(Math.min(r0.y + dy, 1 - r0.h));
      } else {
        var x1 = r0.x, y1 = r0.y, x2 = r0.x + r0.w, y2 = r0.y + r0.h;
        if(drag.mode.indexOf('w') > -1) x1 = clamp(r0.x + dx);
        if(drag.mode.indexOf('e') > -1) x2 = clamp(r0.x + r0.w + dx);
        if(drag.mode.indexOf('n') > -1) y1 = clamp(r0.y + dy);
        if(drag.mode.indexOf('s') > -1) y2 = clamp(r0.y + r0.h + dy);
        rect.x = Math.min(x1, x2); rect.w = Math.max(0.05, Math.abs(x2 - x1));
        rect.y = Math.min(y1, y2); rect.h = Math.max(0.05, Math.abs(y2 - y1));
      }
      emit();
    }
    function up(e){ drag = null; }
    box.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    place();
    return {
      get: function(){ return {x:rect.x,y:rect.y,w:rect.w,h:rect.h}; },
      set: function(r){ rect.x=r.x; rect.y=r.y; rect.w=r.w; rect.h=r.h; emit(); },
      reset: function(){ rect = {x:0.1,y:0.1,w:0.8,h:0.8}; emit(); },
      show: function(v){ box.style.display = v ? '' : 'none'; }
    };
  };

  /* colour swatches */
  UI.swatches = function(host, colors, onPick){
    host.className = (host.className ? host.className + ' ' : '') + 'sws';
    colors.forEach(function(c, i){
      var b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.dataset.c = c;
      b.setAttribute('aria-label', c);
      b.addEventListener('click', function(){
        Array.prototype.forEach.call(host.children, function(x){ x.classList.remove('on'); });
        b.classList.add('on'); onPick(c);
      });
      host.appendChild(b);
      if(i === 0) b.classList.add('on');
    });
  };

  /* toggle chips */
  UI.chips = function(host, items, onPick){
    host.className = (host.className ? host.className + ' ' : '') + 'tchips';
    items.forEach(function(it, i){
      var b = document.createElement('button'); b.type = 'button'; b.textContent = it.label; b.dataset.v = it.value;
      b.addEventListener('click', function(){
        Array.prototype.forEach.call(host.children, function(x){ x.classList.remove('on'); });
        b.classList.add('on'); onPick(it.value);
      });
      host.appendChild(b);
      if(i === 0) b.classList.add('on');
    });
  };

  /* read an image file into an HTMLImageElement */
  UI.readImage = function(file){
    return new Promise(function(res, rej){
      if(!file) return rej(new Error('no file'));
      var img = new Image();
      img.onload = function(){ res(img); };
      img.onerror = function(){ rej(new Error('decode')); };
      img.src = URL.createObjectURL(file);
    });
  };

  /* format bytes */
  UI.bytes = function(n){
    if(n < 1024) return n + ' بايت';
    if(n < 1048576) return Math.round(n/1024) + ' كيلوبايت';
    return (n/1048576).toFixed(1) + ' ميجابايت';
  };
})();
