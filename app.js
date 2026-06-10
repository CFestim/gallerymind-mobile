const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];

const screens = ['home', 'analyze', 'groups', 'swipe', 'review', 'profile'];
let currentScreen = 'home';
let stack = ['home'];
let activeFilter = 'all';
let analysisTimer = null;
let lastSwipe = null;

const gradients = [
  'linear-gradient(135deg,#ffcf70,#ff6f91)',
  'linear-gradient(135deg,#8de9ff,#7c5cff)',
  'linear-gradient(135deg,#c7a5ff,#78e2ff)',
  'linear-gradient(135deg,#f9b8d4,#ffdf8f)',
  'linear-gradient(135deg,#8affcf,#35b8e8)',
  'linear-gradient(135deg,#bde0fe,#ffffff)',
  'linear-gradient(135deg,#ffc06c,#ff8cab)',
  'linear-gradient(135deg,#6be7ff,#7f8cff)',
  'linear-gradient(135deg,#f8d47a,#a8f0c6)',
  'linear-gradient(135deg,#b0b8ff,#ff98c7)'
];

const groups = [
  { id:'g1', type:'duplicates', title:'Urlaub am See', subtitle:'6 ähnliche Bilder', count:6, space:420, confidence:96, protected:1, gradient:gradients[1] },
  { id:'g2', type:'blurry', title:'Unscharfe Serienbilder', subtitle:'9 Fotos mit niedriger Schärfe', count:9, space:680, confidence:91, protected:0, gradient:gradients[0] },
  { id:'g3', type:'screenshots', title:'Alte Screenshots', subtitle:'14 Screenshots selten geöffnet', count:14, space:310, confidence:88, protected:2, gradient:gradients[3] },
  { id:'g4', type:'duplicates', title:'Doppelte Downloads', subtitle:'5 identische Dateien', count:5, space:240, confidence:99, protected:0, gradient:gradients[4] },
  { id:'g5', type:'blurry', title:'Konzertaufnahmen', subtitle:'7 ähnliche Nachtfotos', count:7, space:520, confidence:89, protected:1, gradient:gradients[7] }
];

const baseSwipeItems = [
  { id:'s1', title:'Serienbild 01', subtitle:'Ähnliches Foto erkannt', space:82, protected:false, gradient:gradients[0] },
  { id:'s2', title:'Screenshot alt', subtitle:'Seit 8 Monaten nicht geöffnet', space:24, protected:false, gradient:gradients[3] },
  { id:'s3', title:'Reise Foto', subtitle:'Bestes Foto bereits vorhanden', space:96, protected:false, gradient:gradients[1] },
  { id:'s4', title:'Unscharfe Aufnahme', subtitle:'Niedrige Bildschärfe', space:78, protected:false, gradient:gradients[6] },
  { id:'s5', title:'Familienfoto', subtitle:'Favorit geschützt', space:0, protected:true, gradient:gradients[2] },
  { id:'s6', title:'Doppelter Download', subtitle:'Identische Datei gefunden', space:48, protected:false, gradient:gradients[4] },
  { id:'s7', title:'Meeting-Screenshot', subtitle:'Alter Screenshot', space:16, protected:false, gradient:gradients[5] },
  { id:'s8', title:'Food Story', subtitle:'Serienaufnahme erkannt', space:54, protected:false, gradient:gradients[8] },
  { id:'s9', title:'Blurred Selfie', subtitle:'Alternative ist schärfer', space:73, protected:false, gradient:gradients[9] }
];

const initialState = () => ({
  deletedItems: [], keptItems: [], swipeDeck: [], testLog: [],
  finalDeletedCount: 0, finalDeletedSpace: 0, analysisDone: false,
  settings: { darkMode:false, reduceMotion:false, demoHints:true }
});

let state = loadState();
applySettings();

function loadState(){
  try { return { ...initialState(), ...JSON.parse(localStorage.getItem('gallerymind-light-state') || '{}') }; }
  catch { return initialState(); }
}
function saveState(){ localStorage.setItem('gallerymind-light-state', JSON.stringify(state)); }
function vibrate(ms=14){ if (navigator.vibrate && !state.settings.reduceMotion) navigator.vibrate(ms); }
function log(action, detail={}){ state.testLog.push({ time:new Date().toISOString(), screen:currentScreen, action, ...detail }); saveState(); }
function toast(message){ const t=$('#toast'); t.textContent=message; t.classList.add('show'); clearTimeout(t._timer); t._timer=setTimeout(()=>t.classList.remove('show'),2200); }
function applySettings(){ document.body.classList.toggle('dark', !!state.settings.darkMode); document.body.classList.toggle('reduce-motion', !!state.settings.reduceMotion); }

function go(target, push=true){
  if (!screens.includes(target) || target === currentScreen) return;
  const old = currentScreen; const oldScreen = $(`#screen-${old}`);
  currentScreen = target; if (push) stack.push(target);
  oldScreen?.classList.add(screens.indexOf(target) > screens.indexOf(old) ? 'exit-left':'exit-right');
  $$('.screen').forEach(s => s.classList.remove('active'));
  const next = $(`#screen-${target}`); next.classList.add('active'); next.scrollTop=0;
  setTimeout(() => $$('.screen').forEach(s => s.classList.remove('exit-left','exit-right')), 430);
  $('#topSubtitle').textContent = next.dataset.title || 'Galerie aufräumen';
  $('#backBtn').style.opacity = target === 'home' ? '.45' : '1';
  $$('.nav').forEach(n => n.classList.toggle('active', n.dataset.target === target));
  $$('.reveal', next).forEach(el => { el.style.animation='none'; requestAnimationFrame(()=>el.style.animation=''); });
  log('navigate', { from:old, to:target });
  if (target === 'groups') renderGroups();
  if (target === 'swipe') renderSwipeDeck();
  if (target === 'review') renderReview();
  if (target === 'profile') updateDashboard();
}
function goBack(){ if (stack.length <= 1) return go('home', false); stack.pop(); go(stack[stack.length-1], false); }

function updateDashboard(){
  const marked = state.deletedItems.length;
  const markedSpace = state.deletedItems.reduce((s,i)=>s+(i.space||0),0);
  const totalFreed = state.finalDeletedSpace + markedSpace;
  $('#homeMarked').textContent = marked;
  $('#homeSpace').textContent = totalFreed > 0 ? (totalFreed >= 1000 ? `${(totalFreed/1000).toFixed(1).replace('.',',')} GB` : `${totalFreed} MB`) : '3,7 GB';
  const score = Math.min(96, 74 + Math.floor((state.finalDeletedCount + marked) * 1.6));
  $('#scoreValue').textContent = `${score}%`;
  $('.score-ring')?.style.setProperty('--score', `${score}%`);
  $('#scoreText').textContent = score > 85 ? 'Sehr guter Zustand. Deine Galerie ist fast aufgeräumt.' : 'Deine Galerie ist deutlich übersichtlicher als vorher.';
}

function startAnalysis(){
  clearInterval(analysisTimer); go('analyze'); log('analysis_started');
  let progress=0; const states=['Fotos laden…','Duplikate erkennen…','Schärfe prüfen…','Favoriten schützen…','Vorschläge vorbereiten…'];
  $('#progressBar').style.width='0%'; $('#progressLabel').textContent='0%'; $('#scanStatus').textContent=states[0];
  analysisTimer=setInterval(()=>{ progress=Math.min(100, progress + Math.floor(8 + Math.random()*13));
    $('#progressBar').style.width=`${progress}%`; $('#progressLabel').textContent=`${progress}%`; $('#scanStatus').textContent=states[Math.min(states.length-1, Math.floor(progress/24))];
    if(progress>=100){ clearInterval(analysisTimer); state.analysisDone=true; log('analysis_completed',{suggestedGroups:groups.length}); saveState(); setTimeout(()=>{ toast('Analyse abgeschlossen · 41 Vorschläge'); go('groups'); },520); }
  },230);
}

function renderGroups(){
  const filtered = activeFilter === 'all' ? groups : groups.filter(g => g.type === activeFilter);
  $('#groupList').innerHTML = filtered.map((g,index)=>`
    <article class="group-card" style="animation-delay:${index*55}ms" data-id="${g.id}">
      <div class="group-media">
        ${Array.from({length:5}).map((_,i)=>`<div class="photo-tile ${i < g.protected ? 'protected':''}" style="--g:${gradients[(index+i)%gradients.length]}"></div>`).join('')}
      </div>
      <div class="group-info">
        <div><strong>${g.title}</strong><small>${g.subtitle} · ${g.confidence}% sicher · ${g.space} MB</small></div>
        <div class="group-actions">
          <button class="icon-soft" data-action="open-group" data-id="${g.id}" aria-label="Vorschau öffnen">⌕</button>
          <button class="icon-soft danger" data-action="mark-group" data-id="${g.id}" aria-label="Gruppe zum Löschen markieren">⌫</button>
        </div>
      </div>
    </article>`).join('');
}
function openGroup(id){
  const g=groups.find(x=>x.id===id); if(!g) return;
  $('#sheetContent').innerHTML=`
    <div class="sheet-hero" style="--g:${g.gradient}"></div>
    <div class="sheet-title"><div><h2>${g.title}</h2><p>${g.count} Fotos erkannt. ${g.protected ? `${g.protected} Favorit(en) bleiben geschützt.` : 'Keine geschützten Bilder in dieser Gruppe.'}</p></div><button class="icon-btn" data-action="close-sheet" aria-label="Schließen">×</button></div>
    <div class="summary"><div><strong>${g.confidence}%</strong><small>Sicherheit</small></div><div><strong>${g.space} MB</strong><small>Potenzial</small></div><div><strong>${Math.max(1,g.count-g.protected)}</strong><small>Vorschläge</small></div></div>
    <div class="sheet-actions"><button class="secondary" data-action="close-sheet">Behalten</button><button class="primary" data-action="mark-group" data-id="${g.id}">Markieren</button></div>`;
  openSheet(); log('group_preview_opened',{id});
}
function openSheet(){ $('#sheet').classList.add('show'); $('#backdrop').classList.add('show'); $('#sheet').setAttribute('aria-hidden','false'); }
function closeSheet(){ $('#sheet').classList.remove('show'); $('#backdrop').classList.remove('show'); $('#sheet').setAttribute('aria-hidden','true'); }
function markGroup(id){
  const g=groups.find(x=>x.id===id); if(!g) return; const amount=Math.max(1,g.count-g.protected); const existing=new Set(state.deletedItems.map(i=>i.id)); let added=0;
  for(let i=0;i<amount;i++){ const itemId=`${id}-${i}`; if(existing.has(itemId)) continue; state.deletedItems.push({ id:itemId,title:g.title,space:Math.round(g.space/amount),gradient:gradients[(i+g.count)%gradients.length],source:'group' }); added++; }
  closeSheet(); log('group_marked_for_delete',{id,added}); saveState(); renderReview(); updateDashboard(); vibrate(); toast(added ? `${added} Fotos im Papierkorb` : 'Gruppe ist bereits markiert');
}

function shuffleDeck(){ state.swipeDeck=baseSwipeItems.filter(i=>!i.protected).sort(()=>Math.random()-.5).slice(0,7); log('swipe_deck_shuffled',{count:state.swipeDeck.length}); saveState(); }
function renderSwipeDeck(){
  if(!state.swipeDeck.length) shuffleDeck(); const stage=$('#swipeStage');
  if(!state.swipeDeck.length){ stage.innerHTML=`<div class="empty-state"><strong>Alles geprüft</strong><br><small>Du kannst neu mischen oder zum Papierkorb wechseln.</small></div>`; return; }
  stage.innerHTML=state.swipeDeck.slice(0,3).map((item,i)=>`<article class="swipe-card" data-id="${item.id}" style="--g:${item.gradient};z-index:${10-i}"><div class="swipe-label delete">Löschen</div><div class="swipe-label keep">Behalten</div><div class="swipe-caption"><strong>${item.title}</strong><small>${item.subtitle} · ${item.space} MB</small></div></article>`).join('');
  attachSwipe($('.swipe-card'));
}
function attachSwipe(card){ if(!card) return; let startX=0,startY=0,dx=0,dy=0,dragging=false; const del=$('.swipe-label.delete',card), keep=$('.swipe-label.keep',card);
  const move=(x,y)=>{ dx=x-startX; dy=y-startY; card.style.transform=`translate(${dx}px,${dy}px) rotate(${dx/15}deg)`; const ratio=Math.min(Math.abs(dx)/115,1); del.style.opacity=dx<0?ratio:0; keep.style.opacity=dx>0?ratio:0; };
  card.addEventListener('pointerdown',e=>{dragging=true;startX=e.clientX;startY=e.clientY;card.setPointerCapture(e.pointerId);});
  card.addEventListener('pointermove',e=>dragging&&move(e.clientX,e.clientY));
  card.addEventListener('pointerup',()=>{dragging=false; if(Math.abs(dx)>92) swipe(dx<0?'delete':'keep'); else{card.style.transform=''; del.style.opacity=0; keep.style.opacity=0;} dx=dy=0;});
}
function swipe(decision){
  if(!state.swipeDeck.length) return; const item=state.swipeDeck.shift(); const top=$('.swipe-card');
  if(top){ top.style.transform=decision==='delete'?'translateX(-140%) rotate(-18deg)':'translateX(140%) rotate(18deg)'; top.style.opacity='0'; }
  lastSwipe={item,decision}; if(decision==='delete') state.deletedItems.push({...item,source:'swipe'}); else state.keptItems.push(item);
  log('swipe_decision',{id:item.id,decision}); saveState(); renderReview(); updateDashboard(); vibrate(decision==='delete'?24:12); toast(decision==='delete'?'Zum Löschen markiert':'Behalten'); setTimeout(renderSwipeDeck,220);
}
function undoSwipe(){ if(!lastSwipe) return toast('Keine Aktion zum Rückgängigmachen'); const {item,decision}=lastSwipe; state.swipeDeck.unshift(item); if(decision==='delete') state.deletedItems=state.deletedItems.filter(x=>x.id!==item.id); if(decision==='keep') state.keptItems=state.keptItems.filter(x=>x.id!==item.id); log('undo_swipe',{id:item.id}); lastSwipe=null; saveState(); renderSwipeDeck(); renderReview(); updateDashboard(); vibrate(); toast('Aktion rückgängig'); }

function renderReview(){
  const count=state.deletedItems.length; const space=state.deletedItems.reduce((sum,i)=>sum+(i.space||0),0);
  $('#reviewCount').textContent=count; $('#reviewSpace').textContent=space>=1000?`${(space/1000).toFixed(1).replace('.',',')} GB`:`${space} MB`; $('#reviewSaved').textContent=state.keptItems.length;
  $('#reviewGrid').innerHTML=count ? state.deletedItems.map((item,index)=>`<button class="review-item" title="${item.title}" style="--g:${item.gradient};animation-delay:${index*32}ms" data-id="${item.id}" data-action="restore-item" aria-label="${item.title} aus Papierkorb entfernen"></button>`).join('') : `<div class="empty-state"><strong>Noch nichts markiert</strong><br><small>Nutze Gruppenprüfung oder Swipe Cleanup.</small></div>`;
  updateDashboard();
}
function restoreItem(id){ const before=state.deletedItems.length; state.deletedItems=state.deletedItems.filter(i=>i.id!==id); if(state.deletedItems.length!==before){ log('review_item_restored',{id}); saveState(); renderReview(); toast('Aus Papierkorb entfernt'); } }
function confirmAction({title,text,confirmText='Bestätigen',onConfirm}){ $('#modalTitle').textContent=title; $('#modalText').textContent=text; $('#modalConfirm').textContent=confirmText; const modal=$('#confirmModal'); modal.showModal(); modal.onclose=()=>{ if(modal.returnValue==='confirm') onConfirm?.(); modal.onclose=null; }; }
function finalDelete(){ if(!state.deletedItems.length) return toast('Noch keine Fotos markiert'); const count=state.deletedItems.length; const space=state.deletedItems.reduce((sum,i)=>sum+(i.space||0),0); confirmAction({title:'Endgültig löschen?',text:`${count} markierte Fotos werden aus der Demo entfernt. Das entspricht ${space} MB freiem Speicher.`,confirmText:'Löschen',onConfirm:()=>{ state.deletedItems=[]; state.finalDeletedCount+=count; state.finalDeletedSpace+=space; log('final_delete_confirmed',{count,space}); saveState(); renderReview(); updateDashboard(); vibrate(32); toast(`${count} Fotos gelöscht · ${space} MB frei`); }}); }
function resetDemo(){ confirmAction({title:'Demo zurücksetzen?',text:'Alle markierten Bilder, Swipe-Entscheidungen und Testlogs werden gelöscht. Ideal vor dem nächsten Nutzertest.',confirmText:'Zurücksetzen',onConfirm:()=>{ state=initialState(); lastSwipe=null; activeFilter='all'; localStorage.removeItem('gallerymind-light-state'); applySettings(); shuffleDeck(); saveState(); renderGroups(); renderSwipeDeck(); renderReview(); updateDashboard(); go('home'); vibrate(30); toast('Demo zurückgesetzt'); log('demo_reset'); }}); }
function exportLog(){ const data={prototype:'GalleryMind light mobile demo',exportedAt:new Date().toISOString(),summary:{marked:state.deletedItems.length,kept:state.keptItems.length,finalDeletedCount:state.finalDeletedCount,finalDeletedSpace:state.finalDeletedSpace,actions:state.testLog.length},events:state.testLog}; const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`gallerymind-testlog-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url); toast('Testlog exportiert'); log('testlog_exported'); }

function showGuide(){
  $('#sheetContent').innerHTML=`<div class="sheet-title"><div><h2>So funktioniert GalleryMind</h2><p>Die kurze Anleitung ist optional und erklärt den Flow nur dann, wenn Nutzer Hilfe brauchen.</p></div><button class="icon-btn" data-action="close-sheet" aria-label="Schließen">×</button></div>
  <div class="guide-list">
    <div><span>1</span><div><strong>Galerie analysieren</strong><small>Die Demo erstellt Vorschläge für ähnliche, doppelte und unscharfe Bilder.</small></div></div>
    <div><span>2</span><div><strong>Prüfen oder swipen</strong><small>Entweder ganze Gruppen kontrollieren oder einzelne Vorschläge wie bei Tinder nach links/rechts swipen.</small></div></div>
    <div><span>3</span><div><strong>Papierkorb bestätigen</strong><small>Gelöscht wird erst nach deiner Bestätigung. Einzelne Bilder kannst du vorher wieder entfernen.</small></div></div>
  </div>`; openSheet(); log('guide_opened');
}
function showPrivacy(){
  $('#sheetContent').innerHTML=`<div class="sheet-title"><div><h2>Privatsphäre</h2><p>Im echten Produktkonzept wird die Analyse lokal gedacht. Vorschläge bleiben nachvollziehbar und Löschung passiert nie automatisch.</p></div><button class="icon-btn" data-action="close-sheet" aria-label="Schließen">×</button></div>
  <div class="privacy-list">
    <div><span>🧠</span><div><strong>Intelligente Vorschläge</strong><small>Ähnliche Bilder werden gruppiert, damit weniger Einzelschritte nötig sind.</small></div></div>
    <div><span>★</span><div><strong>Favoriten-Schutz</strong><small>Wichtige Bilder sind im Flow sichtbar geschützt.</small></div></div>
    <div><span>✓</span><div><strong>Kontrolle vor Tempo</strong><small>Papierkorb-Vorschau und Undo reduzieren Fehlentscheidungen.</small></div></div>
  </div>`; openSheet(); log('privacy_opened');
}
function toggleSetting(key){ state.settings[key]=!state.settings[key]; saveState(); applySettings(); showSettings(); log('setting_toggled',{key,value:state.settings[key]}); }
function showSettings(){
  const t=(key)=>state.settings[key]?'on':'';
  $('#sheetContent').innerHTML=`<div class="sheet-title"><div><h2>Einstellungen</h2><p>Für Präsentation, Nutzertest oder Handy-Demo schnell anpassbar.</p></div><button class="icon-btn" data-action="close-sheet" aria-label="Schließen">×</button></div>
  <div class="guide-list">
    <button class="setting-row" data-action="toggle-setting" data-key="darkMode"><span>☾</span><div><strong>Dunkler Modus</strong><small>Optional, Standard ist das helle Kundendemo-Design.</small></div><em class="toggle ${t('darkMode')}"><i></i></em></button>
    <button class="setting-row" data-action="toggle-setting" data-key="reduceMotion"><span>↯</span><div><strong>Bewegung reduzieren</strong><small>Transitions und Animationen für sensible Nutzer minimieren.</small></div><em class="toggle ${t('reduceMotion')}"><i></i></em></button>
    <button class="setting-row" data-action="toggle-setting" data-key="demoHints"><span>i</span><div><strong>Hilfe-Hinweise</strong><small>Kurzanleitung in der Demo sichtbar lassen.</small></div><em class="toggle ${t('demoHints')}"><i></i></em></button>
  </div>`; openSheet(); log('settings_opened');
}

document.addEventListener('click', e=>{
  const el=e.target.closest('[data-action]'); if(!el) return; const action=el.dataset.action;
  if(action==='go') go(el.dataset.target);
  if(action==='start-analysis') startAnalysis();
  if(action==='open-group') openGroup(el.dataset.id);
  if(action==='mark-group') markGroup(el.dataset.id);
  if(action==='close-sheet') closeSheet();
  if(action==='restore-item') restoreItem(el.dataset.id);
  if(action==='guide') showGuide();
  if(action==='privacy') showPrivacy();
  if(action==='settings') showSettings();
  if(action==='toggle-setting') toggleSetting(el.dataset.key);
});
$$('.chip').forEach(btn=>btn.addEventListener('click',()=>{ $$('.chip').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); activeFilter=btn.dataset.filter; log('filter_changed',{filter:activeFilter}); renderGroups(); }));
$('#backBtn').addEventListener('click',goBack); $('#infoBtn').addEventListener('click',showGuide); $('#settingsBtn').addEventListener('click',showSettings); $('#backdrop').addEventListener('click',closeSheet);
$('#deleteBtn').addEventListener('click',()=>swipe('delete')); $('#keepBtn').addEventListener('click',()=>swipe('keep')); $('#undoBtn').addEventListener('click',undoSwipe); $('#shuffleBtn').addEventListener('click',()=>{shuffleDeck();renderSwipeDeck();toast('Stapel neu gemischt');});
$('#finalDeleteBtn').addEventListener('click',finalDelete); $('#exportBtn').addEventListener('click',exportLog); $('#resetBtn').addEventListener('click',resetDemo);
window.addEventListener('keydown',e=>{ if(currentScreen!=='swipe') return; if(e.key==='ArrowLeft') swipe('delete'); if(e.key==='ArrowRight') swipe('keep'); if(e.key.toLowerCase()==='z') undoSwipe(); });
if(!state.swipeDeck.length) shuffleDeck(); renderGroups(); renderSwipeDeck(); renderReview(); updateDashboard(); log('prototype_loaded');
if(state.settings.demoHints && !localStorage.getItem('gallerymind-guide-seen')){ setTimeout(()=>{ showGuide(); localStorage.setItem('gallerymind-guide-seen','1'); }, 900); }
