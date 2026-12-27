import {games,keys,merge,stored,summarize} from "./ledger.js";
import {fail} from "./transfer.js";
import {markSession,sessionOnly} from "./state.js";

const readDisk=(provide)=>{
  try{
    const disk=provide();
    return Object.fromEntries(games.map(k=>[k,disk.getItem(keys[k])]));
  }catch{return null}
};
const same=(a,b)=>a===b||!!(a&&b&&games.every(k=>a[k]===b[k]));
const local=()=>globalThis.localStorage;

export const temporary=shelf=>sessionOnly(shelf.stations)||!shelf.persistent();
const delta=(before,after)=>Object.keys(after).filter(key=>JSON.stringify(before[key])!==JSON.stringify(after[key])).length;
function changes(before,after){
  const {flight,tower,aerial,hearth}=after;
  const old=Object.fromEntries(before.hearth.list.map(v=>[v.key,v]));
  return {
    flight:delta(before.flight.records,flight.records),
    hours:delta(before.flight.stamps,flight.stamps),
    tower:delta(before.tower.records,tower.records),
    plans:delta(before.tower.plans,tower.plans),
    aerial:Object.entries(aerial.photos).reduce((n,[key,row])=>n+row.filter((shot,i)=>
      shot&&shot.score>(before.aerial.photos[key]?.[i]?.score??-1)).length,0),
    hearth:hearth.list.filter(v=>v.win&&v.win!==old[v.key]?.win).length,
    drafts:hearth.list.filter(v=>v.draft&&v.draft!==old[v.key]?.draft).length
  };
}
export function preview(shelf,incoming,provide=local){
  const disk=readDisk(provide);
  const current=shelf.read(),{stations}=shelf;
  const {books,skipped}=merge(current,incoming.books,stations);
  const before=stored(current),after=stored(books);
  if(!same(disk,readDisk(provide)))fail("newer");
  const changed=games.filter(k=>before[k]!==after[k]);
  return {created:incoming.created,changed,books,skipped,before,after,disk,
    added:changes(current,books),current:summarize(current,stations),file:summarize(incoming.books,stations),
    combined:summarize(books,stations)};
}
export function valid(shelf,plan,provide=local){
  return same(plan.disk,readDisk(provide))&&same(plan.before,stored(shelf.read()))&&same(plan.after,stored(plan.books));
}
// No blanket clear and no write during preview. Recheck the keys before
// each write. In case of quota errors, restore only our own replacements.
function write(plan,provide){
  const {before,after,disk,changed}=plan;
  if(!disk)fail("write");
  const touched=[];
  const expected={...disk};
  let store;
  try{
    store=provide();
    for(const name of changed){
      if(before[name]===after[name])continue;
      if(!same(expected,readDisk(provide)))fail("newer");
      store.setItem(keys[name],after[name]);
      touched.push(name);
      const value=store.getItem(keys[name]);
      if(value!==after[name])fail(value===disk[name]?"write":"newer");
      expected[name]=after[name];
    }
    if(!same(expected,readDisk(provide)))fail("newer");
  }catch(e){
    let rollback=true;
    for(const name of touched.reverse()){
      const key=keys[name];
      try{
        const latest=store.getItem(key);
        if(latest!==after[name]){
          if(latest!==disk[name])rollback=false;
          continue;
        }
        if(disk[name]===null)store.removeItem(key);
        else store.setItem(key,disk[name]);
        if(store.getItem(key)!==disk[name])rollback=false;
      }catch{rollback=false}
    }
    if(!rollback)fail("partial");
    fail(e?.code==="newer"?"newer":"write");
  }
}
export function apply(shelf,plan,{provide=local,memory=false}={}){
  if(!valid(shelf,plan,provide))fail("newer");
  if(!plan.changed.length)return false;
  if(!memory){
    write(plan,provide);
    // Bring each in-memory reader's previous raw value up to date, then
    // keep the exact merged drafts even if a reader usually favours a tab.
    shelf.read();
  }else markSession(shelf.stations);
  for(const k of plan.changed){
    const book=shelf.all[k].data;
    // The passport keeps a reference to this map from first mount. A
    // transfer, like a newly recorded flight, can only add stamp bits.
    if(k==="flight"){
      const stamps=Object.assign(book.stamps,plan.books.flight.stamps);
      Object.assign(book,plan.books.flight,{stamps});
    }else Object.assign(book,plan.books[k]);
  }
  return true;
}
