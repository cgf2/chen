/* ===== 陈氏家族 · 古书翻页引擎（与 ls.html 同风格） =====
   用法：页面里先定义 GS_PAGES 数组，再引入本脚本。
   页面对象：
   {type:'cover', big, sub, era, extra}          封面
   {type:'end'}                                   封底
   {type:'cols', folio:'卷一 · 第三页', seal:{t,pos}, segs:[...]}
   segs 元素：
   {k:'chap', t}          章题（顶格墨书大题，独占一列）
   {k:'sub',  t}          小节题（朱色，独占一列）
   {k:'lab',  t}          字段标签（独占一列）
   {k:'item', t, href?}   条目（独占一列，可带链接）
   {k:'para', t, ni?}     正文（缩进两格，逐列填满；ni=true 不缩进）
======================================================== */
(function(){
var STITCH = '<div class="gutter"><i></i><i></i><i></i><i></i></div>';

function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

/* 一个人名格：排行小字在框上方；框内仅竖排姓名，不再显示年份 */
function cellHtml(it){
  var attrs='';
  if(it.name) attrs+=' data-name="'+esc(it.name)+'"';
  var href=it.href||'#';
  return '<div class="cellbox">'
    +(it.ord?'<span class="ord">'+esc(it.ord)+'</span>':'')
    +'<a class="cell'+(it.cur?' cur':'')+(it.self?' self':'')+'" href="'+esc(href)+'"'+attrs+'>'
    +'<span class="nm">'+esc(it.t)+'</span>'
    +'</a></div>';
}
function rosterHtml(spec){
  var items=spec.items||[];
  var rowsN=Math.max(2,Math.ceil(items.length/5));
  return '<div class="roster-wrap">'
    +(spec.chap?'<div class="col chap">'+esc(spec.chap)+'</div>':'')
    +'<div class="roster" style="grid-template-rows:repeat('+rowsN+',minmax(0,1fr))">'
    +items.map(function(it){return cellHtml(it);}).join('')
    +'</div>'
    +'</div>';
}

function buildPage(spec){
  var pg=document.createElement('div');
  pg.className='pg'+(spec.type==='mix'?' is-mix':'');
  var html='<div class="frame"></div>';
  if(spec.corner&&spec.corner.length){
    html+='<div class="corner">'+spec.corner.map(function(c){
      return '<a href="'+esc(c.href||'#')+'"'+(c.goto!==undefined&&c.goto!==null?' data-goto="'+esc(c.goto)+'"':'')+(c.alt?' class="alt"':'')+'>'+esc(c.t)+'</a>';
    }).join('')+'</div>';
  }
  if(spec.type==='cover'){
    html+='<div class="cover-face">'
      +'<div class="big">'+esc(spec.big)+'</div>'
      +'<div class="sub">'+esc(spec.sub)+'</div>'
      +(spec.era?'<div class="era">'+esc(spec.era)+'</div>':'')
      +(spec.extra||'')
      +'<div class="seal">'+esc(spec.seal||'陈氏家谱')+'</div>'
      +'</div>';
  }else if(spec.type==='end'){
    html+='<div class="cover-face"><div class="big" style="right:44%;top:30%;font-size:min(10vw,48px);">完</div></div>';
  }else if(spec.type==='roster'){
    html+=rosterHtml(spec);
    html+='<div class="folio">'+esc(spec.folio||'')+'</div>';
    if(spec.seal) html+='<div class="seal small" style="'+(spec.seal.pos||'bottom:12%;left:16%;')+'">'+esc(spec.seal.t)+'</div>';
  }else if(spec.type==='mix'){
    /* 顶：父名横条（在名字上方） 中：竖排行年（大题=姓名，加大） 底：诸子字格（仅名字） */
    var kids=spec.items||[];
    var father=spec.father;
    if(father) html+='<a class="father-bar" href="'+esc(father.href||'#')+'"><b>父</b>'+esc(father.t)+'</a>';
    html+='<div class="cols mix-top" data-cols></div>';
    html+='<div class="roster mini">'
      +kids.map(function(it){return cellHtml(it);}).join('')
      +'</div>';
    html+='<div class="folio">'+esc(spec.folio||'')+'</div>';
    if(spec.seal) html+='<div class="seal small" style="'+(spec.seal.pos||'bottom:8%;left:16%;')+'">'+esc(spec.seal.t)+'</div>';
  }else{
    html+='<div class="cols" data-cols></div>';
    html+='<div class="folio">'+esc(spec.folio||'')+'</div>';
    if(spec.seal) html+='<div class="seal small" style="'+(spec.seal.pos||'bottom:12%;left:16%;')+'">'+esc(spec.seal.t)+'</div>';
  }
  html+=STITCH;
  pg.innerHTML=html;
  pg._spec=spec;
  return pg;
}

function fillCols(el,segs){
  el.innerHTML='';
  var failed=false,cur=null;

  function newCol(cls){
    cur=document.createElement('div');
    cur.className='col'+(cls?' '+cls:'');
    el.appendChild(cur);
    if(el.scrollWidth>el.clientWidth+2) failed=true;
  }
  function setWhole(cls,text,href){
    newCol(cls);
    if(href){
      var a=document.createElement('a');
      a.href=href;
      if(text.indexOf('<')>=0) a.innerHTML=text; else a.textContent=text;
      cur.appendChild(a);
    }else if(String(text).indexOf('<')>=0) cur.innerHTML=text;
    else cur.textContent=text;
    if(cur.scrollHeight>cur.clientHeight+1) failed=true;
    cur=null;
  }
  function room(text){
    var base=cur.textContent;
    cur.textContent=base+text;
    if(cur.scrollHeight<=cur.clientHeight+1){cur.textContent=base;return text.length;}
    var lo=0,hi=text.length;
    while(lo<hi){
      var mid=Math.ceil((lo+hi)/2);
      cur.textContent=base+text.slice(0,mid);
      if(cur.scrollHeight<=cur.clientHeight+1) lo=mid; else hi=mid-1;
    }
    cur.textContent=base;
    return lo;
  }

  for(var i=0;i<segs.length&&!failed;i++){
    var s=segs[i];
    if(s.k==='chap'||s.k==='sub'||s.k==='lab'||s.k==='item'){
      var cls=s.cls||(s.k==='chap'?'chap':(s.k==='sub'?'sub':(s.k==='lab'?'lab':'item')));
      setWhole(cls,s.t,s.href);
      continue;
    }
    /* para */
    if(!cur) newCol('');
    var text=s.ni?s.t:'\u3000\u3000'+s.t;
    var guard=0;
    while(text.length&&!failed&&guard++<300){
      var take=room(text);
      if(take===0){newCol('');continue;}
      cur.textContent+=text.slice(0,take);
      text=text.slice(take);
      if(text.length) newCol('');
    }
  }
  return !failed;
}

/* 名字单列自适应：手机端矮格子里 3 字名竖排放不下会折列溢出，
   检测横向溢出（竖排折列=内容横向变宽），逐步缩字号直至单列放下 */
function fitNames(pg){
  var nms=pg.querySelectorAll('.cell .nm');
  for(var i=0;i<nms.length;i++){
    var el=nms[i];
    el.style.fontSize='';
    var fs=parseFloat(getComputedStyle(el).fontSize);
    var min=fs*0.6,guard=0;
    while(guard++<14&&el.scrollWidth>el.clientWidth+1&&fs>min){
      fs-=1;
      el.style.fontSize=fs+'px';
    }
  }
}

function layoutOne(pg){
  var el=pg.querySelector('[data-cols]');
  if(!el) return;
  var segs=pg._spec.segs||[];
  var fs=pg._fs||(pg._spec.fs0||18);
  for(var i=0;i<14;i++){
    el.style.fontSize=fs+'px';
    if(fillCols(el,segs)){pg._fs=fs;return;}
    fs-=1;
  }
  el.style.fontSize=fs+'px';
  fillCols(el,segs);
}

/* ---------- 启动 ---------- */
var GS=window.GS={};
var book,pages=[],cur=0,animating=false,all=[];

GS.boot=function(containerId){
  book=document.getElementById(containerId);
  GS.render(window.GS_PAGES||[]);
  if(document.fonts){
    document.fonts.load('20px "Ma Shan Zheng"').then(function(){GS.relayout();}).catch(function(){});
    document.fonts.ready.then(function(){GS.relayout();});
  }
  var rt;
  window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){GS.relayout();},200);});
  if(window.visualViewport) window.visualViewport.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){GS.relayout();},200);});

  book.addEventListener('click',function(e){
    if(e.target.closest('a')) return;
    var r=book.getBoundingClientRect();
    (e.clientX-r.left)<r.width/2 ? GS.flip(cur-1) : GS.flip(cur+1);
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();GS.flip(cur+1);}
    if(e.key==='ArrowLeft' ||e.key==='PageUp'){e.preventDefault();GS.flip(cur-1);}
  });
  var tx=null,ty=null;
  book.addEventListener('touchstart',function(e){tx=e.touches[0].clientX;ty=e.touches[0].clientY;},{passive:true});
  book.addEventListener('touchend',function(e){
    if(tx===null)return;
    var dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){dx<0?GS.flip(cur+1):GS.flip(cur-1);}
    tx=ty=null;
  },{passive:true});
  var hint=document.getElementById('hint');
  if(hint) setTimeout(function(){hint.style.opacity=0;},6000);
};

GS.render=function(defs,index){
  all=defs||[];
  book.innerHTML='';
  pages=all.map(function(s){var el=buildPage(s);book.appendChild(el);return el;});
  pages.forEach(function(p){layoutOne(p);fitNames(p);});
  cur=Math.min(index||0,Math.max(pages.length-1,0));
  setState();
};
GS.relayout=function(){pages.forEach(function(p){layoutOne(p);fitNames(p);});};
GS.jump=function(i){if(i>=0&&i<pages.length&&i!==cur){cur=i;setState();}};
GS.count=function(){return pages.length;};

function setState(){
  pages.forEach(function(p,i){p.classList.toggle('cur',i===cur);});
}

GS.flip=function(to){
  if(animating||to<0||to>=pages.length)return;
  animating=true;
  var forward=to>cur;
  var flipEl=document.createElement('div');
  flipEl.className='flipper';
  var f=document.createElement('div');f.className='face front';
  f.appendChild(pages[cur].cloneNode(true));
  var b=document.createElement('div');b.className='face back';
  b.appendChild(pages[to].cloneNode(true));
  flipEl.appendChild(f);flipEl.appendChild(b);
  book.appendChild(flipEl);
  pages[cur].classList.remove('cur');
  pages[to].classList.add('cur');
  flipEl.style.transform='rotateY('+(forward?0:-180)+'deg)';
  void flipEl.offsetWidth;
  flipEl.style.transition='transform .85s cubic-bezier(.4,.1,.2,1)';
  flipEl.style.transform='rotateY('+(forward?-180:0)+'deg)';
  var done=false;
  function fin(){if(done)return;done=true;flipEl.remove();cur=to;animating=false;setState();}
  flipEl.addEventListener('transitionend',fin);
  setTimeout(fin,1000);
  var hint=document.getElementById('hint');
  if(hint)hint.style.opacity=0;
};
})();
