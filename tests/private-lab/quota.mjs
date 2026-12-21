// Real disposable PostgreSQL/PostgREST/Worker quota races and accounting.
// This helper receives only the owned local lab bindings; no hosted connection.
export async function exercisePrivateQuota({prefix,A,B,native,sql,check}){
 const schema=prefix+'_private',payload={'adigun-city-contract':'0'},make=name=>({operationId:crypto.randomUUID(),gameId:'game26',codecId:'adigun-city-native-v1',name,nativeState:payload});
 const countInvariant=()=>{
  sql(`do $$begin if exists(select 1 from ${schema}.native_saving_policy p where p.used_slots<>(select count(*) from ${schema}.native_save_slots) or p.used_profiles<>(select count(*) from ${schema}.profiles) or p.used_receipts<>(select count(*) from ${schema}.native_mutation_receipts) or p.used_native_bytes<>(select coalesce(sum(octet_length(native_state::text)),0) from ${schema}.native_save_slots)) then raise exception 'counter mismatch';end if;end$$;`,'real quota counter invariant '+prefix);
  check(true,'Real exact quota counters '+prefix);
 };
 // Preserve every cloud slot from the direct and Studio native roundtrips.
 // Reserve exactly ONE additional owner slot, independent of fixture count;
 // distinct creates race against that owner cap, not a tight global cap.
 sql(`update ${schema}.native_saving_policy set owner_slots_limit=(select count(*)+1 from ${schema}.native_save_slots where user_id='${A.userId}'),total_slots_limit=100,owner_receipts_limit=10000,total_receipts_limit=100000,native_bytes_limit=104857600;`,'local owner quota fixture '+prefix);
 const ownerInputs=[make('Concurrent owner1'),make('Concurrent owner2')],ownerResults=await Promise.all(ownerInputs.map(input=>native(A,'slot-create',input)));
 check(ownerResults.filter(result=>result.status===200).length===1&&ownerResults.filter(result=>result.status===507&&result.data.error==='private-quota-exceeded').length===1,'Actual concurrent owner slot quota '+prefix);countInvariant();
 const ownerWinner=ownerResults.findIndex(result=>result.status===200),ownerReplay=await native(A,'slot-create',ownerInputs[ownerWinner]);check(ownerReplay.status===200&&ownerReplay.data.replayed===true&&ownerReplay.data.id===ownerResults[ownerWinner].data.id,'Actual replay at owner capacity '+prefix);
 // With generous owner caps, two distinct verified owners race for one global
 // slot. The policy-row lock must serialize both DB transactions.
 sql(`update ${schema}.native_saving_policy set owner_slots_limit=100,total_slots_limit=used_slots+1;`,'local global quota fixture '+prefix);
 const globalInputs=[make('Concurrent globalA'),make('Concurrent globalB')],clients=[A,B],globalResults=await Promise.all(clients.map((client,index)=>native(client,'slot-create',globalInputs[index])));
 check(globalResults.filter(result=>result.status===200).length===1&&globalResults.filter(result=>result.status===507&&result.data.error==='private-quota-exceeded').length===1,'Actual concurrent global slot quota '+prefix);countInvariant();
 const winner=globalResults.findIndex(result=>result.status===200),replay=await native(clients[winner],'slot-create',globalInputs[winner]);check(replay.status===200&&replay.data.replayed===true,'Actual replay at global capacity '+prefix);
 // A larger replacement cannot partially change its stored name/state/revision
 // or reserve a receipt when the logical-byte budget is already exactly full.
 sql(`update ${schema}.native_saving_policy set native_bytes_limit=used_native_bytes;`,'local byte quota fixture '+prefix);
 const before=await native(A,'slot-read',{id:ownerResults[ownerWinner].data.id}),update=await native(A,'slot-update',{id:before.data.slot.id,operationId:crypto.randomUUID(),expectedRevision:before.data.slot.revision,name:'Must not replace',nativeState:{...payload,'adigun-city-best-times':'[null,12.5]'}});
 check(update.status===507&&update.data.error==='private-quota-exceeded','Actual byte quota denial '+prefix);
 const after=await native(A,'slot-read',{id:before.data.slot.id});check(after.status===200&&after.data.slot.name===before.data.slot.name&&after.data.slot.revision===before.data.slot.revision&&JSON.stringify(after.data.slot.nativeState)===JSON.stringify(before.data.slot.nativeState),'Actual quota rollback preserves native bytes/name/revision '+prefix);countInvariant();
 sql(`update ${schema}.native_saving_policy set owner_receipts_limit=1,native_bytes_limit=104857600,total_slots_limit=1000;`,'local receipt quota fixture '+prefix);
 const receiptFull=await native(A,'slot-rename',{id:before.data.slot.id,operationId:crypto.randomUUID(),expectedRevision:before.data.slot.revision,name:'Must not rename'});check(receiptFull.status===507&&receiptFull.data.error==='private-quota-exceeded','Actual owner receipt capacity '+prefix);
 const oldReplay=await native(A,'slot-create',ownerInputs[ownerWinner]);check(oldReplay.status===200&&oldReplay.data.replayed===true,'Actual old receipt can replay while capped '+prefix);countInvariant();
 // Only operational receipts are aged in this disposable fixture. Cleanup must
 // neither delete nor alter the actual native slot they originally created.
 sql(`update ${schema}.native_mutation_receipts set completed_at=clock_timestamp()-interval '8 days' where user_id='${A.userId}' and operation_id='${ownerInputs[ownerWinner].operationId}';do $$declare removed bigint;begin removed=${schema}.prune_native_progress_receipts(1000);if removed<>1 then raise exception 'unexpected cleanup count';end if;end$$;`,'local bounded retention '+prefix);
 const retained=await native(A,'slot-read',{id:before.data.slot.id});check(retained.status===200&&retained.data.slot.name===before.data.slot.name&&JSON.stringify(retained.data.slot.nativeState)===JSON.stringify(before.data.slot.nativeState),'Actual retention preserves native save '+prefix);countInvariant();
 sql(`update ${schema}.native_saving_policy set owner_receipts_limit=10000,total_receipts_limit=used_receipts;`,'local global receipt quota fixture '+prefix);
 const globalReceiptFull=await native(A,'slot-rename',{id:before.data.slot.id,operationId:crypto.randomUUID(),expectedRevision:before.data.slot.revision,name:'Still must not rename'});check(globalReceiptFull.status===507&&globalReceiptFull.data.error==='private-quota-exceeded','Actual global receipt capacity '+prefix);countInvariant();
 sql(`update ${schema}.native_saving_policy set owner_slots_limit=100,owner_receipts_limit=10000,total_slots_limit=1000,total_profiles_limit=100,total_receipts_limit=100000,native_bytes_limit=104857600;`,'restore disposable generous fixture '+prefix);
 return{status:'PASS',ownerAndGlobalConcurrentCaps:true,logicalBytesAndReceiptCaps:true,exactCountersAndAtomicRollback:true,boundedReceiptCleanupPreservesNativeSlots:true,policy:'explicit disposable fixture values; not approved hosted capacities'};
}
