(function(){'use strict';var $=function(id){return document.getElementById(id);},book,key,chapter=0,page=0,pages=1,folder=null,token=0,mode='browse',jumpIndex=null,indexGeneration=0,jumpDigits='',choiceSource=null,settings={spread:'single',font:'Noto Serif',size:'48',theme:'light',bg:'#f4f0e5',fg:'#202421'};function load(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}var stored=load('leaf.settings');if(stored)Object.keys(settings).forEach(function(k){if(stored[k])settings[k]=stored[k];});function option(id,v,n){var o=document.createElement('option');o.value=v;o.textContent=n;$(id).appendChild(o);}for(var s=24;s<=96;s+=4)option('size',String(s),s+' px');var colors={'#f4f0e5':'Paper','#ffffff':'White','#101010':'Black','#202421':'Ink','#232b36':'Slate','#e7d4ae':'Sepia','#f3e5c4':'Cream','#9ed6ba':'Mint','#ffd779':'Amber','#a8c9ff':'Blue','#dddddd':'Light gray'};['bg','fg'].forEach(function(id){Object.keys(colors).forEach(function(c){option(id,c,colors[c]);});});Object.keys(settings).forEach(function(k){$(k).value=settings[k];$(k).onchange=function(){settings[k]=$(k).value;if(k==='bg'||k==='fg'){settings.theme='custom';$('theme').value='custom';}save('leaf.settings',settings);invalidateIndex();apply();syncChoice($(k));if(k==='bg'||k==='fg')syncChoice($('theme'));};});function apply(){var t={light:['#f4f0e5','#202421'],dark:['#101010','#dddddd'],sepia:['#e7d4ae','#202421'],custom:[settings.bg,settings.fg]}[settings.theme];$('reader').className=(settings.spread==='double'?'double ':'')+(settings.theme==='dark'?'dark':'');$('reader').style.background=t[0];$('reader').style.color=t[1];$('page').style.fontFamily='"'+settings.font+'"';$('page').style.fontSize=settings.size+'px';if(book&&mode==='reader')layout();}function status(s){$('status').textContent=s;}function show(m){
  mode=m;closeChoices(false);closeJump(false);$('browse').hidden=m!=='browse';$('reader').hidden=m!=='reader';$('prefs').hidden=true;$('goto').hidden=m!=='reader';
  if(m==='reader'){$('title').textContent=book.title;$('next').focus();}
  else{$('title').textContent='EPUB reader';renderRecent();$('roots').focus();}
}
var pending=[];
function call(method,p,cb){
  if(typeof window.PalmServiceBridge!=='function'){cb(Error('webOS storage bridge unavailable'));return;}
  var b,timer,done=false;
  function finish(err,result){
    if(done)return;done=true;clearTimeout(timer);
    if(b){var i=pending.indexOf(b);if(i>=0)pending.splice(i,1);try{if(typeof b.cancel==='function')b.cancel();}catch(e){}}
    cb(err,result);
  }
  try{
    b=new window.PalmServiceBridge();pending.push(b);
    timer=setTimeout(function(){finish(Error('Storage service did not respond (12 seconds). Check installation or service permissions'));},12000);
    b.onservicecallback=function(raw){
      var r;try{r=JSON.parse(raw);}catch(e){finish(Error('Invalid storage service response'));return;}
      if(!r||r.returnValue===false||r.errorCode){finish(Error((r&&(r.errorText||r.errorMessage))||'Storage service rejected request'));return;}
      finish(null,r);
    };
    b.call('luna://org.leaftv.reader.service/'+method,JSON.stringify(p));
  }catch(e){finish(Error('Storage service: '+e.message));}
}
function list(p){var id=++token;folder=p;status('Loading storage…');$('files').textContent='';call('list',{path:p},function(e,r){if(id!==token)return;if(e){status(e.message+' — try Open EPUB file or check permissions.');return;}if(!Array.isArray(r.entries)){status('Invalid storage response — retry Storage locations.');return;}if(!r.entries.length){status(p?'No EPUB files or folders here.':'No accessible storage locations. On rooted TVs the storage service may need elevation. Try Open EPUB file or retry Storage locations.');return;}status((p||'Storage locations')+' · '+r.entries.length+' items');r.entries.forEach(function(x){var b=document.createElement('button');b.textContent=(x.dir?'▸ ':'')+x.name;b.onclick=function(){if(x.dir)list(x.path);else read(x.path);};$('files').appendChild(b);});if($('files').firstChild)$('files').firstChild.focus();});}function read(p){var id=++token,buf;function step(o){call('read',{path:p,offset:o},function(e,r){if(id!==token)return;if(e){status(e.message);return;}try{if(!buf)buf=new Uint8Array(r.total);var d=atob(r.data);for(var i=0;i<d.length;i++)buf[o+i]=d.charCodeAt(i);status('Opening '+Math.round(r.next/r.total*100)+'%');if(r.next<r.total&&r.next>o)step(r.next);else if(r.next===r.total)open(buf,p,{kind:'path',path:p,id:p});else throw Error('Incomplete file');}catch(x){status(x.message);}});}step(0);}function open(b,k,source){
  try{
    var nextBook=new LeafEPUB.Book(b);book=nextBook;key='leaf.book.'+k;invalidateIndex();
    var pos=load(key)||{};chapter=Math.max(0,Math.min(book.spine.length-1,Number(pos.chapter)||0));page=Number(pos.page)||0;
    var resume=page;show('reader');render(resume);apply();rememberBook(source,book.title);return true;
  }catch(e){show('browse');status('Cannot open book: '+e.message);return false;}
}
function render(p){try{book.render(chapter,$('page'));page=p;layout();var imgs=$('page').getElementsByTagName('img');for(var i=0;i<imgs.length;i++)imgs[i].onload=function(){if(mode==='reader')layout();};}catch(e){$('page').textContent=e.message;page=0;layout();}}function columnGeometry(a,w){
  var count=settings.spread==='double'?2:1,gap=count===2?112:80,cw=count===2?Math.floor((w-gap)/2):w;
  a.style.width=(count===2?2*cw+gap:cw)+'px';a.style.columnWidth=cw+'px';a.style.webkitColumnWidth=cw+'px';a.style.columnGap=gap+'px';a.style.webkitColumnGap=gap+'px';a.style.webkitColumnFill='auto';a.style.left='0px';
  return {count:count,gap:gap,cw:cw};
}
function countPages(a,g){
  var r=document.createRange();r.selectNodeContents(a);var rects=r.getClientRects(),origin=a.getBoundingClientRect().left,max=0;
  for(var i=0;i<rects.length;i++){if(rects[i].width>0&&rects[i].height>0)max=Math.max(max,Math.floor((rects[i].left-origin+1)/(g.cw+g.gap)));}
  return Math.max(1,max+1);
}
function layout(){
  if(!book||mode!=='reader')return;
  var v=$('viewport'),a=$('page'),w=v.clientWidth;if(!w)return;
  var g=columnGeometry(a,w);pages=countPages(a,g);page=Math.max(0,Math.min(pages-1,page));page=Math.floor(page/g.count)*g.count;a.style.left=(-page*(g.cw+g.gap))+'px';
  var global=jumpIndex&&jumpIndex.counts[chapter]===pages, offset=global?jumpIndex.starts[chapter]:0,total=global?jumpIndex.total:pages;
  var first=offset+page+1,last=offset+Math.min(page+g.count,pages);
  $('progress').textContent='Chapter '+(chapter+1)+' / '+book.spine.length+'  ·  '+(global?'':'Chapter ')+(last>first?'pages '+first+'–'+last:'page '+first)+' / '+total;
  save(key,{chapter:chapter,page:page});
}
function turn(d){if(!book)return;var count=settings.spread==='double'?2:1;if(page+d*count>=0&&page+d*count<pages){page+=d*count;layout();}else if(chapter+d>=0&&chapter+d<book.spine.length){chapter+=d;render(d<0?999999:0);}}$('roots').onclick=function(){list(null);};$('up').onclick=function(){if(!folder)return list(null);var roots=['/tmp/usb','/media/usb','/mnt/usb','/media/internal','/media/developer'];list(roots.indexOf(folder)>=0?null:folder.substring(0,folder.lastIndexOf('/')));};$('pick').onclick=function(){$('file').click();};$('file').onchange=function(){var f=this.files[0];if(!f)return;if(f.size>64*1024*1024){status('File exceeds 64 MiB');return;}var id=++token,r=new FileReader();r.onload=function(){if(id===token)openPicked(new Uint8Array(r.result),f);};r.onerror=function(){if(id===token)status('Could not read file');};r.readAsArrayBuffer(f);this.value='';};$('library').onclick=function(){++token;show('browse');};
$('settings').onclick=function(){if(!$('jump').hidden)closeJump(false);closeChoices(false);$('prefs').hidden=!$('prefs').hidden;if(!$('prefs').hidden)$('spread')._trigger.focus();else $('settings').focus();};
$('done').onclick=function(){closeChoices(false);$('prefs').hidden=true;$('settings').focus();};
$('prev').onclick=function(){turn(-1);};$('next').onclick=function(){turn(1);};

// Custom dropdowns: focus the closed control, and only open on OK/click.
function syncChoice(select){
  if(!select||!select._trigger)return;
  var selected=select.options[select.selectedIndex];
  select._trigger.firstChild.textContent=selected?selected.textContent:'Select';
}
function upgradeChoice(id,label){
  var select=$(id),button=document.createElement('button');
  button.type='button';button.className='choice-trigger';button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');button.setAttribute('aria-label',label);
  button.appendChild(document.createElement('span'));var arrow=document.createElement('span');arrow.textContent='▾';button.appendChild(arrow);
  select.hidden=true;select.parentNode.insertBefore(button,select.nextSibling);select._trigger=button;select._label=label;syncChoice(select);
  button.onclick=function(){openChoices(select);};
}
function openChoices(select){
  choiceSource=select;select._trigger.setAttribute('aria-expanded','true');$('choices-title').textContent=select._label;
  var list=$('choice-list');list.textContent='';var selectedButton=null;
  Array.prototype.forEach.call(select.options,function(o,i){
    var b=document.createElement('button');b.type='button';b.textContent=o.textContent;b.setAttribute('aria-selected',i===select.selectedIndex?'true':'false');if(i===select.selectedIndex)selectedButton=b;
    b.onclick=function(){select.selectedIndex=i;syncChoice(select);closeChoices(true);if(typeof select.onchange==='function')select.onchange();};
    list.appendChild(b);
  });
  $('choices').hidden=false;(selectedButton||list.firstChild||$('choice-back')).focus();
}
function closeChoices(restore){
  var old=choiceSource;choiceSource=null;$('choices').hidden=true;
  if(old){old._trigger.setAttribute('aria-expanded','false');if(restore)old._trigger.focus();}
}
$('choice-back').onclick=function(){closeChoices(true);};
[['spread','Page layout'],['font','Font'],['size','Font size'],['theme','Theme'],['bg','Background'],['fg','Text color'],['chapter-select','Chapter']].forEach(function(x){upgradeChoice(x[0],x[1]);});

// Recent service paths retain the existing resume key. Picker files use IndexedDB.
function recentBooks(){var r=load('leaf.recent');return Array.isArray(r)?r.filter(function(x){return x&&typeof x.id==='string'&&(x.kind==='path'||x.kind==='picker');}):[];}
function cachedDB(cb){
  try{if(!window.indexedDB){cb(Error('Local book cache unavailable'));return;}var request=window.indexedDB.open('leaf-recent-books',1);
    request.onupgradeneeded=function(){var db=request.result;if(!db.objectStoreNames.contains('books'))db.createObjectStore('books');};
    request.onsuccess=function(){cb(null,request.result);};request.onerror=function(){cb(Error('Local book cache unavailable'));};
  }catch(e){cb(e);}
}
function cacheBook(id,bytes){cachedDB(function(e,db){if(e)return;try{var tx=db.transaction('books','readwrite');tx.objectStore('books').put(bytes,id);tx.oncomplete=tx.onabort=tx.onerror=function(){db.close();};}catch(x){db.close();}});}
function dropCached(id){cachedDB(function(e,db){if(e)return;try{var tx=db.transaction('books','readwrite');tx.objectStore('books').delete(id);tx.oncomplete=tx.onabort=tx.onerror=function(){db.close();};}catch(x){db.close();}});}
function loadCached(entry){
  var id=++token;status('Opening '+entry.title+'…');
  cachedDB(function(e,db){
    if(id!==token){if(db)db.close();return;}
    function missing(){if(id===token)status('This book is not cached. Choose Open EPUB file to select it again.');}
    if(e){missing();return;}
    try{var req=db.transaction('books','readonly').objectStore('books').get(entry.id);
      req.onsuccess=function(){var data=req.result;db.close();if(id!==token)return;if(data)open(new Uint8Array(data),entry.id,entry);else missing();};req.onerror=function(){db.close();missing();};
    }catch(x){db.close();missing();}
  });
}
function rememberBook(source,title){
  if(!source)return;
  var rows=recentBooks().filter(function(x){return x.id!==source.id;});var entry={id:source.id,kind:source.kind,title:title,path:source.path||'',name:source.name||''};
  rows.unshift(entry);var old=rows.splice(8);old.forEach(function(x){if(x.kind==='picker')dropCached(x.id);});save('leaf.recent',rows);renderRecent();
}
function renderRecent(){
  var list=$('recent-list'),rows=recentBooks();list.textContent='';$('recent-empty').hidden=rows.length>0;
  rows.forEach(function(entry){
    var b=document.createElement('button'),title=document.createElement('span'),sub=document.createElement('small');title.textContent=entry.title||entry.name||'Untitled';
    var pos=load('leaf.book.'+entry.id);sub.textContent=pos?'Chapter '+(Number(pos.chapter||0)+1)+' · Page '+(Number(pos.page||0)+1):(entry.kind==='path'?'Local storage':'File picker');
    b.appendChild(title);b.appendChild(sub);b.onclick=function(){if(entry.kind==='path')read(entry.path);else loadCached(entry);};list.appendChild(b);
  });
}
function openPicked(bytes,f){
  var id=f.name+':'+f.size,entry={kind:'picker',id:id,name:f.name};
  if(open(bytes,id,entry))cacheBook(id,bytes);
}

// Book-wide page numbers are computed for the current layout on demand.
function invalidateIndex(){indexGeneration++;jumpIndex=null;var old=$('measure-box');if(old&&old.parentNode)old.parentNode.removeChild(old);}
function closeJump(restore){if(!$('jump').hidden){$('jump').hidden=true;if(!jumpIndex)invalidateIndex();if(restore&&!$('goto').hidden)$('goto').focus();}}
function updateDigits(){ $('page-number').textContent=jumpDigits||'—';$('jump-submit').disabled=!jumpIndex||!jumpDigits||Number(jumpDigits)<1||Number(jumpDigits)>jumpIndex.total; }
function addDigit(d){if(d==='Clear')jumpDigits='';else if(d==='⌫')jumpDigits=jumpDigits.slice(0,-1);else if(jumpDigits.length<8)jumpDigits=(jumpDigits+d).replace(/^0+(?=\d)/,'');updateDigits();}
['1','2','3','4','5','6','7','8','9','Clear','0','⌫'].forEach(function(d){var b=document.createElement('button');b.textContent=d;b.onclick=function(){addDigit(d);};$('keypad').appendChild(b);});
function showJump(){
  if(!book||mode!=='reader')return;$('prefs').hidden=true;closeChoices(false);$('jump').hidden=false;
  var sel=$('chapter-select');sel.textContent='';for(var i=0;i<book.spine.length;i++){var o=document.createElement('option');o.value=String(i);o.textContent='Chapter '+(i+1)+(jumpIndex&&jumpIndex.titles[i]?' — '+jumpIndex.titles[i]:'');sel.appendChild(o);}
  sel.selectedIndex=chapter;syncChoice(sel);jumpDigits='';updateDigits();sel._trigger.focus();
  if(jumpIndex){$('jump-status').textContent='Pages 1–'+jumpIndex.total+' · current page '+(jumpIndex.starts[chapter]+page+1);updateDigits();}
  else buildPageIndex();
}
function buildPageIndex(){
  var g=++indexGeneration,activeBook=book,v=$('viewport'),w=v.clientWidth,h=v.clientHeight,counts=[],starts=[],titles=[],total=0,i=0;
  var box=document.createElement('div'),probe=document.createElement('article');box.id='measure-box';box.style.width=w+'px';box.style.height=h+'px';probe.className='reading-page';probe.style.fontFamily=$('page').style.fontFamily;probe.style.fontSize=$('page').style.fontSize;
  box.appendChild(probe);document.body.appendChild(box);
  function active(){return g===indexGeneration&&book===activeBook&&!$('jump').hidden;}
  function clean(){if(box.parentNode)box.parentNode.removeChild(box);}
  function fail(e){clean();if(active()){$('jump-status').textContent='Page calculation failed. Chapter selection remains available.';}}
  function next(){
    if(!active()){clean();return;}
    if(i===activeBook.spine.length){clean();jumpIndex={counts:counts,starts:starts,titles:titles,total:total};$('jump-status').textContent='Pages 1–'+total+' · current page '+(starts[chapter]+page+1);updateDigits();layout();return;}
    $('jump-status').textContent='Calculating pages · '+(i+1)+' / '+activeBook.spine.length+' chapters';
    try{activeBook.render(i,probe);var geom=columnGeometry(probe,w);var heading=probe.querySelector('h1,h2,h3,h4'),title=heading?heading.textContent.trim().slice(0,100):'';titles[i]=title;
      if(title){$('chapter-select').options[i].textContent='Chapter '+(i+1)+' — '+title;if(i===chapter)syncChoice($('chapter-select'));}
      var imgs=probe.getElementsByTagName('img'),started=Date.now();
      function measure(){
        if(!active()){clean();return;}
        for(var j=0;j<imgs.length;j++)if(!imgs[j].complete&&Date.now()-started<1200){setTimeout(measure,50);return;}
        try{starts[i]=total;counts[i]=countPages(probe,geom);total+=counts[i];i++;setTimeout(next,0);}catch(e){fail(e);}
      }
      setTimeout(measure,0);
    }catch(e){fail(e);}
  }
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(next, next);else next();
}
$('goto').onclick=showJump;$('jump-close').onclick=function(){closeJump(true);};
$('chapter-select').onchange=function(){var dest=Number(this.value);closeJump(true);chapter=dest;render(0);};
$('jump-submit').onclick=function(){var n=Number(jumpDigits);if(!jumpIndex||n<1||n>jumpIndex.total)return;var idx=jumpIndex,i=0;while(i+1<idx.starts.length&&idx.starts[i+1]<n)i++;closeJump(true);chapter=i;render(n-idx.starts[i]-1);};

// Remote navigation: closed dropdowns are ordinary buttons; arrows never change values.
function focusMove(d,scope){
  var a=Array.prototype.filter.call(scope.querySelectorAll('button'),function(x){return !x.disabled&&x.offsetWidth&&x.offsetHeight;});
  var i=a.indexOf(document.activeElement);if(a.length)a[i<0?(d>0?0:a.length-1):(i+d+a.length)%a.length].focus();
}
document.addEventListener('keydown',function(e){
  var k=e.keyCode,choosing=!$('choices').hidden,jumping=!$('jump').hidden,prefs=!$('prefs').hidden,focus=document.activeElement;
  if(k===461||k===27||k===1001){if(choosing)closeChoices(true);else if(jumping)closeJump(true);else if(prefs)$('done').click();else if(mode==='reader')$('library').click();else return;e.preventDefault();return;}
  if(jumping&&!choosing&&k>=48&&k<=57){addDigit(String(k-48));e.preventDefault();return;}
  if(jumping&&!choosing&&k>=96&&k<=105){addDigit(String(k-96));e.preventDefault();return;}
  if(jumping&&!choosing&&k===8){addDigit('⌫');e.preventDefault();return;}
  if(k===13&&focus&&focus.tagName==='BUTTON'){e.preventDefault();if(!e.repeat&&!focus.disabled)focus.click();return;}
  if(mode==='reader'&&!choosing&&!jumping&&!prefs&&(k===37||k===39)){turn(k===37?-1:1);e.preventDefault();return;}
  if([37,38,39,40].indexOf(k)>=0){
    var scope=choosing?$('choices'):jumping?$('jump'):prefs?$('prefs'):document;
    if(jumping&&!choosing&&focus&&focus.parentNode===$('keypad')&&(k===38||k===40)){
      var buttons=$('keypad').querySelectorAll('button'),i=Array.prototype.indexOf.call(buttons,focus),next=i+(k===38?-3:3);
      if(next>=0&&next<buttons.length)buttons[next].focus();else if(k===38)$('chapter-select')._trigger.focus();else ($('jump-submit').disabled?$('jump-close'):$('jump-submit')).focus();
    }else focusMove(k===37||k===38?-1:1,scope);
    e.preventDefault();
  }
});
window.addEventListener('resize',function(){invalidateIndex();layout();if(!$('jump').hidden)buildPageIndex();});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(layout);
apply();renderRecent();status('Select Storage locations to browse, or Open EPUB file.');$('roots').focus();
})();
