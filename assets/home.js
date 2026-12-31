(function(){
var D=window.ADWATY, cats=D.cats, tools=D.tools;
var q='', cat=-1;
var norm=function(s){
  return (s||'').toLowerCase()
   .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
   .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
};
var grid=document.getElementById('grid'), empty=document.getElementById('empty'), countEl=document.getElementById('count');
var chips=document.getElementById('chips');
var all=document.createElement('button');all.className='chip on';all.type='button';
all.innerHTML='الكل<span class="n">\u00a0'+tools.length+'</span>';
all.onclick=function(){cat=-1;render();};
chips.appendChild(all);
cats.forEach(function(c,i){
  var b=document.createElement('button');b.className='chip';b.type='button';
  b.innerHTML=c.n+'<span class="n">\u00a0'+tools.filter(function(t){return t[4]===i}).length+'</span>';
  b.onclick=function(){cat=i;render();};
  b.dataset.i=i;chips.appendChild(b);
});
function card(t){
  var a=document.createElement(t[5]?'a':'div');
  a.className='card'+(t[5]?'':' soon');
  if(t[5])a.href='/t/'+t[0]+'.html';
  var h='<svg class="ic" aria-hidden="true"><use href="#i-'+(t[6]||'tool')+'"></use></svg><b>'+t[1]+'</b>';
  if(!t[5])h+='<i class="tag">قريبًا</i>';
  a.innerHTML=h;return a;
}
function render(){
  var nq=norm(q), shown=0;
  grid.innerHTML='';
  var frag=document.createDocumentFragment();
  var pool=tools.filter(function(t){
    if(cat>-1&&t[4]!==cat)return false;
    if(!nq)return true;
    return norm(t[1]).indexOf(nq)>-1||norm(t[2]).indexOf(nq)>-1||norm(t[3]).indexOf(nq)>-1;
  });
  if(pool.length){
    var sec=document.createElement('section');sec.className='cat';
    var head=cat>-1?('<h2>'+cats[cat].n+'<span class="n">'+pool.length+'</span></h2>'):'';
    sec.innerHTML=head;
    var g=document.createElement('div');g.className='grid';
    pool.forEach(function(t){g.appendChild(card(t));});
    sec.appendChild(g);frag.appendChild(sec);shown=pool.length;
  }
  grid.appendChild(frag);
  empty.hidden=shown>0;
  countEl.textContent=shown;
  Array.prototype.forEach.call(chips.children,function(b,idx){b.classList.toggle('on',idx-1===cat);});
}
var inp=document.getElementById('q');
inp.addEventListener('input',function(){q=inp.value.trim();render();});
document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==inp){e.preventDefault();inp.focus();}});
render();
var bt=document.getElementById('themeBtn');
})();
