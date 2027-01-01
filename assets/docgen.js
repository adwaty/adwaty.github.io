/* shared document engine: one A4 sheet, per-type fields, print or save as PDF */
(function(){
  var UI = window.UI = window.UI || {};
  var D = UI.doc = {};

  D.sheetHTML = function(cfg, d){
    var money = function(n){ return Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}); };
    var sub = d.items.reduce(function(s,it){ return s + (it.qty||0)*(it.price||0); }, 0);
    var disc = sub * (d.discount||0)/100;
    var tax = (sub - disc) * (d.tax||0)/100;
    var total = sub - disc + tax;
    var rows = d.items.map(function(it,i){
      var line = (it.qty||0)*(it.price||0);
      return '<tr><td>'+(i+1)+'</td><td>'+esc(it.desc||'')+'</td><td class="n">'+(it.qty||0)+'</td>'
        + (cfg.prices ? '<td class="n">'+money(it.price||0)+'</td><td class="n">'+money(line)+'</td>' : '')
        + '</tr>';
    }).join('');
    return '<div class="sheet">'
      + '<div class="sh-head"><div><b>'+cfg.title+'</b><div class="sh-sub">'+(d.seller||'')+'</div></div>'
      + '<div class="sh-meta">'
      + (d.number ? '<div><span>رقم المستند</span><b>'+esc(d.number)+'</b></div>' : '')
      + (d.date ? '<div><span>التاريخ</span><b>'+esc(d.date)+'</b></div>' : '')
      + (cfg.paid ? '<div><span>الحالة</span><b>مدفوع</b></div>' : '')
      + '</div></div>'
      + (d.buyer ? '<div class="sh-to"><span>إلى</span><b>'+esc(d.buyer)+'</b></div>' : '')
      + '<table class="sh-tb"><thead><tr><th>#</th><th>الوصف</th><th class="n">الكمية</th>'
      + (cfg.prices ? '<th class="n">السعر</th><th class="n">الإجمالي</th>' : '') + '</tr></thead><tbody>'
      + rows + '</tbody></table>'
      + (cfg.prices ? '<div class="sh-tot">'
          + '<div><span>المجموع</span><b>'+money(sub)+'</b></div>'
          + (d.discount ? '<div><span>الخصم '+d.discount+'%</span><b>'+money(disc)+'</b></div>' : '')
          + (d.tax ? '<div><span>الضريبة '+d.tax+'%</span><b>'+money(tax)+'</b></div>' : '')
          + '<div class="sh-grand"><span>الإجمالي</span><b>'+money(total)+'</b></div></div>' : '')
      + (d.note ? '<div class="sh-note">'+esc(d.note)+'</div>' : '')
      + '</div>';
  };

  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  D.render = function(cfg, host, data){
    host.innerHTML = D.sheetHTML(cfg, data);
  };

  D.print = function(){
    document.body.classList.add('printing');
    window.print();
    setTimeout(function(){ document.body.classList.remove('printing'); }, 500);
  };
})();
