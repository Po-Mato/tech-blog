// A small, fixed-layout, fast-start ISO BMFF writer for our 16-second reel.
// Input is the browser's AVC samples and, optionally, the single audio
// track from scripts/studio/postcard.mjs. No arbitrary user files are read.
import {duration} from "./story.js";

export const fps=24,count=fps*duration;
const millis=1000*duration;
const string=t=>Uint8Array.from(t,x=>x.charCodeAt(0));
const short=(...n)=>Uint8Array.from(n.flatMap(x=>[x>>>8,x]));
const word=(...n)=>Uint8Array.from(n.flatMap(x=>[x>>>24,x>>>16,x>>>8,x]));
const zero=n=>new Uint8Array(n);
const length=chunks=>chunks.reduce((sum,item)=>sum+item.length,0);
function join(...parts){
  const a=new Uint8Array(length(parts));
  let i=0;
  for(const x of parts){a.set(x,i);i+=x.length}
  return a;
}
const box=(k,...a)=>join(word(8+length(a)),string(k),...a);
const full=(k,flags,...a)=>box(k,word(flags),...a);
const matrix=word(65536,0,0,0,65536,0,0,0,1<<30);
const ftyp=box("ftyp",string("isom"),word(512),string("isomiso2avc1mp41"));
const head=full("mvhd",0,word(0,0,1000,millis,65536),short(256,0),zero(8),matrix,zero(24),word(3));
function expect(ok){if(!ok)throw new Error("Incompatible postcard track")}

function videoTrack({width,height,description,keyframes,samples},offset){
  const scale=fps*1000;
  const tkhd=full("tkhd",3,word(0,0,1,0,millis),zero(16),matrix,word(width*65536,height*65536));
  const mdhd=full("mdhd",0,word(0,0,scale,duration*scale),short(0x2df2,0));
  const hdlr=full("hdlr",0,word(0),string("vide"),zero(12),string("Coldmap\0"));
  const vmhd=full("vmhd",1,zero(8));
  const dinf=box("dinf",full("dref",0,word(1),full("url ",1)));
  const picture=box("avc1",zero(6),short(1),zero(16),short(width,height),word(72<<16,72<<16,0),
    short(1),zero(32),short(24,65535),box("avcC",description));
  const stbl=box("stbl",
    full("stsd",0,word(1),picture),
    full("stts",0,word(1,count,1000)),
    full("stss",0,word(keyframes.length,...keyframes)),
    full("stsc",0,word(1,1,count,1)),
    full("stsz",0,word(0,count,...samples.map(a=>a.length))),
    full("stco",0,word(1,offset))
  );
  return box("trak",tkhd,box("mdia",mdhd,hdlr,box("minf",vmhd,dinf,stbl)));
}
function child(parent,key){
  const data=new DataView(parent.buffer,parent.byteOffset,parent.byteLength);
  for(let i=8;i<parent.length-7;){
    const size=data.getUint32(i);
    expect(size>=8&&size<=parent.length-i);
    if(String.fromCharCode(...parent.subarray(i+4,i+8))===key)return parent.subarray(i,i+size);
    i+=size;
  }
  throw new Error("No "+key+" in postcard audio");
}
// Preserve the AAC priming edit list, sample sizes and decoder configuration
// of the mastered track. Its time base is 48 kHz in a 1 kHz movie.
export function scoreTrack(buffer){
  const roots=join(zero(8),new Uint8Array(buffer));
  const moov=child(roots,"moov"),mdat=child(roots,"mdat"),header=child(moov,"mvhd");
  const view=arr=>new DataView(arr.buffer,arr.byteOffset,arr.length);
  expect(view(header).getUint32(20)===1000&&view(header).getUint32(24)===millis);
  const track=child(moov,"trak").slice();
  const tkhd=view(child(track,"tkhd")),media=child(track,"mdia");
  expect(tkhd.getUint8(8)===0&&tkhd.getUint32(28)===millis);
  expect(view(child(media,"hdlr")).getUint32(16)===0x736f756e);
  const sample=child(child(media,"minf"),"stbl"),offset=view(child(sample,"stco"));
  expect(offset.getUint32(12)===1&&offset.getUint32(16)===mdat.byteOffset);
  expect(view(child(media,"mdhd")).getUint32(20)===48000);
  tkhd.setUint32(20,2);
  return {samples:mdat.subarray(8),track(at){offset.setUint32(16,at);return track}};
}

export function mp4(video,audio){
  const {samples,keyframes,description}=video;
  expect(samples.length===count&&samples.every(a=>a.length>0));
  expect(description?.length>6&&description[0]===1&&keyframes[0]===1);
  const mixed=at=>box("moov",head,videoTrack(video,at+(audio?.samples.length??0)),audio?audio.track(at):zero(0));
  const start=ftyp.length+mixed(0).length+8;
  const chunks=audio?[audio.samples,...samples]:samples;
  const size=length(chunks);
  expect(size>0&&size<96000000);
  return new Blob([ftyp,mixed(start),word(size+8),string("mdat"),...chunks],{type:"video/mp4"});
}
