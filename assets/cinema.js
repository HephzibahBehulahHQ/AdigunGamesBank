// Product-owned presentation around the existing catalogue and native Arena.
// Game engines, saves, account grants and BOT handlers are not replaced.
const overview=document.querySelector('#overview'),nativeMain=overview.querySelector('main');
const strings={
 en:['Open Studio','Flight laboratory','Game library','Films','Pause background','Play background','Settings','About and credits','Close','Film','Language','Theme','Fullscreen','Sound','Game-specific content and films retain their source language.','About this laboratory','Film unavailable. Choose another scene.'],
 de:['Studio öffnen','Fluglabor','Spielebibliothek','Filme','Hintergrund pausieren','Hintergrund abspielen','Einstellungen','Über uns und Quellen','Schließen','Film','Sprache','Design','Vollbild','Ton','Spielspezifische Inhalte und Filme behalten ihre Ausgangssprache.','Über dieses Labor','Film nicht verfügbar. Wähle eine andere Szene.'],
 yo:['Ṣí Studio','Yàrá ìdánwò ìfò','Àkójọ àwọn eré','Àwọn fídíò','Dá fídíò abẹ́lẹ̀ dúró','Mu fídíò abẹ́lẹ̀ ṣiṣẹ́','Ètò','Nípa wa àti àwọn orísun','Pa á dé','Fídíò','Èdè','Àwọ̀ ojú-ìwé','Ìbòjú kíkún','Ohùn','Àlàyé pàtó eré àti fídíò wà ní èdè ìpilẹ̀ṣẹ̀ wọn.','Nípa yàrá ìdánwò yìí','Fídíò kò sí. Yan òmíràn.'],
 pcm:['Open di Studio','Flight lab','Game list','Videos','Pause background','Play background','Settings','About and credits','Close','Video','Language','Page colour','Full screen','Sound','Special game explanations and videos still dey their original language.','About dis lab','Video no dey available. Pick another one.']
};
const paths={entry:'M7 17 17 7M7 7h10v10',book:'M4 5h6l2 2 2-2h6v14h-6l-2 2-2-2H4zM12 7v14',grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',film:'M4 4h16v16H4zM4 9h16M9 4v5M15 4v5',pause:'M8 5v14M16 5v14',play:'M8 4l12 8-12 8z',settings:'M4 7h16M4 17h16M9 3v8M15 13v8',close:'M6 6l12 12M18 6 6 18',info:'M12 11v7M12 6v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0'};
const svg=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
let locale=document.querySelector('#interface-language').value||'en';
const labels=[];
function label(e,index){labels.push([e,index]);return e;}
function icon(name,index,action){const b=label(make('button','cinema-icon'),index);b.type='button';b.innerHTML=svg(name);b.addEventListener('click',action);return b;}
const shell=make('section','cinema-home'),video=make('video','cinema-movie'),shade=make('div','cinema-shade'),main=make('main','cinema-title'),enter=label(make('a','cinema-entry'),0),dock=make('nav','cinema-dock'),mediaStatus=make('p','cinema-media-status');
shell.id='cinemaHome';main.id='cinema-main';main.tabIndex=-1;video.muted=true;video.loop=true;video.playsInline=true;video.preload='metadata';video.setAttribute('aria-hidden','true');mediaStatus.setAttribute('role','status');mediaStatus.hidden=true;
enter.href='#studio';enter.append(make('h1','', 'Adigun Game Bank'));const diagonal=make('span','cinema-entry-arrow');diagonal.innerHTML=svg('entry');enter.append(diagonal);main.append(enter);shell.append(video,shade,main,dock,mediaStatus);overview.prepend(shell);
dock.setAttribute('aria-label','Cinematic controls');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let intent=!reduced.matches,sceneId='electronicer';
try{intent=localStorage.getItem('gamesbank-cinema-motion')==='pause'?false:localStorage.getItem('gamesbank-cinema-motion')==='play'?true:!reduced.matches;sceneId=localStorage.getItem('gamesbank-cinema-scene')||sceneId;}catch{}
// Existing original films stay selectable, with their native controls/captions
// still available in the Films dialog. A reviewed sports scene is additive.
const scenes=[
 {id:'electronicer',name:'Electronicer · native commissioning',mp4:'assets/films/electronicer-commissioning-048ad6d3a38d.mp4',poster:'assets/films/electronicer-commissioning-c7c4e51e540e.jpg'},
 {id:'market',name:'Market Duel · native fictional market',mp4:'assets/films/market-duel-session-0f6ce79be533.mp4',poster:'assets/films/market-duel-session-36f73fb9b6c8.jpg'}
];
if(!scenes.some(s=>s.id===sceneId))sceneId=scenes[0].id;
const dialogs=new Map();let synchronizing=false;
function dialog(id,index,sections=[]){const d=make('dialog','cinema-dialog'),head=make('header','cinema-dialog-head'),title=label(make('h2'),index);d.id=id;title.id=id+'Title';d.setAttribute('aria-labelledby',title.id);head.append(title,icon('close',8,()=>d.close()));d.append(head);for(const section of sections){section.hidden=false;d.append(section);}overview.append(d);d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();d.close();}},true);d.addEventListener('click',e=>{if(e.target===d)d.close();});d.addEventListener('close',()=>{if(!synchronizing&&!overview.hidden&&/^#(?:library|learning|films|project)$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);});return d;}
const home=document.querySelector('#home'),learning=document.querySelector('#learning'),intro=home.querySelector('.hero-copy'),explanation=make('details','cinema-lab-explanation'),summary=label(make('summary'),15);explanation.append(summary,intro);home.prepend(explanation);
const lesson=dialog('cinemaLesson',1,[home,learning]),library=dialog('cinemaLibrary',2,[document.querySelector('#library')]),films=dialog('cinemaFilms',3,[document.querySelector('#films')]),about=dialog('cinemaAbout',7,[document.querySelector('#project')]),settings=dialog('cinemaSettings',6);
dialogs.set('learning',lesson);dialogs.set('library',library);dialogs.set('films',films);dialogs.set('project',about);
function open(d){for(const other of overview.querySelectorAll('.cinema-dialog[open]'))if(other!==d){synchronizing=true;other.close();synchronizing=false;}if(!d.open)d.showModal();if(d===library)document.querySelector('#search').focus();if(d===lesson)document.querySelector('#flight-speed').dispatchEvent(new Event('input'));}
const languageLabel=make('label'),languageName=label(make('span'),10),language=make('select'),sceneLabel=make('label'),sceneName=label(make('span'),9),scene=make('select');language.id='cinemaLanguage';scene.id='cinemaScene';
for(const[value,name]of[['en','English'],['de','Deutsch'],['yo','Yorùbá'],['pcm','Nigerian Pidgin']]){const o=make('option','',name);o.value=value;language.append(o);}languageLabel.append(languageName,language);
for(const item of scenes){const o=make('option','',item.name);o.value=item.id;scene.append(o);}sceneLabel.append(sceneName,scene);
const theme=label(make('button','cinema-action'),11),fullscreen=label(make('button','cinema-action'),12),sound=label(make('button','cinema-action'),13),coverage=label(make('p','cinema-coverage'),14);for(const b of[theme,fullscreen,sound])b.type='button';
settings.append(sceneLabel,languageLabel,theme,fullscreen,sound,coverage);
theme.onclick=()=>document.querySelector('#theme').click();language.onchange=()=>{const original=document.querySelector('#interface-language');original.value=language.value;original.dispatchEvent(new Event('change',{bubbles:true}));updateLabels();};
fullscreen.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();}catch{fullscreen.setAttribute('aria-disabled','true');}};
sound.onclick=()=>{video.muted=!video.muted;sound.setAttribute('aria-pressed',String(!video.muted));};sound.setAttribute('aria-pressed','false');
const provenance=make('a','cinema-provenance','Original product film provenance');provenance.href='./assets/films/manifest.json';provenance.target='_blank';about.append(provenance);
const play=icon('pause',4,()=>{intent=video.paused;try{localStorage.setItem('gamesbank-cinema-motion',intent?'play':'pause');}catch{}if(intent)void video.play().catch(()=>{});else video.pause();updatePlay();});
dock.append(icon('book',1,()=>open(lesson)),icon('film',3,()=>open(films)),icon('search',2,()=>open(library)),play,icon('grid',2,()=>open(library)),icon('settings',6,()=>open(settings)),icon('info',7,()=>open(about)));
function updatePlay(){const index=video.paused?5:4;play.innerHTML=svg(video.paused?'play':'pause');play.setAttribute('aria-label',strings[locale][index]);play.title=strings[locale][index];play.setAttribute('aria-pressed',String(!video.paused));}
function updateLabels(){locale=document.querySelector('#interface-language').value;locale=strings[locale]?locale:'en';language.value=locale;for(const[e,index]of labels){if(e.matches('button.cinema-icon,a.cinema-entry')){e.setAttribute('aria-label',strings[locale][index]);e.title=strings[locale][index];}else e.textContent=strings[locale][index];}updatePlay();}
function setScene(){const selected=scenes.find(s=>s.id===sceneId);video.poster=selected.poster;const sources=[];for(const[type,path]of[['video/webm',selected.webm],['video/mp4',selected.mp4]])if(path){const source=make('source');source.type=type;source.src=path;sources.push(source);}video.replaceChildren(...sources);video.dataset.scene=sceneId;video.load();scene.value=sceneId;mediaStatus.hidden=true;if(intent&&!overview.hidden)void video.play().catch(()=>{});}
scene.onchange=()=>{sceneId=scene.value;try{localStorage.setItem('gamesbank-cinema-scene',sceneId);}catch{}setScene();};
video.addEventListener('error',()=>{mediaStatus.textContent=strings[locale][16];mediaStatus.hidden=false;});video.addEventListener('play',updatePlay);video.addEventListener('pause',updatePlay);reduced.addEventListener('change',e=>{if(e.matches){intent=false;video.pause();}});
document.querySelector('#interface-language').addEventListener('change',updateLabels);
const account=document.querySelector('[data-account-menu]'),accountPlaceholder=document.createComment('Original account menu position');account.before(accountPlaceholder);
const accountHost=make('div','cinema-account');settings.append(accountHost);
const socialNav=document.querySelector('.company-links nav'),socialPlaceholder=document.createComment('Original company links position');socialNav.before(socialPlaceholder);socialNav.classList.add('cinema-footer-links');
function synchronize(){const active=!overview.hidden;document.body.classList.toggle('cinema-active',active);if(active){accountHost.append(account);document.querySelector('.hb-footer').append(socialNav);const destination=dialogs.get(location.hash.slice(1));if(destination)open(destination);else{for(const d of dialogs.values())if(d.open){synchronizing=true;d.close();synchronizing=false;}}if(intent)void video.play().catch(()=>{});}else{accountPlaceholder.after(account);socialPlaceholder.after(socialNav);synchronizing=true;for(const d of overview.querySelectorAll('.cinema-dialog[open]'))d.close();synchronizing=false;video.pause();}updatePlay();}
// Optional corporate navigation; no application code/data is fetched there.
const brandPaths=['elektroniker','trading','ai','evangelist','politics'];for(const nav of document.querySelectorAll('.hb-brands'))[...nav.querySelectorAll('a')].forEach((a,i)=>{a.href='https://hephzibahbehulah.com/brands/'+brandPaths[i];a.target='_blank';a.rel='noreferrer';});
const socials=['i','@','⌂','GH','f','𝕏','IG','♪','in'];document.querySelectorAll('.company-links nav a').forEach((a,i)=>{a.title=a.textContent;a.setAttribute('aria-label',a.textContent);a.append(make('span','cinema-social-icon',socials[i]));for(const node of [...a.childNodes])if(node.nodeType===Node.TEXT_NODE){const text=make('span','cinema-social-name',node.textContent);node.replaceWith(text);}});
const skip=document.querySelector('.skip');skip.onclick=e=>{if(!document.body.classList.contains('cinema-active'))return;e.preventDefault();open(library);};
addEventListener('hashchange',synchronize);addEventListener('popstate',synchronize);new MutationObserver(synchronize).observe(overview,{attributes:true,attributeFilter:['hidden']});
updateLabels();setScene();synchronize();
