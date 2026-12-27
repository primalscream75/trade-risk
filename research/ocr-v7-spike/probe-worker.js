// Synthetic canaries only. Serve with the same HTTP CSP as actual OCR worker.
// Never run with financial images or use a real external endpoint.
self.onmessage=async()=>{
 const results=[];
 for(const url of ['/CANARY_QUERY?test=synthetic','http://127.0.0.1:18765/CANARY_EXTERNAL']){
  try{await fetch(url);results.push([url,'HTTP response (must inspect server/network logs)'])}
  catch{results.push([url,'refused'])}
 }
 try{const s=new WebSocket('ws://127.0.0.1:18765/CANARY_WS');s.onerror=()=>self.postMessage(['ws','refused']);s.onopen=()=>self.postMessage(['ws','unexpectedly open'])}catch{results.push(['ws','refused'])}
 self.postMessage(results)
}
