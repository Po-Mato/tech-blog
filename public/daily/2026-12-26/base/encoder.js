// No network, commands or progress in this worker. It only encodes the
// fully composed local card, including the already rendered typography.
self.onmessage=async event=>{
  const frame=event.data;
  try{
    const dest=new OffscreenCanvas(frame.width,frame.height);
    const pen=dest.getContext("2d");
    pen.drawImage(frame,0,0);
    self.postMessage(await dest.convertToBlob({type:"image/png"}));
  }catch{self.postMessage(null)}
  finally{frame.close()}
};
