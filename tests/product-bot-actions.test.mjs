import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {publicGames,planGameAction,activateGameControl,readGameHelp} from '../cloudflare/product-bot-actions.mjs';
const games=publicGames(JSON.parse(fs.readFileSync(new URL('../data/games.json',import.meta.url))));
test('game copilot uses existing catalogue titles, descriptions and routes',()=>{
 assert.equal(planGameAction('open World Football',games).game.id,'game11');
 assert.ok(planGameAction('find games engineering',games).games.some(game=>game.id==='game3'));
 assert.equal(planGameAction('open https://evil.example',games).games.length,0);
 assert.equal(publicGames({games:[{id:'bad',path:'../private/',title:'Bad'}]}).length,0);
 assert.equal(planGameAction('complete every level',games),null);
});
test('native controls run only on individually audited games and enabled buttons',()=>{
 let clicks=0;const button={tagName:'BUTTON',disabled:false,hidden:false,closest:()=>null,getAttribute:()=> 'Kick off',click:()=>clicks++,textContent:'Kick off'};
 const document={getElementById:id=>id==='start'?button:null};
 assert.equal(activateGameControl({gameId:'game11',operation:'start'},document).ok,true);assert.equal(clicks,1);
 button.disabled=true;assert.equal(activateGameControl({gameId:'game11',operation:'start'},document).ok,false);assert.equal(clicks,1);
 assert.equal(activateGameControl({gameId:'game22',operation:'start'},document).ok,false);
});
test('local controls guidance uses actual game data and does not invent progress',()=>{
 const doc={getElementById:id=>id==='view-help'?{textContent:'Tap a resistor to connect its lead.'}:null};
 const text=readGameHelp(games.find(game=>game.id==='game3'),doc);assert.match(text,/ELECTRONICER/);assert.match(text,/Tap a resistor/);assert.match(text,/does not play or complete/);
});
test('help commands take precedence over a game title and public summaries omit operational metadata',()=>{
 assert.equal(planGameAction('open help',games,'game11').type,'help');
 const [game]=publicGames({games:[{id:'game99',title:'Example',path:'game99/',description:'Test',controls:['Mouse'],deployment:{private:'ignore'},testing:'internal'}]});
 assert.deepEqual(Object.keys(game).sort(),['controls','description','division','genre','id','path','title']);
});


test('native copilot actions cannot bypass a locked Studio',()=>{
 let clicks=0;
 const button={tagName:'BUTTON',disabled:false,hidden:false,closest:selector=>selector==='[inert]'?{}:null,getAttribute:()=> 'Restart',click:()=>clicks++,textContent:'Restart'};
 const result=activateGameControl({gameId:'game3',operation:'restart'},{getElementById:()=>button});
 assert.equal(result.ok,false);assert.match(result.text,/locked/);assert.equal(clicks,0);
});
