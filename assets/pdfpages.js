/* shared PDF page thumbnails, selection and drag-reorder, export with pdf-lib */
(function(){
  var UI = window.UI = window.UI || {};
  var P = UI.pdf = {};

  P.open = function(file){
    if(!window.pdfjsLib) return Promise.reject(new Error('no pdf.js'));
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/assets/vendor/pdf.worker.min.js';
    return file.arrayBuffer().then(function(buf){
      return pdfjsLib.getDocument({data: buf}).promise;
    });
  };

  /* render thumbnails into host; returns the page order array */
  P.thumbs = function(doc, host, onChange){
    if(host._abort) host._abort.abort();
    host._abort = new AbortController();
    var sig = host._abort.signal;
    host.innerHTML = '';
    var order = [], items = [], selected = {};
    var chain = Promise.resolve();
    for(var i = 1; i <= doc.numPages; i++){
      (function(n){
        var card = document.createElement('div');
        card.className = 'pthumb';
        card.dataset.page = String(n - 1);
        var cv = document.createElement('canvas');
        var num = document.createElement('span');
        num.className = 'pnum';
        num.textContent = n;
        card.appendChild(cv); card.appendChild(num);
        host.appendChild(card);
        order.push(n - 1);
        items.push(card);
        chain = chain.then(function(){
          return doc.getPage(n).then(function(page){
            var vp = page.getViewport({scale: 0.28});
            cv.width = vp.width; cv.height = vp.height;
            return page.render({canvasContext: cv.getContext('2d'), viewport: vp}).promise;
          });
        });
      })(i);
    }
    /* tap to select */
    host.addEventListener('click', function(e){
      var card = e.target.closest ? e.target.closest('.pthumb') : null;
      if(!card || card._moved) return;
      card.classList.toggle('sel');
      if(onChange) onChange(P.state(host));
    }, {signal: sig});
    /* pointer drag to reorder */
    var dragEl = null, startX = 0, startY = 0;
    host.addEventListener('pointerdown', function(e){
      var card = e.target.closest ? e.target.closest('.pthumb') : null;
      if(!card) return;
      dragEl = card; startX = e.clientX; startY = e.clientY; card._moved = false;
    }, {signal: sig});
    host.addEventListener('pointermove', function(e){
      if(!dragEl) return;
      if(!dragEl._moved && (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8)){
        dragEl._moved = true; dragEl.classList.add('drag');
      }
      if(!dragEl._moved) return;
      var over = document.elementFromPoint(e.clientX, e.clientY);
      over = over && over.closest ? over.closest('.pthumb') : null;
      if(!over || over === dragEl) return;
      var kids = [].slice.call(host.children);
      if(kids.indexOf(over) < kids.indexOf(dragEl)) host.insertBefore(dragEl, over);
      else host.insertBefore(dragEl, over.nextSibling);
    }, {signal: sig});
    host.addEventListener('pointerup', function(){
      if(!dragEl) return;
      dragEl.classList.remove('drag');
      var moved = dragEl._moved;
      dragEl._moved = false;
      dragEl = null;
      setTimeout(function(){
        if(moved && onChange) onChange(P.state(host));
      }, 30);
    }, {signal: sig});
    return chain.then(function(){ return P.state(host); });
  };

  P.state = function(host){
    var cards = [].slice.call(host.children);
    return {
      order: cards.map(function(c){ return parseInt(c.dataset.page, 10); }),
      selected: cards.filter(function(c){ return c.classList.contains('sel'); }).map(function(c){ return parseInt(c.dataset.page, 10); }),
      total: cards.length
    };
  };

  P.export = function(bytes, order, name, rotMap){
    if(!window.PDFLib) return Promise.reject(new Error('no pdf-lib'));
    return PDFLib.PDFDocument.load(bytes).then(function(src){
      return PDFLib.PDFDocument.create().then(function(out){
        return out.copyPages(src, order).then(function(pages){
          pages.forEach(function(p, i){
            if(rotMap && rotMap[order[i]] != null) p.setRotation(PDFLib.degrees(rotMap[order[i]]));
            out.addPage(p);
          });
          return out.save();
        });
      });
    }).then(function(saved){
      var blob = new Blob([saved], {type: 'application/pdf'});
      var u = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = u; a.download = name || 'organized.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(u); }, 5000);
      return blob.size;
    });
  };
})();
