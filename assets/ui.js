/* shared: theme toggle + copy + download. ~1KB, no dependencies */
(function(){
  var root=document.documentElement;
  try{var t=localStorage.getItem('adwaty-theme');if(t)root.setAttribute('data-theme',t);}catch(e){}
  window.toggleTheme=function(){
    var cur=root.getAttribute('data-theme')||'dark';
    var next=cur==='dark'?'light':'dark';
    root.setAttribute('data-theme',next);
    try{localStorage.setItem('adwaty-theme',next);}catch(e){}
    var b=document.getElementById('themeBtn');if(b)b.textContent=next==='dark'?'☀':'☾';
  };
  document.addEventListener('DOMContentLoaded',function(){
    var b=document.getElementById('themeBtn');
    if(b){var cur=root.getAttribute('data-theme')||'dark';b.textContent=cur==='dark'?'☀':'☾';}
  });
  window.copyText=function(txt,btn){
    var done=function(){if(btn){var o=btn.textContent;btn.textContent='تم النسخ ✓';setTimeout(function(){btn.textContent=o;},1400);}};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done,function(){fallback(txt,done);});}
    else fallback(txt,done);
  };
  function fallback(txt,done){var ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');
    ta.style.position='fixed';ta.style.top='-1000px';document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');done();}catch(e){}document.body.removeChild(ta);}
  window.downloadText=function(name,txt,type){
    var b=new Blob([txt],{type:type||'text/plain;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');
    a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},1500);
  };

  /* remove the duplicate default action button the builder appends when a page already has its own */
  function dropDupRun(){
    var runs=document.querySelectorAll('[id="run"]');
    for(var i=1;i<runs.length;i++){
      var el=runs[i], row=el.parentNode;
      if(row&&row.className&&String(row.className).indexOf('row')>=0&&row.querySelectorAll('button').length===1){ row.remove(); }
      else if(el.parentNode){ el.remove(); }
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',dropDupRun);
  else dropDupRun();
})();

/* file fields: shared drop surface + previews */
(function(){
  var ACC={'application/pdf':'PDF','image/*':'صور PNG وJPG وWebP','image/png':'صور PNG','image/jpeg':'صور JPG','image/webp':'صور WebP','audio/*':'ملفات صوتية','video/*':'ملفات فيديو','text/csv':'ملف CSV','.csv':'CSV','application/json':'JSON','.json':'JSON','.txt':'نص'};
  function acceptText(input){
    var a=(input.getAttribute('accept')||'').trim();
    var multi=input.multiple?'يمكن اختيار أكثر من ملف · ':'';
    if(!a)return multi+'أي نوع ملف';
    var uniq=[];
    a.split(',').forEach(function(p){
      p=p.trim(); if(!p)return;
      var n=ACC[p]||(/^image\//.test(p)?'صور':(/^audio\//.test(p)?'ملفات صوتية':(/^video\//.test(p)?'ملفات فيديو':(p.charAt(0)==='.'?p.slice(1).toUpperCase():p))));
      if(uniq.indexOf(n)<0)uniq.push(n);
    });
    return multi+uniq.join(' · ');
  }
  function sizeText(b){return b<1024?b+' بايت':(b<1048576?Math.round(b/1024)+' كيلوبايت':(b/1048576).toFixed(1)+' ميجابايت');}
  function iconFor(type,name){
    var s=(type||'')+' '+(name||'');
    if(/pdf/i.test(s))return 'PDF';
    if(/^image\//.test(type||''))return 'IMG';
    if(/^audio\//.test(type||''))return '♪';
    if(/^video\//.test(type||''))return '▶';
    if(/zip|rar|7z/i.test(s))return 'ZIP';
    if(/word|\.doc/i.test(s))return 'DOC';
    if(/sheet|excel|csv/i.test(s))return 'XLS';
    return 'FILE';
  }
  var urls=[];
  function clearUrls(){urls.forEach(function(u){try{URL.revokeObjectURL(u);}catch(e){}});urls=[];}
  function loadPdf(cb){
    if(window.pdfjsLib)return cb(window.pdfjsLib);
    if(window.__pdfq){window.__pdfq.push(cb);return;}
    window.__pdfq=[cb];
    var s=document.createElement('script');s.src='/assets/vendor/pdf.min.js';
    s.onload=function(){try{window.pdfjsLib.GlobalWorkerOptions.workerSrc='/assets/vendor/pdf.worker.min.js';}catch(e){}
      var q=window.__pdfq||[];window.__pdfq=null;q.forEach(function(f){try{f(window.pdfjsLib);}catch(e){}});};
    s.onerror=function(){window.__pdfq=null;};
    document.head.appendChild(s);
  }
  function pdfThumb(file,box){
    loadPdf(function(lib){
      var fr=new FileReader();
      fr.onload=function(){
        try{
          lib.getDocument({data:new Uint8Array(fr.result)}).promise.then(function(pdf){return pdf.getPage(1);}).then(function(page){
            var v1=page.getViewport({scale:1});
            var sc=Math.min(56/v1.width,56/v1.height)*(window.devicePixelRatio||1)*1.4;
            var v=page.getViewport({scale:sc});
            var c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
            box.innerHTML='';box.appendChild(c);
            var ctx=c.getContext('2d');
            page.render({canvasContext:ctx,canvas:c,viewport:v}).promise.catch(function(){});
          }).catch(function(){});
        }catch(e){}
      };
      fr.readAsArrayBuffer(file);
    });
  }
  function render(input,list){
    list.innerHTML='';clearUrls();
    var fs=input.files;if(!fs||!fs.length)return;
    var n=Math.min(fs.length,8);
    for(var i=0;i<n;i++){(function(f){
      var it=document.createElement('div');it.className='fld-item';
      var th=document.createElement('div');th.className='fld-thumb';
      var meta=document.createElement('div');meta.className='fld-meta';
      var b=document.createElement('b');b.textContent=f.name;
      var sp=document.createElement('span');sp.textContent=sizeText(f.size);
      meta.appendChild(b);meta.appendChild(sp);
      if(f.type&&f.type.indexOf('image/')===0){
        var img=document.createElement('img');img.alt='';img.src=URL.createObjectURL(f);urls.push(img.src);th.appendChild(img);
      } else if(/pdf$/i.test(f.type||'')||/\.pdf$/i.test(f.name)){
        th.textContent='PDF';pdfThumb(f,th);
      } else { th.textContent=iconFor(f.type,f.name); }
      it.appendChild(th);it.appendChild(meta);list.appendChild(it);
    })(fs[i]);}
    if(fs.length>n){var more=document.createElement('div');more.className='fld-s';more.textContent='و'+(fs.length-n)+' ملفات أخرى';list.appendChild(more);}
  }
  function enhance(input){
    if(!input||input.dataset.fld)return;
    input.dataset.fld='1';
    var labelText='';
    if(input.id){
      var l=document.querySelector('label[for="'+input.id+'"]');
      if(l&&!l.contains(input)){labelText=l.textContent.trim();l.style.display='none';}
    }
    var wrap=document.createElement('div');wrap.className='fld';
    var zone=document.createElement('div');zone.className='fld-zone';
    var ico=document.createElementNS('http://www.w3.org/2000/svg','svg');
    ico.setAttribute('viewBox','0 0 24 24');ico.setAttribute('class','fld-ico');
    ico.innerHTML='<path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>';
    var t=document.createElement('div');t.className='fld-t';t.textContent=labelText||'اسحب الملف هنا أو اضغط للاختيار';
    var s=document.createElement('div');s.className='fld-s';s.textContent=acceptText(input);
    zone.appendChild(ico);zone.appendChild(t);zone.appendChild(s);
    input.parentNode.insertBefore(wrap,input);
    input.classList.add('fld-in');
    if(!input.getAttribute('aria-label'))input.setAttribute('aria-label',labelText||'اختيار ملف');
    zone.appendChild(input);
    wrap.appendChild(zone);
    var list=document.createElement('div');list.className='fld-list';wrap.appendChild(list);
    ['dragenter','dragover'].forEach(function(ev){input.addEventListener(ev,function(e){e.preventDefault();zone.classList.add('over');});});
    ['dragleave','drop'].forEach(function(ev){input.addEventListener(ev,function(e){e.preventDefault();zone.classList.remove('over');});});
    input.addEventListener('change',function(){render(input,list);});
    if(input.files&&input.files.length)render(input,list);
  }
  function scan(root){
    var ins=(root||document).querySelectorAll('input[type=file]');
    for(var i=0;i<ins.length;i++)enhance(ins[i]);
  }
  function mark(){
    var ps=document.querySelectorAll('.panel');
    for(var i=0;i<ps.length;i++){
      if(ps[i].querySelector('input[type=file]')) ps[i].classList.add('has-upload');
    }
  }
  function start(){
    scan(document);
    mark();
    if(window.MutationObserver){
      var mo=new MutationObserver(function(muts){
        muts.forEach(function(m){m.addedNodes&&m.addedNodes.forEach&&m.addedNodes.forEach(function(n){
          if(n.nodeType===1){if(n.tagName==='INPUT'&&n.type==='file')enhance(n);else scan(n);}
        });});
      });
      mo.observe(document.body,{childList:true,subtree:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();

  /* textareas start small and grow with what is typed */
  function grow(t){
    if(!t||t.tagName!=='TEXTAREA'||t.dataset.noGrow) return;
    var h=t.scrollHeight;
    t.style.height='auto';
    t.style.height=Math.min(Math.max(h+2,84),460)+'px';
  }
  document.addEventListener('input',function(e){ grow(e.target); },true);
  document.addEventListener('DOMContentLoaded',function(){
    [].forEach.call(document.querySelectorAll('textarea'),grow);
  });
  window.addEventListener('load',function(){
    [].forEach.call(document.querySelectorAll('textarea'),grow);
  });
})();
