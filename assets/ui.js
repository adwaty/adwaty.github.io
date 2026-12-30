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
