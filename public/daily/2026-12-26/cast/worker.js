import {strip} from "./gif.js";

let writer;
self.onmessage=({data})=>{
  try{
    if(data.samples)writer=strip(data.samples);
    else if(data.pixels)writer.append(data.pixels);
    else{self.postMessage(writer.finish());return}
    self.postMessage(true);
  }catch{self.postMessage(false)}
};
