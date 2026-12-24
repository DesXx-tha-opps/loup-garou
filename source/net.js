/* ---------- Réseau : petit client MQTT, plusieurs relais en parallèle, messages chiffrés ---------- */
const BROKERS=window.LG_BROKERS||['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const enc=new TextEncoder(),dec=new TextDecoder();
const rnd=(n,al='abcdefghjkmnpqrstuvwxyz23456789')=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>al[b%al.length]).join('');
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
function Net(code,topics,onMsg){
 const seen=new Set(),links=[];let key,base,dead=false;
 const str=t=>{const b=enc.encode(t);return[b.length>>8,b.length&255,...b]};
 const pkt=(h,b)=>{let n=b.length,l=[];do{let x=n%128;n=n/128|0;l.push(n?x|128:x)}while(n);const o=new Uint8Array(1+l.length+b.length);o[0]=h;o.set(l,1);o.set(b,1+l.length);return o};
 const ready=(async()=>{
  const raw=await crypto.subtle.digest('SHA-256',enc.encode('loupgarou-cle:'+code));
  key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  base='lgmeneur/'+hex(await crypto.subtle.digest('SHA-256',enc.encode('loupgarou-salon:'+code))).slice(0,24)+'/';
 })();
 function link(url){
  const L={up:false,ws:null,last:0,wait:800};links.push(L);
  L.open=()=>{
   if(dead)return;clearTimeout(L.t);let ws,buf=new Uint8Array(0);
   try{ws=L.ws=new WebSocket(url,'mqtt')}catch{return}
   ws.binaryType='arraybuffer';L.last=Date.now();
   ws.onopen=()=>ws.send(pkt(0x10,[...str('MQTT'),4,2,0,30,...str('lg'+rnd(14))]));
   ws.onmessage=e=>{
    L.last=Date.now();const a=new Uint8Array(e.data),b=new Uint8Array(buf.length+a.length);b.set(buf);b.set(a,buf.length);buf=b;
    for(;;){
     if(buf.length<2)return;let n=0,m=1,i=1,c;do{if(i>=buf.length)return;c=buf[i++];n+=(c&127)*m;m*=128}while(c&128);
     if(buf.length<i+n)return;const h=buf[0],p=buf.slice(i,i+n);buf=buf.slice(i+n);
     if(h>>4===2){if(p[1])return ws.close();L.up=true;L.wait=800;ws.send(pkt(0x82,[0,1,...topics.flatMap(t=>[...str(base+t),0])]))}
     else if(h>>4===9)onMsg(null,{t:'up'});
     else if(h>>4===3){const tl=p[0]<<8|p[1];recv(dec.decode(p.slice(2,2+tl)).slice(base.length),p.slice(2+tl))}
    }};
   ws.onclose=()=>{if(L.ws!==ws)return;L.up=false;if(!dead){L.t=setTimeout(L.open,L.wait);L.wait=Math.min(L.wait*1.7,8000)}};
   ws.onerror=()=>{};
  };
  L.open();
 }
 async function recv(topic,d){
  if(d.length<13)return;const id=hex(d.slice(0,12));if(seen.has(id))return;seen.add(id);if(seen.size>4000)seen.delete(seen.values().next().value);
  try{const j=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12))));onMsg(topic,j)}catch{}
 }
 ready.then(()=>BROKERS.forEach(link));
 const iv=setInterval(()=>links.forEach(L=>{
  if(L.up&&Date.now()-L.last>25000){L.up=false;const w=L.ws;L.ws=null;try{w.close()}catch{}L.open()}
  else if(L.up&&L.ws.readyState===1)L.ws.send(pkt(0xC0,[]));
  else if(L.ws?.readyState===0&&Date.now()-L.last>9000){const w=L.ws;L.ws=null;try{w.close()}catch{}L.open()}
 }),8000);
 return{
  async send(topic,obj){await ready;const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj))));
   const t=str(base+topic),b=new Uint8Array(t.length+12+ct.length);b.set(t);b.set(iv,t.length);b.set(ct,t.length+12);const m=pkt(0x30,b);
   links.forEach(L=>{if(L.up&&L.ws?.readyState===1)L.ws.send(m)})},
  up:()=>links.some(L=>L.up),
  wake(){links.forEach(L=>{if(!L.up||L.ws?.readyState!==1){const w=L.ws;L.ws=null;L.up=false;L.wait=800;try{w?.close()}catch{}L.open()}})},
  close(){dead=true;clearInterval(iv);links.forEach(L=>{clearTimeout(L.t);try{L.ws?.close()}catch{}})}
 }
}
