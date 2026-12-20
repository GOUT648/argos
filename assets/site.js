'use strict';
const get = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const header = get('.header');
const menu = get('.menu');
const nav = get('#nav');
const language = get('.language');
const languageURL = new URL(language.href);
const clock = get('.clock time');
document.documentElement.classList.add('js');
menu.hidden = false;

if (clock) {
  const fmt = new Intl.DateTimeFormat('en-GB',{hourCycle:'h23', hour:'2-digit', minute:'2-digit',timeZone:'Europe/Chisinau'});
  const update = () => clock.textContent = clock.dateTime = fmt.format(new Date());
  update();
  setInterval(update,30000);
}
function navigation(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  if(open) get('a',nav).focus({preventScroll:true});
}
menu.addEventListener('click', () => navigation(!nav.classList.contains('open')));
document.addEventListener('click',e => {
  if(!menu.contains(e.target) && nav.classList.contains('open')) navigation(false);
});
header.addEventListener('focusout',e=>{
  if(e.relatedTarget && !header.contains(e.relatedTarget)) navigation(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('open')){navigation(false);menu.focus();}
});
matchMedia('(max-width:760px), (max-width:1024px) and (max-aspect-ratio:4/5)').addEventListener('change',()=>navigation(false));
function followSection(){
  const el=document.getElementById(location.hash.slice(1));
  languageURL.hash = el && !el.matches('dialog') ? location.hash : '';
  language.href = languageURL.href;
  if(el?.matches('.service')){
    el.open=true;
    requestAnimationFrame(()=>el.scrollIntoView({block:'start',behavior:'instant'}));
  }
}
followSection();
window.addEventListener('hashchange',followSection);
all('.service').forEach(detail=>detail.addEventListener('toggle',()=>{
  if(detail.open) {
    all('.service[open]').forEach(other=>{if(detail!==other)other.open=false;});
    languageURL.hash=detail.id;
    language.href=languageURL.href;
    if(detail.getBoundingClientRect().top<0)detail.scrollIntoView({block:'start'});
  }else if(languageURL.hash==='#'+detail.id){
    languageURL.hash='services';
    language.href=languageURL.href;
  }
}));

all('dialog').forEach(modal=>{
  get('[data-close]', modal).addEventListener('click',()=> modal.close());
  modal.addEventListener('click', e=>{
    if(e.target !== modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)modal.close();
  });
});
const player=get('#showreel');
if(player?.showModal){
  const film=get('video',player);
  const cinema=get('.cinema',player),seek=get('[type=range]',player);
  const sound=get('.volume',player),play=get('.transport',player);
  const expand=get('.full-screen',player),cc=get('.cc',player);
  const captions=get('select',cc),timer=get('.timer',player);
  const overlay=get('.captions',player);
  const subtitles=JSON.parse(overlay.dataset.cues);
  function drawCaption(){
    const t=film.currentTime;
    const text=subtitles[captions.value]?.find(([a,b])=>t>=a&&t<b)?.[2]||'';
    if(overlay.textContent!==text)overlay.textContent=text;
    overlay.hidden=!text;
  }
  const direct=get('.film-direct',player);
  const timecode=n=>'00:'+String(Math.floor(n)).padStart(2,'0');
  const state=(button,on)=>{
    button.classList.toggle('active',on);
    button.setAttribute('aria-label',on?button.dataset.on:button.dataset.off);
  };
  function refresh(){
    drawCaption();
    const now=film.currentTime;
    timer.textContent=timecode(now);
    seek.value=now;
    seek.setAttribute('aria-valuetext',timecode(now)+' / 00:22');
  }
  function begin(){
    film.play().catch(e=>{
      if(e.name!=='AbortError')direct.hidden=false;
    });
  }
  const toggle=()=>film.paused?begin():film.pause();
  play.addEventListener('click',toggle);
  film.addEventListener('click',toggle);
  film.addEventListener('play',()=>state(play,true));
  film.addEventListener('pause',()=>state(play,false));
  film.addEventListener('error',()=>{direct.hidden=false;});
  film.addEventListener('timeupdate',refresh);
  seek.addEventListener('input',()=>{film.currentTime=Number(seek.value);refresh();});
  sound.addEventListener('click',()=>{film.muted=!film.muted;});
  film.addEventListener('volumechange',()=>state(sound,film.muted));
  captions.addEventListener('change',()=>{
    cc.classList.toggle('active',!!captions.value);
    drawCaption();
  });
  expand.hidden=!(cinema.requestFullscreen&&document.fullscreenEnabled)&&!film.webkitEnterFullscreen;
  expand.addEventListener('click',async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(cinema.requestFullscreen&&document.fullscreenEnabled)await cinema.requestFullscreen();
      else film.webkitEnterFullscreen();
    }catch{direct.hidden=false;}
  });
  document.addEventListener('fullscreenchange',()=>state(expand,document.fullscreenElement===cinema));
  player.addEventListener('keydown',e=>{
    if(!e.target.matches('button,input,select,summary,a')&&e.code==='Space'){e.preventDefault();toggle();}
  });
  refresh();
  get('[data-film]').addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    player.showModal();
    if(!film.hasAttribute('src')){
      film.poster=film.dataset.poster;
      if(location.protocol!=='file:')all('track',film).forEach(track=>track.src=track.dataset.src);
      film.src=film.dataset.src;
    }
    play.focus({preventScroll:true});
    begin();
  });
  player.addEventListener('close',()=>{film.pause();film.currentTime=0;get('.transcript').open=false;});
}

const sheet=get('#brief');
const form=get('form',sheet);
const fields=all('input[name=service]',form);
const idea=get('#idea');
const error=get('.error',form);
const statusLine=get('.status',form);
const fallback=get('#fallback');
const labels=form.dataset;
function clearFeedback(){
  error.hidden=true;idea.removeAttribute('aria-invalid');statusLine.textContent='';fallback.hidden=true;
}
if(sheet.showModal)all('[data-write]').forEach(button=>button.addEventListener('click',event=>{
  event.preventDefault();
  clearFeedback();
  const key=button.dataset.write;
  if(key!=='' && fields[Number(key)]) fields[Number(key)].checked=true;
  sheet.showModal();
  sheet.scrollTop=0;
}));
form.addEventListener('input',clearFeedback);

function compose(){
  clearFeedback();
  const selected=fields.filter(c=>c.checked).map(c=>c.value).join(', ');
  const text=idea.value.trim();
  if(!text&&!selected){
    error.hidden=false;error.textContent=labels.invalid;
    idea.setAttribute('aria-invalid','true');idea.focus();
    return;
  }
  return {subject:labels.subject+(selected?' – '+selected:''),body:[labels.hello,selected,text].filter(Boolean).join('\n\n')};
}
form.addEventListener('submit',e=>{
  e.preventDefault();const draft=compose();if(!draft)return;
  const encode=value=>encodeURIComponent(value.toWellFormed?value.toWellFormed():value);
  const url='mailto:'+labels.email+'?subject='+encode(draft.subject)+'&body='+encode(draft.body);
  if(url.length>1950){manual(draft.body);return;}
  statusLine.textContent=labels.done;
  location.href=url;
});
function manual(body){
  statusLine.textContent=labels.manual;
  fallback.hidden=false;fallback.value=body;fallback.focus();fallback.select();
}
get('[data-copy]').addEventListener('click',async()=>{
  const draft=compose();if(!draft)return;
  try {await navigator.clipboard.writeText(draft.body);statusLine.textContent=labels.copied;}
  catch {manual(draft.body);}
});
const address=get('[data-address]');
address.hidden=false;
const result=get('.mail-status');
let reset;
address.addEventListener('click',async()=>{
  try{
    await navigator.clipboard.writeText(address.dataset.address);
    clearTimeout(reset);address.classList.add('copied');result.textContent=result.dataset.success;
    reset=setTimeout(()=>{address.classList.remove('copied');result.textContent='';},3200);
  }catch{
    const selection=window.getSelection(),range=document.createRange();
    range.selectNodeContents(get('.copyline a'));selection.removeAllRanges();selection.addRange(range);
    result.textContent=result.dataset.fallback;
  }
});


// Manual cover selector. The links go straight to the published videos.
const fan=get('.fan');
if(fan){
  const covers=all('.cover',fan),controls=get('.deck-nav');
  controls.hidden=false;
  function turn(step){
    for(const el of covers){
      const slot=(Number(el.dataset.slot)-step+covers.length)%covers.length;
      el.dataset.slot=String(slot);
      if(slot===0)get('span',controls).textContent=el.dataset.label;
    }
  }
  all('[data-step]',controls).forEach(btn=>btn.addEventListener('click',()=>turn(Number(btn.dataset.step))));
  let origin,swipe=false;
  fan.addEventListener('touchstart',e=>{origin=e.touches[0];swipe=false;},{passive:true});
  fan.addEventListener('touchend',e=>{
    if(!origin)return;
    const dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4){turn(dx<0?1:-1);swipe=true;}
    origin=null;
  },{passive:true});
  fan.addEventListener('click',e=>{if(swipe&&e.detail){e.preventDefault();swipe=false;}});
}
const metrics=all('.metric'),reports=all('.report');
if(metrics.length){
  function reveal(i){
    reports.forEach((r,k)=>{r.hidden=k!==i;metrics[k].setAttribute('aria-expanded',String(k===i))});
  }
  function reportFromURL(){
    const i=reports.findIndex(r=>'#'+r.id===location.hash);
    if(i>=0){
      reveal(i);
      requestAnimationFrame(()=>reports[i].scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  reveal(0);
  reportFromURL();
  window.addEventListener('hashchange',reportFromURL);
  metrics.forEach((el,i)=>el.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    reveal(i);
    const r=reports[i];
    r.focus({preventScroll:true});
    r.scrollIntoView({block:'start'});
    languageURL.hash=r.id;
    language.href=languageURL.href;
    if(location.protocol!=='file:')history.replaceState(null,'','#'+r.id);
  }));
}
const scenarios=all('[data-case]');
if(scenarios.length){
  const samples=all('.example'),repeat=get('.repeat');
  get('.scenarios').hidden=repeat.hidden=false;
  function scenario(index,run=true){
    samples.forEach((el,i)=>{
      el.hidden=i!==index;
      scenarios[i].setAttribute('aria-pressed',String(i===index));
      el.classList.remove('running');
    });
    const sample=samples[index];
    if(run){void sample.offsetWidth;sample.classList.add('running');}
  }
  scenarios.forEach((btn,i)=>btn.addEventListener('click',()=>scenario(i)));
  scenario(0,false);
  repeat.addEventListener('click',()=>scenario(samples.findIndex(s=>!s.hidden)));
}

