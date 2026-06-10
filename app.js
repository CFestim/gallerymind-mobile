const initialPhotos = [
  { id: 'p1', group: 'Urlaub am Meer', name: 'meer_01.jpg', quality: 92, size: 84, selected: false, protected: true, reason: 'beste Aufnahme', gradient: 'linear-gradient(135deg,#1186c7,#79d8ff)' },
  { id: 'p2', group: 'Urlaub am Meer', name: 'meer_02.jpg', quality: 54, size: 79, selected: true, protected: false, reason: 'sehr ähnlich', gradient: 'linear-gradient(135deg,#0d6eaa,#9adff9)' },
  { id: 'p3', group: 'Urlaub am Meer', name: 'meer_03.jpg', quality: 49, size: 81, selected: true, protected: false, reason: 'unscharf', gradient: 'linear-gradient(135deg,#1a97d2,#c5eefc)' },
  { id: 'p4', group: 'Selfie-Serie', name: 'selfie_best.jpg', quality: 96, size: 65, selected: false, protected: true, reason: 'Gesichter scharf', gradient: 'linear-gradient(135deg,#f05c82,#ffc1cf)' },
  { id: 'p5', group: 'Selfie-Serie', name: 'selfie_blink.jpg', quality: 39, size: 62, selected: true, protected: false, reason: 'Augen geschlossen', gradient: 'linear-gradient(135deg,#d3436a,#f7a9bd)' },
  { id: 'p6', group: 'Selfie-Serie', name: 'selfie_dunkel.jpg', quality: 46, size: 63, selected: true, protected: false, reason: 'zu dunkel', gradient: 'linear-gradient(135deg,#9b2f60,#e49ab8)' },
  { id: 'p7', group: 'Screenshots', name: 'ticket_final.png', quality: 88, size: 31, selected: false, protected: true, reason: 'Screenshot geschützt', gradient: 'linear-gradient(135deg,#725de8,#c5bfff)' },
  { id: 'p8', group: 'Screenshots', name: 'ticket_kopie.png', quality: 61, size: 30, selected: true, protected: false, reason: 'Duplikat', gradient: 'linear-gradient(135deg,#5b49ba,#aaa0ef)' },
  { id: 'p9', group: 'Dokumente', name: 'rechnung_neu.jpg', quality: 91, size: 26, selected: false, protected: true, reason: 'Dokument geschützt', gradient: 'linear-gradient(135deg,#24a17a,#d7ffe7)' },
  { id: 'p10', group: 'Dokumente', name: 'rechnung_alt.jpg', quality: 43, size: 27, selected: true, protected: false, reason: 'ähnliches Dokument', gradient: 'linear-gradient(135deg,#22916e,#bceecf)' }
];

const state = {
  photos: structuredClone(initialPhotos),
  deleted: [],
  testLog: [],
  clickCount: 0,
  startedAt: null,
  currentImageId: null,
  swipeDeck: [],
  swipeDeletedCount: 0,
  swipeKeptCount: 0
};

const screens = document.querySelectorAll('.screen');
const navButtons = document.querySelectorAll('.nav-btn');
const toast = document.getElementById('toast');
const previewDialog = document.getElementById('previewDialog');
const infoDialog = document.getElementById('infoDialog');
const dialogImage = document.getElementById('dialogImage');
const dialogMeta = document.getElementById('dialogMeta');

function log(action, extra = {}) {
  if (!action.startsWith('auto:')) state.clickCount += 1;
  state.testLog.push({
    time: new Date().toISOString(),
    action,
    screen: document.querySelector('.screen.active')?.id,
    clickCount: state.clickCount,
    ...extra
  });
}

document.addEventListener('click', event => {
  const tracked = event.target.closest('[data-track]');
  if (tracked) log(tracked.dataset.track);
});

function showToast(message, timeout = 2600) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), timeout);
}

function showView(id) {
  screens.forEach(screen => screen.classList.toggle('active', screen.id === id));
  navButtons.forEach(button => button.classList.toggle('active', button.dataset.view === id));
  document.querySelector('.screen-wrap').focus();
  if (id === 'groups') renderGroups();
  if (id === 'swipe') renderSwipeDeck();
  if (id === 'review') renderReview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

navButtons.forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
document.getElementById('startScan').addEventListener('click', () => showView('scan'));
document.getElementById('startSwipeFromHome').addEventListener('click', () => showView('swipe'));
document.getElementById('runScan').addEventListener('click', runScan);
document.getElementById('selectSafe').addEventListener('click', selectSafeSuggestions);
document.getElementById('confirmDelete').addEventListener('click', deleteSelected);
document.getElementById('resetDemo').addEventListener('click', () => location.reload());
document.getElementById('exportLog').addEventListener('click', exportLog);
document.getElementById('openInfo').addEventListener('click', () => infoDialog.showModal());
document.getElementById('closeInfo').addEventListener('click', () => infoDialog.close());
document.getElementById('closeDialog').addEventListener('click', () => previewDialog.close());
document.getElementById('protectImage').addEventListener('click', protectCurrentImage);
document.getElementById('toggleFromDialog').addEventListener('click', toggleCurrentFromDialog);
document.getElementById('shuffleSwipe').addEventListener('click', resetSwipeDeck);
document.getElementById('swipeDeleteBtn').addEventListener('click', () => handleSwipeDecision('delete', true));
document.getElementById('swipeKeepBtn').addEventListener('click', () => handleSwipeDecision('keep', true));

function runScan() {
  state.startedAt = Date.now();
  const bar = document.getElementById('progressBar');
  const number = document.getElementById('progressNumber');
  const text = document.getElementById('progressText');
  const checks = [...document.querySelectorAll('#scanChecklist li')];
  let progress = 0;
  checks.forEach(check => check.classList.remove('done'));
  text.textContent = 'Analyse startet lokal auf dem Gerät...';
  bar.style.width = '0%';
  number.textContent = '0%';

  const timer = setInterval(() => {
    progress += 10;
    bar.style.width = `${progress}%`;
    number.textContent = `${progress}%`;
    text.textContent = `${progress}% abgeschlossen – Bilder werden gruppiert.`;
    const index = Math.floor(progress / 25) - 1;
    if (checks[index]) checks[index].classList.add('done');
    if (progress >= 100) {
      clearInterval(timer);
      checks.forEach(check => check.classList.add('done'));
      text.textContent = 'Fertig: 4 Gruppen und 6 sichere Löschvorschläge gefunden.';
      log('auto:scan-complete', { suggestedDeletes: selectedPhotos().length });
      showToast('Analyse abgeschlossen. Die Bildgruppen öffnen sich jetzt.');
      setTimeout(() => showView('groups'), 750);
    }
  }, 170);
}

function groupedPhotos() {
  return state.photos.reduce((acc, photo) => {
    acc[photo.group] ||= [];
    acc[photo.group].push(photo);
    return acc;
  }, {});
}

function renderGroups() {
  const list = document.getElementById('groupList');
  list.innerHTML = '';
  Object.entries(groupedPhotos()).forEach(([group, photos]) => {
    const selectedCount = photos.filter(photo => photo.selected).length;
    const card = document.createElement('article');
    card.className = 'group-card';
    card.innerHTML = `
      <div class="group-header">
        <h3>${group}</h3>
        <p>${photos.length} ähnliche Bilder • ${selectedCount} Löschvorschläge</p>
      </div>
      <div class="photo-scroll"></div>
    `;
    const scroll = card.querySelector('.photo-scroll');
    photos.forEach(photo => scroll.appendChild(createPhotoCard(photo)));
    list.appendChild(card);
  });
}

function createPhotoCard(photo) {
  const card = document.createElement('article');
  card.className = `photo-card ${photo.selected ? 'selected' : ''} ${photo.protected ? 'protected' : ''}`;
  card.innerHTML = `
    <div class="thumb-art" style="background:${photo.gradient}">${photo.name}</div>
    <div class="photo-body">
      <strong>${photo.name}</strong>
      <span class="meta">Qualität ${photo.quality}% • ${photo.size} MB</span>
      <div class="badges">
        <span class="badge ${photo.protected ? 'keep' : photo.selected ? 'delete' : ''}">${photo.protected ? 'geschützt' : photo.selected ? 'Löschvorschlag' : 'behalten'}</span>
        <span class="badge">${photo.reason}</span>
      </div>
      <div class="card-actions">
        <button data-preview="${photo.id}" data-track="preview-${photo.id}">Vorschau</button>
        <button data-toggle="${photo.id}" data-track="toggle-${photo.id}">${photo.selected ? 'Behalten' : 'Löschen'}</button>
      </div>
    </div>
  `;
  card.querySelector('[data-preview]').addEventListener('click', () => openPreview(photo.id));
  card.querySelector('[data-toggle]').addEventListener('click', () => togglePhoto(photo.id));
  return card;
}

function selectedPhotos() {
  return state.photos.filter(photo => photo.selected && !photo.protected);
}

function selectSafeSuggestions() {
  state.photos.forEach(photo => {
    if (!photo.protected && photo.quality < 75) photo.selected = true;
  });
  renderGroups();
  showToast('Sichere Vorschläge ausgewählt. Prüfe sie vor dem Löschen.');
}

function togglePhoto(id) {
  const photo = state.photos.find(item => item.id === id);
  if (!photo) return;
  if (photo.protected) {
    showToast('Dieses Bild ist geschützt und wird nicht gelöscht.');
    return;
  }
  photo.selected = !photo.selected;
  renderGroups();
  renderReview();
}

function openPreview(id) {
  const photo = state.photos.find(item => item.id === id);
  if (!photo) return;
  state.currentImageId = id;
  dialogImage.style.background = photo.gradient;
  dialogImage.textContent = photo.name;
  dialogMeta.innerHTML = `<strong>${photo.group}</strong><br>Qualität: ${photo.quality}%<br>Größe: ${photo.size} MB<br>Grund: ${photo.reason}<br>Status: ${photo.protected ? 'geschützt' : photo.selected ? 'zum Löschen ausgewählt' : 'wird behalten'}`;
  document.getElementById('toggleFromDialog').textContent = photo.selected ? 'Doch behalten' : 'Zum Löschen auswählen';
  previewDialog.showModal();
}

function protectCurrentImage() {
  const photo = state.photos.find(item => item.id === state.currentImageId);
  if (!photo) return;
  photo.protected = true;
  photo.selected = false;
  previewDialog.close();
  renderGroups();
  renderReview();
  showToast('Bild geschützt und aus der Löschliste entfernt.');
}

function toggleCurrentFromDialog() {
  const photo = state.photos.find(item => item.id === state.currentImageId);
  if (!photo) return;
  if (photo.protected) {
    showToast('Geschützte Bilder können nicht gelöscht werden.');
    return;
  }
  photo.selected = !photo.selected;
  previewDialog.close();
  renderGroups();
  renderReview();
  showToast(photo.selected ? 'Bild zur Löschliste hinzugefügt.' : 'Bild wird behalten.');
}

function renderReview() {
  const selected = selectedPhotos();
  const mb = selected.reduce((sum, photo) => sum + photo.size, 0);
  const seconds = state.startedAt ? Math.max(6, Math.round((Date.now() - state.startedAt) / 1000)) : 0;
  document.getElementById('deleteSummary').innerHTML = `
    <div><strong>${selected.length}</strong><span>Bilder</span></div>
    <div><strong>${mb}</strong><span>MB frei</span></div>
    <div><strong>${seconds}s</strong><span>Testzeit</span></div>
  `;
  const preview = document.getElementById('selectedPreview');
  preview.innerHTML = '';
  if (!selected.length) {
    preview.innerHTML = '<section class="card"><p>Keine Bilder ausgewählt. Öffne „Gruppen“ und wähle Löschvorschläge aus.</p></section>';
    return;
  }
  selected.forEach(photo => preview.appendChild(createPhotoCard(photo)));
}

function deleteSelected() {
  const selected = selectedPhotos();
  if (!selected.length) {
    showToast('Keine Bilder ausgewählt.');
    return;
  }
  const ok = confirm(`${selected.length} Bilder wirklich löschen?\n\nEine Rückgängig-Funktion erscheint danach direkt unten.`);
  if (!ok) return;
  state.deleted = selected.map(photo => ({ ...photo, selected: false }));
  state.photos = state.photos.filter(photo => !selected.includes(photo));
  renderReview();
  renderGroups();
  showUndoToast(`${selected.length} Bilder gelöscht • ${selected.reduce((sum, photo) => sum + photo.size, 0)} MB frei`);
  resetSwipeDeck(false);
}

function showUndoToast(message) {
  toast.innerHTML = `${message} <button id="undoDelete">Rückgängig</button>`;
  toast.classList.add('show');
  document.getElementById('undoDelete').addEventListener('click', () => {
    state.photos.push(...state.deleted);
    state.deleted = [];
    renderGroups();
    renderReview();
    showToast('Löschung wurde rückgängig gemacht.');
  });
  setTimeout(() => toast.classList.remove('show'), 6500);
}

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function availableSwipePhotos() {
  return state.photos.filter(photo => !photo.protected);
}

function resetSwipeDeck(showMessage = true) {
  state.swipeDeck = shuffleArray(availableSwipePhotos().map(photo => photo.id));
  renderSwipeDeck();
  if (showMessage) showToast('Zufällige Bilder wurden neu gemischt.');
}

function ensureSwipeDeck() {
  const validIds = new Set(availableSwipePhotos().map(photo => photo.id));
  state.swipeDeck = state.swipeDeck.filter(id => validIds.has(id));
  if (!state.swipeDeck.length && validIds.size) {
    state.swipeDeck = shuffleArray([...validIds]);
  }
}

function renderSwipeStats() {
  const remaining = availableSwipePhotos().length;
  const current = state.swipeDeck.length;
  document.getElementById('swipeStats').innerHTML = `
    <div><strong>${current}</strong><span>im Stapel</span></div>
    <div><strong>${state.swipeDeletedCount}</strong><span>per Swipe gelöscht</span></div>
    <div><strong>${state.swipeKeptCount}</strong><span>behalten</span></div>
  `;
  document.getElementById('swipeDeleteBtn').disabled = current === 0;
  document.getElementById('swipeKeepBtn').disabled = current === 0;
  if (!remaining) document.getElementById('swipeStats').innerHTML += '';
}

function renderSwipeDeck() {
  ensureSwipeDeck();
  renderSwipeStats();
  const deck = document.getElementById('swipeDeck');
  deck.innerHTML = '';
  const visibleIds = state.swipeDeck.slice(0, 3);
  if (!visibleIds.length) {
    deck.innerHTML = `
      <section class="card empty-deck">
        <span class="big">✓</span>
        <h2>Keine zufälligen Bilder mehr</h2>
        <p>Alle ungeschützten Bilder wurden geprüft. Du kannst die Demo zurücksetzen oder weitere Gruppen prüfen.</p>
      </section>
    `;
    return;
  }

  visibleIds.reverse().forEach((id, reverseIndex) => {
    const originalIndex = visibleIds.length - 1 - reverseIndex;
    const photo = state.photos.find(item => item.id === id);
    if (!photo) return;
    const card = createSwipeCard(photo, originalIndex);
    deck.appendChild(card);
  });
  attachSwipeGesture(deck.querySelector('.swipe-card:not(.next):not(.third)'));
}

function createSwipeCard(photo, index) {
  const card = document.createElement('article');
  card.className = `swipe-card ${index === 1 ? 'next' : ''} ${index === 2 ? 'third' : ''}`;
  card.dataset.id = photo.id;
  card.innerHTML = `
    <div class="swipe-label delete">Löschen</div>
    <div class="swipe-label keep">Behalten</div>
    <div class="swipe-photo" style="background:${photo.gradient}">${photo.name}</div>
    <div class="swipe-content">
      <h2>${photo.group}</h2>
      <p class="swipe-reason">${photo.reason} • ${photo.size} MB • Qualität ${photo.quality}%</p>
      <div class="swipe-meter" aria-label="Bildqualität ${photo.quality} Prozent"><span style="width:${photo.quality}%"></span></div>
      <div class="badges">
        <span class="badge ${photo.selected ? 'delete' : ''}">${photo.selected ? 'KI schlägt Löschen vor' : 'KI würde eher behalten'}</span>
        <span class="badge">zufällig ausgewählt</span>
      </div>
    </div>
  `;
  return card;
}

function attachSwipeGesture(card) {
  if (!card) return;
  let startX = 0;
  let currentX = 0;
  let dragging = false;

  card.addEventListener('pointerdown', event => {
    dragging = true;
    startX = event.clientX;
    currentX = 0;
    card.setPointerCapture(event.pointerId);
    card.classList.add('swiping');
  });

  card.addEventListener('pointermove', event => {
    if (!dragging) return;
    currentX = event.clientX - startX;
    const rotate = currentX / 18;
    card.style.transform = `translateX(${currentX}px) rotate(${rotate}deg)`;
    const opacity = Math.min(Math.abs(currentX) / 110, 1);
    card.querySelector('.swipe-label.delete').style.opacity = currentX < 0 ? opacity : 0;
    card.querySelector('.swipe-label.keep').style.opacity = currentX > 0 ? opacity : 0;
  });

  const finish = () => {
    if (!dragging) return;
    dragging = false;
    card.classList.remove('swiping');
    if (currentX < -95) return handleSwipeDecision('delete');
    if (currentX > 95) return handleSwipeDecision('keep');
    card.style.transform = '';
    card.querySelector('.swipe-label.delete').style.opacity = 0;
    card.querySelector('.swipe-label.keep').style.opacity = 0;
  };

  card.addEventListener('pointerup', finish);
  card.addEventListener('pointercancel', finish);
}

function handleSwipeDecision(decision, fromButton = false) {
  ensureSwipeDeck();
  const id = state.swipeDeck[0];
  if (!id) {
    showToast('Keine Bilder mehr im Swipe-Stapel.');
    return;
  }
  const photo = state.photos.find(item => item.id === id);
  if (!photo) return;
  const activeCard = document.querySelector(`.swipe-card[data-id="${id}"]`);
  if (activeCard) activeCard.classList.add(decision === 'delete' ? 'exit-left' : 'exit-right');

  setTimeout(() => {
    state.swipeDeck.shift();
    if (decision === 'delete') {
      swipeDeletePhoto(photo, fromButton);
    } else {
      photo.selected = false;
      state.swipeKeptCount += 1;
      log('swipe-keep', { photoId: photo.id, fromButton });
      showToast(`${photo.name} behalten.`);
    }
    renderGroups();
    renderReview();
    renderSwipeDeck();
  }, activeCard ? 180 : 0);
}

function swipeDeletePhoto(photo, fromButton) {
  state.deleted = [{ ...photo, selected: false }];
  state.photos = state.photos.filter(item => item.id !== photo.id);
  state.swipeDeck = state.swipeDeck.filter(id => id !== photo.id);
  state.swipeDeletedCount += 1;
  log('swipe-delete', { photoId: photo.id, sizeMb: photo.size, fromButton });
  showUndoToast(`${photo.name} per Swipe gelöscht • ${photo.size} MB frei`);
}

function exportLog() {
  const payload = {
    app: 'GalleryMind Mobile Prototype',
    goal: 'Ähnliche Bilder finden, gesammelt löschen und monotone Einzelentscheidungen per Swipe reduzieren',
    clickCount: state.clickCount,
    selectedRemaining: selectedPhotos().length,
    swipeDeletedCount: state.swipeDeletedCount,
    swipeKeptCount: state.swipeKeptCount,
    testLog: state.testLog
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'gallerymind-mobile-testlog.json';
  link.click();
  URL.revokeObjectURL(url);
  showToast('Testlog wurde exportiert.');
}

renderGroups();
renderReview();
resetSwipeDeck(false);
