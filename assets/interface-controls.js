// Product-owned interface preferences. Native models, account grants and saves are untouched.
const language = document.querySelector('#interface-language');
const search = document.querySelector('#studio-search');
const results = document.querySelector('#studio-search-results');
const frame = document.querySelector('#arena-game');
const picker = document.querySelector('#arena-select');
const menu = document.querySelector('.shell-tools');
const dictionary = new Map(Object.entries({
  'Interface language':'Oberflächensprache', 'Theme':'Design', 'Game Bank menu':'Game-Bank-Menü',
  'Explore':'Entdecken','Games':'Spiele','Lessons':'Lernideen','Films':'Filme','About':'Über uns',
  'Open Studio':'Studio öffnen','Back to game library':'Zur Spielebibliothek','Library':'Bibliothek',
  'Discover games':'Spiele entdecken','How to play and learn':'Spielen und lernen','Choose a game':'Spiel auswählen',
  'Search controls and games':'Steuerelemente und Spiele suchen','Find a current control or game':'Aktuelles Steuerelement oder Spiel finden',
  'Studio search results':'Studio-Suchergebnisse',
  'Navigation, lesson controls and common game controls are translated. Game-specific content and films retain their source language.':'Navigation, Lernsteuerung und häufige Spielsteuerungen werden übersetzt. Spielspezifische Inhalte und Filme behalten ihre Ausgangssprache.',
  'Play. Think.':'Spielen. Denken.','Build your edge.':'Entwickle dein Können.',
  'A game can be a laboratory. Balance a ship, commission a circuit, plan your next move or explore a story. Learn by trying—and see the result.':'Spiele als Labor: Balanciere ein Schiff, prüfe eine Schaltung, plane deinen Zug oder erkunde Geschichten. Probiere es aus und beobachte das Ergebnis.',
  'Enter the Studio':'Studio betreten','Browse games':'Spiele ansehen','Play in your browser':'Im Browser spielen',
  'TRAJECTORY PREVIEW':'FLUGBAHN-VORSCHAU','Vertical speed':'Vertikale Geschwindigkeit','Pause animation':'Animation pausieren',
  'Ideal ground-level launch · horizontal speed 12 m/s · gravity 9.81 m/s² · no air resistance':'Idealer Start auf Bodenhöhe · horizontale Geschwindigkeit 12 m/s · Erdbeschleunigung 9.81 m/s² · kein Luftwiderstand',
  'What happens under the hood?':'Was geschieht im Hintergrund?','Weight changes the voyage':'Gewicht verändert die Fahrt',
  'A circuit responds immediately':'Eine Schaltung reagiert sofort','Read the field as you play':'Beobachte das Spielfeld',
  'Try cargo balance →':'Ladung ausbalancieren →','Try the circuit lab →':'Schaltungslabor öffnen →','Try projectile aiming →':'Wurfziel ausprobieren →',
  'The game library':'Die Spielebibliothek','Every title shows its current build format.':'Jeder Titel zeigt sein aktuelles Format.',
  'All games':'Alle Spiele','Engineering':'Technik','Sport & racing':'Sport und Rennen','AI & strategy':'KI und Strategie','Mind games':'Denkspiele','Trading':'Trading','Bible stories':'Biblische Geschichten',
  'Search games':'Spiele suchen','Search a title or skill…':'Titel oder Fähigkeit suchen…','Browser game':'Browserspiel','Setup required':'Einrichtung erforderlich','Play →':'Spielen →','Configure →':'Einrichten →',
  'No games match. Try another title or select All games.':'Keine passenden Spiele. Suche einen anderen Titel oder wähle Alle Spiele.',
  'Company links':'Unternehmenslinks','Company and social links':'Unternehmen und soziale Medien','Contact':'Kontakt','Website':'Website',
  'Switch to light theme':'Helles Design wählen','Switch to dark theme':'Dunkles Design wählen',
  'Help':'Hilfe','Close help':'Hilfe schließen','Close':'Schließen','Account':'Konto','Sign in':'Anmelden','Sign out':'Abmelden','Email':'E-Mail','Email address':'E-Mail-Adresse','Password':'Passwort','Continue':'Weiter',
  'Open market':'Markt öffnen','Next day':'Tag weiter','Trade shares':'Aktien handeln','Shares':'Aktien','Buy':'Kaufen','Sell':'Verkaufen','Close trade':'Handel schließen','Portfolio and market log':'Portfolio und Marktprotokoll','Close portfolio':'Portfolio schließen','Market result':'Marktergebnis','Trade again':'Erneut handeln',
  'Power on':'Einschalten','Power off':'Ausschalten','Test':'Prüfen','Test circuit targets':'Schaltungsziele prüfen','Reset':'Zurücksetzen','Restart':'Neu starten','Retry':'Erneut versuchen','Next level →':'Nächste Stufe →',
  'Start race':'Rennen starten','Pause race':'Rennen pausieren','Resume race':'Rennen fortsetzen','Drive ½ second':'½ Sekunde fahren','Steering':'Lenkung','Throttle':'Gas','Quality':'Qualität','Resolution':'Auflösung',
  'Start':'Starten','Pause':'Pausieren','Resume':'Fortsetzen','Undo':'Rückgängig','Hint':'Hinweis','New market':'Neuer Markt'
}));
const reverse = new Map([...dictionary].filter(([a,b])=>a!==b).map(([a,b])=>[b,a]));
let current = 'en', nativeObserver;
try { if (localStorage.getItem('adigun.interface-language') === 'de') current = 'de'; } catch { /* Visit preference still works. */ }
language.value = current;
function translated(value) {
  const trimmed=value.trim();
  let original=reverse.get(trimmed) || trimmed;
  original=original.replace(/^Flugzeit:/,'Flight:').replace(' · Scheitelhöhe:',' · Peak:');
  let changed=current==='de' ? dictionary.get(original) || original.replace(/^Flight:/,'Flugzeit:').replace(' · Peak:',' · Scheitelhöhe:') : original;
  return value.replace(trimmed,changed);
}
function text(node) {
  if (!node.parentElement || node.parentElement.closest('script,style,option,textarea,code,.gamesbank-bot,.product-account')) return;
  const before=node.nodeValue, after=translated(before);
  if(before!==after) { node.nodeValue=after; node.parentElement.lang=current; }
}
function attributes(element) {
  if(element.nodeType!==1 || element.closest('.gamesbank-bot,.product-account')) return;
  for(const name of ['aria-label','title','placeholder']) {
    if(!element.hasAttribute(name)) continue;
    const before=element.getAttribute(name),after=translated(before);
    if(before!==after) {element.setAttribute(name,after);element.lang=current;}
  }
}
function localize(root) {
  if(root.nodeType===3) return text(root);
  if(root.nodeType===1) attributes(root);
  const doc=root.ownerDocument || root;
  const walker=doc.createTreeWalker(root,4);
  while(walker.nextNode()) text(walker.currentNode);
  root.querySelectorAll?.('[aria-label],[title],[placeholder]').forEach(attributes);
}
function observe(doc) {
  const observer=new MutationObserver(records=> {
    for(const record of records) {
      if(record.type==='characterData') text(record.target);
      else if(record.type==='attributes') attributes(record.target);
      else record.addedNodes.forEach(localize);
    }
  });
  observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder']});
  return observer;
}
function applyNative() {
  let doc;
  try { doc=frame.contentDocument; } catch { return; }
  if(!frame.getAttribute('src') || !doc?.body) return;
  doc.documentElement.dataset.hbTheme=document.documentElement.dataset.theme || 'dark';
  if(!doc.querySelector('#hb-native-interface-theme')) {
    const css=doc.createElement('link'),url=new URL('./native-interface.css',import.meta.url);
    url.search=new URL(import.meta.url).search;
    css.id='hb-native-interface-theme';css.rel='stylesheet';css.href=url.href;doc.head.append(css);
  }
  localize(doc.body);
}
frame.addEventListener('load',()=> {
  nativeObserver?.disconnect();
  try { if(frame.getAttribute('src') && frame.contentDocument?.body) nativeObserver=observe(frame.contentDocument); } catch { /* Only this product's same-origin games are adapted. */ }
  applyNative();
});
language.addEventListener('change',()=> {
  current=language.value==='de'?'de':'en';
  try { localStorage.setItem('adigun.interface-language',current); } catch { /* Visit preference still works. */ }
  localize(document.body); applyNative(); renderSearch();
});
new MutationObserver(applyNative).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
localize(document.body);observe(document);applyNative();
const label = (en,de)=>current==='de'?de:en;
function controls() {
  try {
    return [...frame.contentDocument.querySelectorAll('button,input,select,a[href]')].filter(e=>e.isConnected && !e.disabled && !e.closest('[hidden],[inert]') && e.getClientRects().length && !['hidden','password'].includes(e.type)).map(element=>({element,name:element.getAttribute('aria-label') || element.getAttribute('title') || [...element.labels || []].map(x=>x.textContent.trim()).join(' ') || element.textContent.trim()})).filter(x=>x.name);
  } catch { return []; }
}
function renderSearch() {
  const query=search.value.trim().toLocaleLowerCase();
  results.replaceChildren();
  if(!query) return;
  const matches=controls().filter(x=>(x.name+' '+(reverse.get(x.name)||'')).toLocaleLowerCase().includes(query)).map(x=>({name:label('Focus control: ','Steuerelement fokussieren: ')+x.name,open:()=> {
    menu.open=false;
    requestAnimationFrame(()=> {if(x.element.isConnected){x.element.focus({preventScroll:true});x.element.scrollIntoView({block:'nearest',inline:'nearest'});}});
  }}));
  for(const option of picker.options) if((option.textContent+' '+option.value).toLocaleLowerCase().includes(query)) matches.push({name:label('Open game: ','Spiel öffnen: ')+option.textContent,open:()=> {picker.value=option.value;picker.dispatchEvent(new Event('change',{bubbles:true}));}});
  for(const match of matches.slice(0,12)) {
    const item=document.createElement('li'),button=document.createElement('button');button.type='button';button.textContent=match.name;button.addEventListener('click',match.open);item.append(button);results.append(item);
  }
  if(!matches.length) {const item=document.createElement('li');item.textContent=label('No current controls or games match.','Keine passenden Steuerelemente oder Spiele.');results.append(item);}
}
search.addEventListener('input',renderSearch);
menu.addEventListener('toggle',()=> {if(menu.open) renderSearch();});

// Dock the existing assistant unchanged so its closed launcher cannot mask lesson results.
const assistantSlot=document.querySelector('#landing-assistant-slot');
function dockAssistant() {
  const assistant=document.querySelector('body > .gamesbank-bot');
  if(assistant && assistantSlot) assistantSlot.append(assistant);
}
new MutationObserver(dockAssistant).observe(document.body,{childList:true});
dockAssistant();
