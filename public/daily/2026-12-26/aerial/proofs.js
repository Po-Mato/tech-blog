import {token} from "./album.js";
import {filtered} from "./prints.js";

const key=(tag,p)=>tag+"/"+token(p.settings);
const breathe=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()));
const width=304,height=228;

// Small previews live in memory only. Rebuild from a validated token after a
// page reload, one visible film at a time. Do not touch browser storage.
export function darkroom(device){
  const cache=new Map(),cap=96;
  let serial=0;
  function cancel(){serial++}
  function keep(id,image){
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    canvas.getContext("2d").drawImage(image,0,0,width,height);
    const data=canvas.toDataURL("image/jpeg",.9);
    if(!data.startsWith("data:image/"))return;
    cache.delete(id);cache.set(id,data);
    if(cache.size>cap)cache.delete(cache.keys().next().value);
  }
  function preview(plan,photo,source){keep(key(plan.tag,photo),source)}
  function peek(plan,photo){return cache.get(key(plan.tag,photo))}
  async function photos(plan,list,live){
    const id=serial;
    const active=()=>id===serial&&live();
    const row=list.map(p=>p?peek(plan,p):null);
    if(row.some((uri,i)=>!uri&&list[i])){
      await breathe();if(!active())return null;
      const world=await device.preparePrint(plan,active);
      if(!world||!active())return null;
      for(const [i,photo] of list.entries()){
        if(!photo||row[i])continue;
        await breathe();if(!active())return null;
        const image=device.render(photo.settings,384,world);
        if(!image||!active())return null;
        preview(plan,photo,filtered(image,photo.settings.filter));
        row[i]=peek(plan,photo);
      }
    }
    return active()?row:null;
  }
  return {cancel,preview,peek,photos};
}
