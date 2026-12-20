/** Captured-epoch native storage. Legacy/global bytes are deliberately never read. */
export function createAccountStorageContext({storage,nonce=()=>crypto.randomUUID()}={}) {
  let owner=null, epoch=0, active=true, guest='guest:'+nonce();
  const memories=new Map();
  const listeners=new Set();
  const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
  const scope=()=>owner?'user:'+owner:guest;
  const state=()=>({owner,epoch,scope:scope(),active});
  function transition(next) {
    if(next!==null&&!uuid(next)) throw Error('Verified owner UUID required');
    // Every verification boundary invalidates old handles, even A→B→A.
    memories.delete(scope()+'|session');
    epoch++; active=true; owner=next; guest='guest:'+nonce();
    for(const listener of listeners) listener(state());
    return state();
  }
  function createStore({sessionOnly=false}={}) {
    const captured=state(), keyPrefix='adigungamesbank.private.v1.'+captured.scope+'.';
    const memoryScope=captured.scope+(sessionOnly?'|session':'|browser');
    if(!memories.has(memoryScope)) memories.set(memoryScope,{values:new Map(),dirty:new Set()});
    const {values:memory,dirty}=memories.get(memoryScope);
    const current=()=>active&&epoch===captured.epoch&&scope()===captured.scope;
    function key(value){if(typeof value!=='string'||value.length>240)throw Error('Invalid native storage key');return keyPrefix+value;}
    return Object.freeze({
      getItem(name) {
        if(!current())return null;
        if(dirty.has(name))return memory.get(name)??null;
        // Guest memory is never reload authority and cannot be adopted by a later account.
        if(sessionOnly||!captured.owner)return memory.get(name)??null;
        try{const value=storage?.getItem(key(name))??null;memory.set(name,value);return value;}catch{return memory.get(name)??null;}
      },
      setItem(name,value) {
        if(!current())throw Error('Inactive account workspace');
        value=String(value);if(value.length>8*1024*1024)throw Error('Native save exceeds browser bound');
        memory.set(name,value);dirty.add(name);
        if(sessionOnly)return;
        if(!captured.owner)throw Error('Guest progress is session-only');
        if(!storage)throw Error('Browser storage unavailable');
        storage.setItem(key(name),value);if(storage.getItem(key(name))!==value)throw Error('Browser save was not acknowledged');dirty.delete(name);
      },
      removeItem(name) {
        if(!current())throw Error('Inactive account workspace');
        memory.set(name,null);dirty.add(name);
        if(captured.owner&&!sessionOnly){if(!storage)throw Error('Browser storage unavailable');storage.removeItem(key(name));dirty.delete(name);}
      },
      isDurable(name){if(!current()||!captured.owner||sessionOnly||dirty.has(name))return false;try{return storage?.getItem(key(name))!==null;}catch{return false;}},
      isCurrent:current,
      snapshot:()=>current()?new Map(memory):new Map(),
      scope:captured.scope,
    });
  }
  return Object.freeze({state,transition,createStore,suspend(){active=false;},resume(){active=true;},subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);}});
}
