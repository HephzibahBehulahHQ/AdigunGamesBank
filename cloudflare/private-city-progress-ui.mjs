// Dormant product-owned UI. Nothing in production imports or installs it.
// A reviewed host must supply canonical account invalidation, verified identity,
// the real client and City native controller. Missing activation stays inert.
import {cityProgressDictionary} from './city-progress-i18n.mjs';
export function mountPrivateCityProgressUI({enabled=false,trigger,client,identity,native,subscribeInvalidation,signOut,document=globalThis.document,locale=()=>document.documentElement.lang}){
 if(enabled!==true)return Object.freeze({dispose(){}});
 if(typeof subscribeInvalidation!=='function'||typeof signOut!=='function')throw Error('private-progress-unavailable');
 const text=()=>cityProgressDictionary(locale()),make=(tag,content)=>{const el=document.createElement(tag);if(content!==undefined)el.textContent=content;return el;};
 const dialog=make('dialog');dialog.className='product-account city-progress';dialog.setAttribute('aria-labelledby','city-profile-title');
 const header=make('header'),title=make('h2'),close=make('button');title.id='city-profile-title';close.type='button';header.append(title,close);
 const signout=make('button');signout.type='button';
 const status=make('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const profile=make('form'),emailLabel=make('span'),email=make('p'),nameLabel=make('label'),name=make('input'),profileSave=make('button');name.name='displayName';name.autocomplete='nickname';name.maxLength=160;nameLabel.append(name);profileSave.type='submit';profile.append(emailLabel,email,nameLabel,profileSave);
 const projects=make('section'),heading=make('h3'),description=make('p'),saveForm=make('form'),saveLabel=make('label'),saveName=make('input'),save=make('button'),fresh=make('button'),refresh=make('button'),retry=make('button'),back=make('button');saveName.name='citySaveName';saveName.maxLength=240;saveLabel.append(saveName);save.type='submit';fresh.type=refresh.type=retry.type=back.type='button';
 const list=make('ul');list.setAttribute('aria-label','Adigun City');saveForm.append(saveLabel,save,fresh);projects.append(heading,description,saveForm,refresh,list,back);dialog.append(header,status,profile,projects,retry,signout);document.body.append(dialog);
 let scope=0,profileData=null,active=null,rename=null,pending=null,busy=false,openedNative=null;
 const controllers=new Set();
 function current(){const state=identity();return state?.step==='signed-in'&&state.remainingMs>0?state:null;}
 function lock(value){busy=value;for(const button of dialog.querySelectorAll('button'))if(button!==close&&button!==signout)button.disabled=value||button.dataset.unavailable==='true'||(!!pending&&button!==retry&&button!==refresh);name.disabled=value||!!pending;saveName.disabled=value||!!pending;dialog.setAttribute('aria-busy',String(value));}
 function message(key){status.textContent=text()[key];}
 function labels(){const t=text();title.textContent=t.title;close.textContent=t.close;emailLabel.textContent=t.email;nameLabel.firstChild?.nodeType===3&&nameLabel.firstChild.remove();nameLabel.prepend(document.createTextNode(t.name));profileSave.textContent=t.profileSave;heading.textContent=t.projects;description.textContent=t.city+' · '+t.cloud;saveLabel.firstChild?.nodeType===3&&saveLabel.firstChild.remove();saveLabel.prepend(document.createTextNode(t.saveName));save.textContent=rename?t.renameSave:t.save;fresh.textContent=t.new;refresh.textContent=t.refresh;retry.textContent=t.retry;retry.hidden=!pending;back.textContent=t.back;back.hidden=!rename;signout.textContent=t.signout;}
 async function run(action){if(busy)return;const ticket=++scope;lock(true);const abort=new AbortController();controllers.add(abort);try{const valid=()=>ticket===scope&&!!current();const result=await action(abort.signal,valid);if(ticket!==scope||!current())return;return result;}catch(error){if(ticket!==scope)return;if(error.message==='account-authority-ended'){clear();return;}message(pending?'unconfirmed':error.message==='unsupported-native-codec'?'unsupported':error.message==='native-pause-required'||error.message==='native-scope-unavailable'?'needCity':'unavailable');}finally{controllers.delete(abort);if(ticket===scope){lock(false);labels();}}}
 async function projectsList(signal,valid){const result=await client.list({signal});if(!valid())return;list.replaceChildren();if(!result.slots.length){list.append(make('li',text().empty));return;}
  for(const slot of result.slots){const row=make('li'),name=make('strong',slot.name),open=make('button',text().open),renameButton=make('button',text().rename);open.type=renameButton.type='button';open.dataset.unavailable=String(slot.gameId!=='game26'||slot.codecId!=='adigun-city-native-v1');open.disabled=open.dataset.unavailable==='true';open.addEventListener('click',()=>run(async(signal,valid)=>{const result=await client.open(slot.id,{signal});if(!valid())return;active={...slot,revision:result.revision};saveName.value=slot.name;rename=null;labels();message('opened');}));renameButton.addEventListener('click',()=>{if(pending)return;rename=slot;saveName.value=slot.name;labels();saveName.focus();});row.append(name,open,renameButton);list.append(row);}
 }
 async function load(signal,valid){const p=await client.profile({signal});if(!valid())return;profileData=p;email.textContent=p.verifiedProductEmail;name.value=p.displayName||'';await projectsList(signal,valid);}
 async function perform(job,signal,success,valid){pending={job,success};labels();const result=await job.perform({signal});if(!valid())return;pending=null;message(success);if(result.id&&active?.id===result.id)active.revision=result.revision;await load(signal,valid);return result;}
 function clear(){scope++;for(const abort of controllers)abort.abort();controllers.clear();openedNative?.cancel?.();openedNative=null;pending=null;active=null;rename=null;profileData=null;email.textContent='';name.value='';saveName.value='';list.replaceChildren();status.textContent='';lock(false);if(dialog.open)dialog.close();}
 function open(event){if(!current())return;event?.preventDefault();event?.stopImmediatePropagation();scope++;openedNative=native();openedNative?.pauseCurrent?.();labels();status.textContent='';if(!dialog.open)dialog.showModal();close.focus();void run(load);}
 signout.addEventListener('click',()=>{clear();void signOut();});
 function closeDialog(){scope++;for(const abort of controllers)abort.abort();controllers.clear();openedNative?.cancel?.();openedNative=null;lock(false);dialog.close();trigger.focus();}
 close.addEventListener('click',closeDialog);dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
 trigger.addEventListener('click',open,true);
 profile.addEventListener('submit',event=>{event.preventDefault();if(!profileData||pending)return;void run((signal,valid)=>perform(client.prepareProfile(name.value,profileData.revision),signal,'profileSaved',valid));});
 saveForm.addEventListener('submit',event=>{event.preventDefault();if(pending)return;void run((signal,valid)=>{const job=rename?client.prepareRename(rename.id,saveName.value,rename.revision):client.prepareSave(saveName.value,active?{id:active.id,expectedRevision:active.revision}:{});rename=null;return perform(job,signal,'saved',valid);});});
 retry.addEventListener('click',()=>{if(!pending)return;const {job,success}=pending;void run((signal,valid)=>perform(job,signal,success,valid));});
 fresh.addEventListener('click',()=>{if(pending)return;active=null;rename=null;saveName.value='';labels();saveName.focus();});back.addEventListener('click',()=>{rename=null;labels();});refresh.addEventListener('click',()=>run(load));
 const unsubscribe=subscribeInvalidation(clear),observer=new MutationObserver(labels);observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});labels();
 return Object.freeze({clear,dispose(){clear();unsubscribe?.();observer.disconnect();trigger.removeEventListener('click',open,true);dialog.remove();}});
}
