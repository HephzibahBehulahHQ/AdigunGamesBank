import { THREE, createStage, fitStudioCamera } from '../shared/three-stage.js';
import { campaign, validCampaignSave } from '../shared/progression.js';
import { createMatch, startMatch, stepMatch, pauseMatch, resumeMatch, selectPlayer, queueSubstitution, cancelSubstitutions } from './engine.js';
import { buildFootballScene } from './scene.js';

const $ = id => document.getElementById(id);
const canvas = $('pitch'), held = new Set();
const campaignIds = { club: 'football', international: 'football-international' };
const saves = { club: campaign(campaignIds.club), international: campaign(campaignIds.international) };
const initialRoute = new URL(location.href);
const requested16K = initialRoute.searchParams.get('render') === '16k';
const competition = initialRoute.searchParams.get('fixture') === 'international' ? 'international' : 'club';
let save = saves[competition];
const requestedLevel = Number(initialRoute.searchParams.get('level'));
const initialLevel = Number.isInteger(requestedLevel) && requestedLevel >= 1 && requestedLevel <= save.unlocked ? requestedLevel : save.unlocked;
let match = createMatch(initialLevel, competition), queued = {}, touchSprint = false, lastTime = null, lastUI = -1, lastTactical = -1, lastEvent = -1, lastRoster = -1, recorded = false;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let lastStillFrame = '';
const stage = createStage({canvas,qualitySelect:$('quality'),status:$('render-status'),position:[0,58,65],target:[0,0,0],matchViewport:true,start16K:requested16K,onResize:() => { lastStillFrame = ''; }});
const renderMode = $('render-mode');
renderMode.textContent = requested16K ? 'Return to standard rendering' : 'Try native 16K';
const visual = buildFootballScene(stage), raycaster = new THREE.Raycaster();
const cameraView = $('match-camera');
let activeCamera = 'wide', cameraX = 0, cameraZ = 0, playerCameraScale = 1;
canvas.dataset.camera = activeCamera;
const activePhases = ['live','goal','restart'];
const actionButtons = ['pass','shoot','switch','tackle','sprint','up','down','left','right'];

function clearInput() { held.clear(); queued = {}; touchSprint = false; $('sprint').setAttribute('aria-pressed','false'); }
function focusPitch() { if (!$('studio-help').open) canvas.focus({preventScroll:true}); }
function paintPitch(seconds) {
  const camera = stage.camera;
  const selectedView = cameraView.value;
  const view = !reducedMotion.matches && (selectedView === 'broadcast' || selectedView === 'player')
    ? selectedView : 'wide';
  if (view !== 'wide') {
    const player = match.players.find(candidate => candidate.id === match.controlledId) ?? match.ball;
    const playerView = view === 'player';
    const ballWeight = playerView ? .42 : .66;
    const limitX = playerView ? 49 : 39, limitZ = playerView ? 30 : 23;
    const x = THREE.MathUtils.clamp(THREE.MathUtils.lerp(player.x, match.ball.x, ballWeight), -limitX, limitX);
    const z = THREE.MathUtils.clamp(THREE.MathUtils.lerp(player.y, match.ball.y, ballWeight), -limitZ, limitZ);
    const blend = activeCamera === view && seconds !== undefined ? 1 - Math.exp(-5 * seconds) : 1;
    cameraX += (x - cameraX) * blend;
    cameraZ += (z - cameraZ) * blend;
    if (playerView) {
      const separation = Math.hypot(player.x - match.ball.x, player.y - match.ball.y);
      const scale = THREE.MathUtils.clamp(1 + (separation - 9) / 17, 1, 3);
      playerCameraScale += (scale - playerCameraScale) * blend;
      camera.position.set(cameraX, 9 * playerCameraScale, cameraZ + 16 * playerCameraScale);
      camera.lookAt(cameraX, .85, cameraZ);
    } else {
      camera.position.set(cameraX, 20, cameraZ + 28);
      camera.lookAt(cameraX, .4, cameraZ);
    }
  } else if (activeCamera !== view) {
    camera.position.set(0, 58, 65);
    camera.lookAt(0, 0, 0);
  }
  if (activeCamera !== view) canvas.dataset.camera = view;
  activeCamera = view;
  fitStudioCamera(camera, canvas);
  stage.render();
}
let noticeTimer;
function message(text) {
  const notice = $('message');
  if (notice.textContent === text) return;
  clearTimeout(noticeTimer);
  notice.textContent = text;
  notice.classList.toggle('sr-only', !text);
  if (text) noticeTimer = setTimeout(() => notice.classList.add('sr-only'), 3400);
}
function progressSaved() {
  try {
    const id = campaignIds[match.config.competition];
    const stored = JSON.parse(globalThis.localStorage.getItem(`adigun.campaign.v1.${id}`) || 'null');
    return validCampaignSave(stored) && stored.completed >= save.completed;
  } catch { return false; }
}
function saveFeedback() {
  return progressSaved() ? 'Campaign progress is saved on this device.' : 'Progress is available for this session only. Browser storage could not save it; keep this page open.';
}
function brief() {
  $('level').max = String(save.unlocked); $('level').value = String(match.config.level);
  $('campaign-status').textContent = (save.mastered ? 'Campaign complete · all levels replayable.' : `Level ${save.unlocked.toLocaleString()} unlocked · ${save.completed.toLocaleString()} cleared.`) + (save.completed > 0 ? ` ${saveFeedback()}` : ' Completed levels save here when browser storage is available.');
  $('tier').textContent = match.config.tier; $('difficulty-readout').textContent = match.config.tier;
  $('level-readout').textContent = `${match.config.level.toLocaleString()} / 10,000`;
  $('duration-readout').textContent = `${match.config.matchSeconds} seconds`;
  $('opponent').textContent = match.config.opponent;
  $('home-team').textContent = match.config.home;
  $('competition').value = match.config.competition;
  $('objective-heading').textContent = match.config.winMargin === 1 ? 'Win the match.' : `Win by ${match.config.winMargin} goals.`;
  $('objective').textContent = `At full time, score at least ${match.config.requiredGoals} ${match.config.requiredGoals===1?'goal':'goals'} and lead by ${match.config.winMargin} or more. Opponent pressure and decision speed increase through the campaign.`;
  updateRoster();
}
function playerLabel(p) {
  return `#${p.number} · ${p.keeper?'Goalkeeper':p.slot<=5?'Defender':p.slot<=8?'Midfielder':'Forward'}${p.yellowCards?' · yellow card':''}`;
}
function options(id, players, label) {
  const previous = $(id).value;
  $(id).replaceChildren(...players.map(p=>{
    const option=document.createElement('option');option.value=p.id;option.textContent=label(p);return option;
  }));
  $(id).value = players.some(p=>p.id===previous) ? previous : players[0]?.id || '';
}
function updateReserves() {
  const outgoing = match.players.find(p=>p.id===$('sub-out').value);
  options('sub-in', match.bench[0].filter(p=>!p.used && p.keeper===outgoing?.keeper), p=>`#${p.number} · ${p.keeper?'Reserve goalkeeper':'Reserve outfield player'}`);
}
function updateRoster() {
  lastRoster = match.rosterVersion;
  const home = match.players.filter(p=>p.team===0 && p.active && !p.redCard);
  options('player-select', home, playerLabel);
  options('sub-out', home, playerLabel); updateReserves();
  const discipline = match.players.filter(p=>p.yellowCards || p.redCard).map(p=>`${p.team===0?'Adigun':'Opponent'} #${p.number}: ${p.redCard?'sent off':`${p.yellowCards} yellow card`}`);
  $('team-sheet').textContent = `${home.length} Adigun players and ${match.players.filter(p=>p.team===1&&p.active&&!p.redCard).length} opponents on the pitch. ${discipline.join('; ') || 'No cards issued.'}`;
}
function updateUI(force = false) {
  const whole = Math.floor(match.elapsed), controlled = match.players.find(p=>p.id===match.controlledId);
  if (match.eventNumber !== lastEvent) { message(match.event); lastEvent = match.eventNumber; }
  if (match.rosterVersion !== lastRoster) { updateRoster(); force = true; }
  if(force || match.elapsed-lastTactical>=0.2 || lastTactical<0) {
    lastTactical=match.elapsed;
    $('player-x').textContent=controlled.x.toFixed(1);$('player-y').textContent=controlled.y.toFixed(1);
    $('ball-x').textContent=match.ball.x.toFixed(1);$('ball-y').textContent=match.ball.y.toFixed(1);
  }
  if (!force && whole === lastUI) return;
  lastUI=whole;
  $('home-score').textContent=String(match.score[0]);$('away-score').textContent=String(match.score[1]);
  const remaining=Math.max(0,Math.ceil(match.config.matchSeconds-match.elapsed));
  $('clock').textContent=`${Math.floor(remaining/60).toString().padStart(2,'0')}:${(remaining%60).toString().padStart(2,'0')}`;
  $('clock').setAttribute('aria-label',`${remaining} seconds remaining`);
  $('controlled').textContent=`#${controlled.number}`;$('player-select').value=controlled.id;
  $('stamina').textContent=`${Math.round(controlled.stamina*100)}%`;
  const owner=match.players.find(p=>p.id===match.ball.owner);
  $('possession').textContent=owner?(owner.team===0?match.config.home:match.config.opponent):'Loose ball';
  const zone=controlled.x < -18?'defensive third':controlled.x > 18?'attacking third':'midfield';
  const flank=controlled.y < -12?'far wing':controlled.y > 12?'near wing':'centre';
  $('situation').textContent=match.restartKick ? `${match.restartKick.type}: ${match.restartKick.team===0?'your':'opponent'} #${owner.number} takes the restart. ${match.restartKick.type==='Penalty'?'Use J/K/L to aim and Space to shoot.':match.restartKick.type==='Throw-in'?'Press P to throw.':'Press P to pass or Space to shoot.'} Your team restarts automatically after four idle seconds.` : `You control #${controlled.number} in the ${flank}, ${zone}. ${owner?`${owner.team===0?'Adigun':'Opponent'} #${owner.number} has the ball.`:'The ball is free.'}`;
  for(const stat of ['shots','passes','saves','offsides','fouls','yellows','reds','substitutions']) { $(`home-${stat}`).textContent=String(match.stats[stat][0]);$(`away-${stat}`).textContent=String(match.stats[stat][1]); }
  const playing=activePhases.includes(match.phase), paused=match.phase==='paused', finished=match.phase==='fulltime';
  $('start').disabled=$('start').hidden=match.phase!=='ready';$('pause').disabled=!playing&&!paused;$('pause').textContent=paused?'▶':'Ⅱ';
  $('pause').setAttribute('aria-label',paused?'Resume · Esc':'Pause · Esc');
  $('football-directions').hidden=!playing;
  $('football-ball-controls').hidden=!playing;
  $('load-level').disabled=playing;$('level').disabled=playing;
  $('competition').disabled=playing||paused;
  renderMode.disabled=playing||paused;
  actionButtons.forEach(id=>$(id).disabled=match.phase!=='live');
  if(match.restartKick) {
    ['switch','tackle','sprint','up','down','left','right'].forEach(id=>$(id).disabled=true);
    if(match.restartKick.team===1) { $('pass').disabled=true; $('shoot').disabled=true; }
    if(match.restartKick.type==='Penalty') $('pass').disabled=true;
    if(match.restartKick.type==='Throw-in') $('shoot').disabled=true;
  }
  $('player-select').disabled=finished || !!match.restartKick;
  $('sub-out').disabled=$('sub-in').disabled=match.phase==='ready'||finished;
  $('queue-sub').disabled=match.phase==='ready'||finished||match.substitutions.used[0]>=5;
  $('cancel-subs').disabled=!match.substitutions.queued.some(q=>q.team===0);
  const waiting=match.substitutions.queued.filter(q=>q.team===0).map(q=>`#${match.players.find(p=>p.id===q.outgoingId)?.number} off / #${match.bench[0].find(p=>p.id===q.incomingId)?.number} on`);
  $('sub-status').textContent=`${match.substitutions.used[0]} of 5 substitutions; ${match.substitutions.windows[0]} of 3 opportunities used. ${waiting.length?`Queued for the next stoppage: ${waiting.join('; ')}.`:'No substitution queued.'}`;
  $('match-overlay').hidden=playing;
  if (paused) { $('overlay-title').textContent='Match paused';$('overlay-copy').textContent='Press Resume or Escape when you are ready.'; }
  if (match.phase==='ready') { $('overlay-title').textContent='Your match starts here.';$('overlay-copy').textContent='You attack right. Press Kick off, then build your first chance.'; }
  if (finished) {
    if(!recorded) { if(match.qualified) save.complete(match.config.level);recorded=true;brief();$('player-select').value=match.controlledId; }
    $('overlay-title').textContent=match.endReason?'Match abandoned':match.qualified?'Objective achieved':match.winner==='draw'?'Full time · Draw':match.winner==='home'?'Win · Target not met':'Full time · Defeat';
    $('overlay-copy').textContent=match.endReason || `${match.config.home} ${match.score[0]} – ${match.score[1]} ${match.config.opponent}. ${match.qualified?saveFeedback():'Restart to try this level again.'}`;
  }
  $('next').hidden=!(finished&&match.qualified&&match.config.level<10000&&save.unlocked>match.config.level);
}
function reset(level=match.config.level, competition=match.config.competition) {
  clearInput();
  match=createMatch(level,competition);
  lastTime=null;lastUI=-1;lastTactical=-1;lastEvent=-1;lastRoster=-1;recorded=false;
  lastStillFrame = '';
  $('sub-feedback').textContent='';
  brief();
  updateUI(true);
}
function kickOff() { if(startMatch(match)) { lastTime=null;updateUI(true);focusPitch(); } }
function togglePause() {
  if(match.phase==='paused') resumeMatch(match);else pauseMatch(match);
  clearInput();lastTime=null;updateUI(true);focusPitch();
}
$('start').addEventListener('click',kickOff);
$('help-open').addEventListener('click',()=>{
  if (activePhases.includes(match.phase)) togglePause();
  $('studio-help').showModal();
});
$('pause').addEventListener('click',togglePause);
$('restart').addEventListener('click',()=>{reset();focusPitch();});
$('next').addEventListener('click',()=>{reset(Math.min(save.unlocked,match.config.level+1));focusPitch();});
$('competition').addEventListener('change',event=>{
  if (event.target.disabled) return;
  const competition = event.target.value === 'international' ? 'international' : 'club';
  save = saves[competition];
  reset(save.unlocked, competition);
});
renderMode.addEventListener('click', () => {
  if (renderMode.disabled) return;
  const url = new URL(location.href);
  if (requested16K) url.searchParams.delete('render');
  else url.searchParams.set('render', '16k');
  url.searchParams.set('fixture', match.config.competition);
  url.searchParams.set('level', match.config.level);
  location.replace(url);
});
$('load-level').addEventListener('click',()=>{
  const level=Number($('level').value);
  if(!Number.isInteger(level)||level<1||level>save.unlocked) { message(`Choose an unlocked level between 1 and ${save.unlocked}.`);return; }
  reset(level);
});
$('player-select').addEventListener('change',()=>{selectPlayer(match,$('player-select').value);updateUI(true);focusPitch();});
$('sub-out').addEventListener('change',updateReserves);
$('queue-sub').addEventListener('click',()=>{
  const result=queueSubstitution(match,$('sub-out').value,$('sub-in').value);
  $('sub-feedback').textContent=result.reason;updateUI(true);
});
$('cancel-subs').addEventListener('click',()=>{cancelSubstitutions(match);$('sub-feedback').textContent='Queued substitutions cancelled.';updateUI(true);});
for(const action of ['pass','shoot','switch','tackle']) $(action).addEventListener('click',()=>{if(match.phase==='live'){queued[action]=true;focusPitch();}});
$('sprint').addEventListener('click',()=>{touchSprint=!touchSprint;$('sprint').setAttribute('aria-pressed',String(touchSprint));focusPitch();});
for(const [id,key] of [['up','w'],['down','s'],['left','a'],['right','d']]) {
  const button=$(id);
  button.addEventListener('pointerdown',event=>{if(match.phase!=='live')return;event.preventDefault();button.setPointerCapture(event.pointerId);held.add(key);focusPitch();});
  for(const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event,()=>held.delete(key));
}
const moveKeys=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','shift']);
canvas.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();
  if(moveKeys.has(key)){event.preventDefault();held.add(key);return;}
  if([' ','p','q','e','escape','r','j','k','l','enter'].includes(key)) event.preventDefault();
  if(event.repeat)return;
  if(key==='escape'){togglePause();return;}
  if(key==='r'){reset();return;}
  if(key==='enter'&&match.phase==='ready'){kickOff();return;}
  if(['j','k','l'].includes(key)) $('aim').value=String({j:-1,k:0,l:1}[key]);
  if(match.phase!=='live')return;
  const action={' ':'shoot',p:'pass',q:'switch',e:'tackle'}[key];
  if(action)queued[action]=true;
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
function backgroundPause() { if(activePhases.includes(match.phase)){pauseMatch(match);message('Match paused while this tab is inactive.');}clearInput();lastTime=null;updateUI(true); }
window.addEventListener('blur',backgroundPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundPause();});
canvas.addEventListener('stage-lost',()=>{pauseMatch(match);clearInput();updateUI(true);message('Graphics connection lost. Reload the page to resume from your saved campaign level.');});
canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  focusPitch();
  const rect=canvas.getBoundingClientRect();
  const point=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(point,stage.camera);
  const hit=raycaster.intersectObjects(visual.playerRoots.filter(root=>root.visible),true).find(hit=>{
    let object=hit.object;while(object&&!object.userData.playerId)object=object.parent;
    return object?.userData.playerId?.startsWith('h');
  });
  if(hit){let object=hit.object;while(object&&!object.userData.playerId)object=object.parent;selectPlayer(match,object.userData.playerId);updateUI(true);}
});
function frame(time) {
  const seconds=lastTime===null?0:Math.min(0.25,(time-lastTime)/1000);lastTime=time;
  const down=key=>held.has(key);
  const before=match.phase;
  stepMatch(match,{
    x:Number(down('d')||down('arrowright'))-Number(down('a')||down('arrowleft')),
    y:Number(down('s')||down('arrowdown'))-Number(down('w')||down('arrowup')),
    sprint:touchSprint||down('shift'),aim:Number($('aim').value),...queued
  },seconds);
  if(seconds>0)queued={};
  const playing = activePhases.includes(match.phase);
  const stillFrame = playing ? '' : [
    match.phase, match.controlledId, cameraView.value, reducedMotion.matches,
    canvas.clientWidth, canvas.clientHeight
  ].join(':');
  if (playing || stillFrame !== lastStillFrame) {
    visual.update(match, playing ? seconds : 0, reducedMotion.matches);
    paintPitch(playing ? seconds : undefined);
    lastStillFrame = stillFrame;
  }
  updateUI(before!==match.phase);
  requestAnimationFrame(frame);
}
brief();
updateUI(true);
requestAnimationFrame(frame);
window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  visual.dispose();
  stage.dispose();
});
