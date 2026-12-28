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
cats.forEach(function(c,i){
  var b=document.createElement('button');b.className='chip';b.type='button';
  b.innerHTML=c.n+'<span class="n">\u00a0'+tools.filter(function(t){return t[4]===i}).length+'</span>';
  b.onclick=function(){cat=(cat===i?-1:i);render();};
  b.dataset.i=i;chips.appendChild(b);
});
function card(t){
  var a=document.createElement(t[5]?'a':'div');
  a.className='card'+(t[5]?'':' soon');
  if(t[5])a.href='/t/'+t[0]+'.html';
  var h='<b>'+t[1]+'</b><span>'+t[3]+'</span>';
  if(!t[5])h+='<i class="tag">قريبًا</i>';
  a.innerHTML=h;return a;
}
function render(){
  var nq=norm(q), shown=0;
  grid.innerHTML='';
  var frag=document.createDocumentFragment();
  cats.forEach(function(c,i){
    if(cat>-1&&i!==cat)return;
    var list=tools.filter(function(t){
      if(t[4]!==i)return false;
      if(!nq)return true;
      return norm(t[1]).indexOf(nq)>-1||norm(t[2]).indexOf(nq)>-1||norm(t[3]).indexOf(nq)>-1;
    });
    if(!list.length)return;
    var sec=document.createElement('section');sec.className='cat';sec.id='c'+i;
    sec.innerHTML='<h2>'+c.n+'<span class="n" style="color:var(--muted);font-size:.8rem;font-weight:600">'+list.length+'</span></h2><p class="sub">'+c.d+'</p>';
    var g=document.createElement('div');g.className='grid';
    list.forEach(function(t){g.appendChild(card(t));});
    sec.appendChild(g);frag.appendChild(sec);shown+=list.length;
  });
  grid.appendChild(frag);
  empty.hidden=shown>0;
  countEl.textContent=shown;
  Array.prototype.forEach.call(chips.children,function(b,idx){b.classList.toggle('on',idx===cat);});
}
var inp=document.getElementById('q');
inp.addEventListener('input',function(){q=inp.value.trim();render();});
document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==inp){e.preventDefault();inp.focus();}});
render();
var bt=document.getElementById('themeBtn');
})();
