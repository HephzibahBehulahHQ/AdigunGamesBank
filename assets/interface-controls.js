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
const dictionaries = { de: dictionary,
 yo: new Map(Object.entries({
  'Interface language':'Èdè ìṣàkóso','Theme':'Àwọ̀ ojú-ìwé','Game Bank menu':'Àkójọ Game Bank',
  'Explore':'Ṣàwárí','Games':'Àwọn eré','Lessons':'Ẹ̀kọ́','Films':'Fídíò','About':'Nípa wa',
  'Open Studio':'Ṣí Studio','Back to game library':'Padà sí àkójọ eré','Library':'Àkójọ eré',
  'Discover games':'Ṣàwárí eré','How to play and learn':'Bí a ṣe ń ṣeré tí a sì ń kọ́ ẹ̀kọ́','Choose a game':'Yan eré kan',
  'Search controls and games':'Wá àwọn ìdarí àti eré','Find a current control or game':'Wá ìdarí tàbí eré kan','Studio search results':'Àbájáde àwárí Studio',
  'Navigation, lesson controls and common game controls are translated. Game-specific content and films retain their source language.':'A túmọ̀ àkójọ, ìdarí ẹ̀kọ́ àti ìdarí eré tí a sábà lò. Àlàyé pàtó eré àti fídíò wà ní èdè ìpilẹ̀ṣẹ̀ wọn.',
  'Play. Think.':'Ṣeré. Ronú.','Build your edge.':'Mú ọgbọ́n rẹ dàgbà.',
  'A game can be a laboratory. Balance a ship, commission a circuit, plan your next move or explore a story. Learn by trying—and see the result.':'Lo eré gẹ́gẹ́ bí yàrá ìdánwò. Ṣètò ọkọ̀, ṣàyẹ̀wò ẹ̀rọ, kí o sì rí àbájáde.',
  'Enter the Studio':'Wọ Studio','Browse games':'Wo àwọn eré','Play in your browser':'Ṣeré nínú ẹ̀rọ aṣàwákiri',
  'TRAJECTORY PREVIEW':'ÀWÒTẸ́LẸ̀ Ọ̀NÀ ÌFÒ','Vertical speed':'Iyára sókè','Pause animation':'Dá àwòrán dúró',
  'Ideal ground-level launch · horizontal speed 12 m/s · gravity 9.81 m/s² · no air resistance':'Ìbẹ̀rẹ̀ ní ilẹ̀ · iyára pẹ̀tẹ́lẹ̀ 12 m/s · ìfà walẹ̀ 9.81 m/s² · kò sí ìdènà afẹ́fẹ́',
  'What happens under the hood?':'Kí ló ń ṣẹlẹ̀ nínú rẹ̀?','Weight changes the voyage':'Ìwọ̀n ẹrù ń yí ìrìnàjò padà',
  'A circuit responds immediately':'Ẹ̀rọ iná ń dáhùn lẹ́sẹ̀kẹsẹ̀','Read the field as you play':'Ṣàkíyèsí pápá bí o ṣe ń ṣeré',
  'Try cargo balance →':'Dán ìwọ̀ntúnwọ̀nsì ẹrù wò →','Try the circuit lab →':'Dán ẹ̀rọ iná wò →','Try projectile aiming →':'Dán ìfojúsùn ìbọn wò →',
  'The game library':'Àkójọ àwọn eré','Every title shows its current build format.':'Eré kọ̀ọ̀kan fi irú ẹ̀dà rẹ̀ hàn.',
  'All games':'Gbogbo eré','Engineering':'Ìmọ̀ ẹ̀rọ','Sport & racing':'Eré ìdárayá àti ìdíje','AI & strategy':'AI àti ọgbọ́n ètò','Mind games':'Eré ọgbọ́n','Trading':'Ìṣòwò','Bible stories':'Ìtàn Bíbélì',
  'Search games':'Wá eré','Search a title or skill…':'Wá orúkọ eré tàbí ọgbọ́n…','Browser game':'Eré aṣàwákiri','Setup required':'Ó nílò ètò ìbẹ̀rẹ̀','Play →':'Ṣeré →','Configure →':'Ṣètò →',
  'No games match. Try another title or select All games.':'Kò sí eré tó bá a mu. Wá orúkọ mìíràn tàbí yan Gbogbo eré.',
  'Company links':'Ìjápọ̀ ilé-iṣẹ́','Company and social links':'Ìjápọ̀ ilé-iṣẹ́ àti àjọlò','Contact':'Kàn sí wa','Website':'Ojúlé ayélujára',
  'Switch to light theme':'Yan àwọ̀ ìmọ́lẹ̀','Switch to dark theme':'Yan àwọ̀ òkùnkùn',
  'Help':'Ìrànlọ́wọ́','Close help':'Pa ìrànlọ́wọ́ dé','Close':'Pa á dé','Account':'Àkọọ́lẹ̀','Sign in':'Wọlé','Sign out':'Jáde','Email':'Ímeèlì','Email address':'Àdírẹ́sì ímeèlì','Password':'Ọ̀rọ̀ aṣínà','Continue':'Tẹ̀síwájú',
  'Open market':'Ṣí ọjà','Next day':'Ọjọ́ tó kàn','Trade shares':'Ra tàbí ta ìpín','Shares':'Àwọn ìpín','Buy':'Rà','Sell':'Tà','Close trade':'Pa ìṣòwò dé','Portfolio and market log':'Àkójọ ohun-ìní àti àkọsílẹ̀ ọjà','Close portfolio':'Pa àkójọ ohun-ìní dé','Market result':'Àbájáde ọjà','Trade again':'Ṣòwò lẹ́ẹ̀kan sí i',
  'Power on':'Tan iná','Power off':'Pa iná','Test':'Ṣàyẹ̀wò','Test circuit targets':'Ṣàyẹ̀wò ibi-afẹ́ ẹ̀rọ iná','Reset':'Bẹ̀rẹ̀ láti ìbẹ̀rẹ̀','Restart':'Tún bẹ̀rẹ̀','Retry':'Tún gbìyànjú','Next level →':'Ìpele tó kàn →',
  'Start race':'Bẹ̀rẹ̀ ìdíje','Pause race':'Dá ìdíje dúró','Resume race':'Tẹ̀síwájú ìdíje','Drive ½ second':'Wakọ̀ fún ìdajì ìṣẹ́jú-àáyá','Steering':'Ìdarí ọkọ̀','Throttle':'Ìdarí iyára','Quality':'Ìdára','Resolution':'Ìpele àwòrán',
  'Start':'Bẹ̀rẹ̀','Pause':'Sinmi','Resume':'Tẹ̀síwájú','Undo':'Yí ìgbésẹ̀ padà','Hint':'Ìtọ́nisọ́nà','New market':'Ọjà tuntun'
 })),
 pcm: new Map(Object.entries({
  'Interface language':'Language for controls','Theme':'Page colour','Game Bank menu':'Game Bank menu',
  'Explore':'Find out','Games':'Games dem','Lessons':'Learn am','Films':'Videos','About':'About us',
  'Open Studio':'Open di Studio','Back to game library':'Go back to game list','Library':'Game list',
  'Discover games':'Find games','How to play and learn':'How to play and learn am','Choose a game':'Pick one game',
  'Search controls and games':'Find controls and games','Find a current control or game':'Find control or game wey dey here','Studio search results':'Wetin Studio search find',
  'Navigation, lesson controls and common game controls are translated. Game-specific content and films retain their source language.':'Menu, lesson controls and common game controls get translation. Special game explanations and videos still dey their original language.',
  'Play. Think.':'Play. Reason am.','Build your edge.':'Make your skill grow.',
  'A game can be a laboratory. Balance a ship, commission a circuit, plan your next move or explore a story. Learn by trying—and see the result.':'Use game learn. Balance ship, test circuit, plan your move. Try am and see wetin happen.',
  'Enter the Studio':'Enter di Studio','Browse games':'Check games','Play in your browser':'Play for your browser',
  'TRAJECTORY PREVIEW':'SEE HOW DI OBJECT GO FLY','Vertical speed':'Speed wey go up','Pause animation':'Pause di movement',
  'Ideal ground-level launch · horizontal speed 12 m/s · gravity 9.81 m/s² · no air resistance':'Start for ground · horizontal speed 12 m/s · gravity 9.81 m/s² · no air resistance',
  'What happens under the hood?':'Wetin dey happen inside?','Weight changes the voyage':'Load weight dey change di journey',
  'A circuit responds immediately':'Circuit dey respond sharp sharp','Read the field as you play':'Watch di field as you play',
  'Try cargo balance →':'Try balance di load →','Try the circuit lab →':'Try di circuit lab →','Try projectile aiming →':'Try aim di shot →',
  'The game library':'Di game list','Every title shows its current build format.':'Each game show di format wey e get now.',
  'All games':'All di games','Engineering':'Engineering work','Sport & racing':'Sport and race','AI & strategy':'AI and game plan','Mind games':'Brain games','Trading':'Trading','Bible stories':'Bible stories dem',
  'Search games':'Find games','Search a title or skill…':'Find game name or skill…','Browser game':'Game for browser','Setup required':'You need set am up','Play →':'Play am →','Configure →':'Set am up →',
  'No games match. Try another title or select All games.':'No game match. Try another name or pick All di games.',
  'Company links':'Company links dem','Company and social links':'Company and social links dem','Contact':'Contact us','Website':'Website',
  'Switch to light theme':'Use light page colour','Switch to dark theme':'Use dark page colour',
  'Help':'Help me','Close help':'Close di help','Close':'Close am','Account':'Your account','Sign in':'Sign in','Sign out':'Sign out','Email':'Email','Email address':'Email address','Password':'Password','Continue':'Carry on',
  'Open market':'Open di market','Next day':'Next day','Trade shares':'Buy or sell shares','Shares':'Shares dem','Buy':'Buy am','Sell':'Sell am','Close trade':'Close di trade','Portfolio and market log':'Your holdings and market record','Close portfolio':'Close your holdings','Market result':'Market result','Trade again':'Trade again',
  'Power on':'Put power on','Power off':'Put power off','Test':'Test am','Test circuit targets':'Check di circuit targets','Reset':'Start am afresh','Restart':'Start again','Retry':'Try again','Next level →':'Next level →',
  'Start race':'Start di race','Pause race':'Pause di race','Resume race':'Continue di race','Drive ½ second':'Drive for half second','Steering':'Steer di car','Throttle':'Control di speed','Quality':'Picture quality','Resolution':'Picture size',
  'Start':'Start am','Pause':'Pause am','Resume':'Continue am','Undo':'Undo am','Hint':'Small clue','New market':'New market'
 }))
};
const reverse = new Map(Object.values(dictionaries).flatMap(map=>[...map].filter(([a,b])=>a!==b).map(([a,b])=>[b,a])));
const supportedLanguages=['en','de','yo','pcm'];
const flightLabels={en:['Flight:',' · Peak:'],de:['Flugzeit:',' · Scheitelhöhe:'],yo:['Ìfò:',' · Gíga:'],pcm:['Flight time:',' · Top height:']};
let current = 'en', nativeObserver;
try { const stored=localStorage.getItem('adigun.interface-language');if(supportedLanguages.includes(stored))current=stored; } catch { /* Visit preference still works. */ }
language.value = current;
function translated(value) {
  const trimmed=value.trim();
  let original=reverse.get(trimmed) || trimmed;
  for(const [flight,peak]of Object.values(flightLabels)){if(original.startsWith(flight))original='Flight:'+original.slice(flight.length);original=original.replace(peak,' · Peak:');}
  const selected=dictionaries[current];
  let changed=selected?.get(original) || original;
  if(original.startsWith('Flight:'))changed=original.replace('Flight:',flightLabels[current][0]).replace(' · Peak:',flightLabels[current][1]);
  return value.replace(trimmed,changed);
}
function text(node) {
  if (!node.parentElement || node.parentElement.closest('script,style,option,textarea,code,.gamesbank-bot,.product-account,.hb-brands')) return;
  const before=node.nodeValue, after=translated(before);
  if(before!==after) { node.nodeValue=after; node.parentElement.lang=current; }
}
function attributes(element) {
  if(element.nodeType!==1 || element.closest('.gamesbank-bot,.product-account,.hb-brands')) return;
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
  const documents=[doc];
  const native=doc.querySelector('#gamesbank-owner-native:not([hidden])');
  try {if(native?.contentDocument?.body)documents.push(native.contentDocument);}catch{}
  for(const currentDocument of documents){
    currentDocument.documentElement.dataset.hbTheme=document.documentElement.dataset.theme || 'dark';
    currentDocument.documentElement.lang=current;
    if(!currentDocument.querySelector('#hb-native-interface-theme')) {
      const css=currentDocument.createElement('link'),url=new URL('./native-interface.css',import.meta.url);
      url.search=new URL(import.meta.url).search;
      css.id='hb-native-interface-theme';css.rel='stylesheet';css.href=url.href;currentDocument.head.append(css);
    }
    localize(currentDocument.body);
    if(currentDocument!==doc&&!accountRealmObservers.has(currentDocument))accountRealmObservers.set(currentDocument,observe(currentDocument));
  }
}
const accountRealmObservers=new WeakMap();
addEventListener('message',event=>{if(event.origin===location.origin&&event.source===frame.contentWindow&&event.data?.type==='gamesbank:native-ready')applyNative();});
frame.addEventListener('load',()=> {
  nativeObserver?.disconnect();
  try { if(frame.getAttribute('src') && frame.contentDocument?.body) nativeObserver=observe(frame.contentDocument); } catch { /* Only this product's same-origin games are adapted. */ }
  applyNative();
});
language.addEventListener('change',()=> {
  current=supportedLanguages.includes(language.value)?language.value:'en';
  try { localStorage.setItem('adigun.interface-language',current); } catch { /* Visit preference still works. */ }
  localize(document.body); applyNative(); renderSearch();
});
new MutationObserver(applyNative).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
localize(document.body);observe(document);applyNative();
const label = (en,de,yo,pcm)=>({de,yo,pcm}[current] || en);
function controls() {
  try {
    return [...frame.contentDocument.querySelectorAll('button,input,select,a[href]')].filter(e=>e.isConnected && !e.disabled && !e.closest('[hidden],[inert]') && e.getClientRects().length && !['hidden','password'].includes(e.type)).map(element=>({element,name:element.getAttribute('aria-label') || element.getAttribute('title') || [...element.labels || []].map(x=>x.textContent.trim()).join(' ') || element.textContent.trim()})).filter(x=>x.name);
  } catch { return []; }
}
function renderSearch() {
  const query=search.value.trim().toLocaleLowerCase();
  results.replaceChildren();
  if(!query) return;
  const matches=controls().filter(x=>(x.name+' '+(reverse.get(x.name)||'')).toLocaleLowerCase().includes(query)).map(x=>({name:label('Focus control: ','Steuerelement fokussieren: ','Yan ìdarí: ','Go to control: ')+x.name,open:()=> {
    menu.open=false;
    requestAnimationFrame(()=> {if(x.element.isConnected){x.element.focus({preventScroll:true});x.element.scrollIntoView({block:'nearest',inline:'nearest'});}});
  }}));
  for(const option of picker.options) if((option.textContent+' '+option.value).toLocaleLowerCase().includes(query)) matches.push({name:label('Open game: ','Spiel öffnen: ','Ṣí eré: ','Open game: ')+option.textContent,open:()=> {picker.value=option.value;picker.dispatchEvent(new Event('change',{bubbles:true}));}});
  for(const match of matches.slice(0,12)) {
    const item=document.createElement('li'),button=document.createElement('button');button.type='button';button.textContent=match.name;button.addEventListener('click',match.open);item.append(button);results.append(item);
  }
  if(!matches.length) {const item=document.createElement('li');item.textContent=label('No current controls or games match.','Keine passenden Steuerelemente oder Spiele.','Kò sí ìdarí tàbí eré tó bá a mu.','No control or game match.');results.append(item);}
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
