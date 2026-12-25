/* ---------- Moteur : tourne uniquement sur le téléphone du meneur ---------- */
const PICK=Object.keys(R).filter(r=>r!=='villageois');
const preset=n=>{const c={loup:n<=6?1:n<=11?2:n<=15?3:4};[['voyante',4],['sorciere',5],['chasseur',6],['cupidon',7],['petitefille',9],['salvateur',11],['ancien',13]].forEach(([r,m])=>{if(n>=m)c[r]=1});return c};
let C={comp:preset(4),custom:false,captain:true,reveal:true,mins:3,voice:true,amb:true};
let S=null,tok=0,paused=false,hostNet=null,sent={},beat;
const H={
 need:()=>S.P.length+(C.comp.voleur?2:0),
 others:()=>PICK.reduce((t,r)=>t+(C.comp[r]||0),0),
 alive:()=>S.P.map((p,i)=>i).filter(i=>S.P[i].alive),
 wolf:i=>S.P[i].role==='loup',
 who:r=>(S.lost&&r!=='loup')?[]:H.alive().filter(i=>S.P[i].role===r),
 log:t=>S.log.push(t),
 step(s){S.step=s;S.k++;S.done={};S.votes={}},
 create(name){
  const code=rnd(6);S={code,boot:Date.now(),k:1,step:'lobby',P:[{pid:ME.pid,name,seen:0}],done:{},votes:{},log:[],night:0};
  C.comp=C.custom?C.comp:preset(4);H.open();H.push();
 },
 open(){
  hostNet?.close();sent={};hostNet=Net(S.code,['h'],(t,m)=>{if(t===null)return H.push(true);H.msg(m)});
  clearInterval(beat);beat=setInterval(()=>{hostNet.send('all',{t:'b',boot:S.boot});if(S.step==='lobby')UI.dots()},3000);
 },
 msg(m){
  if(!m||typeof m.pid!=='string'||m.pid.length>40)return;
  let i=S.P.findIndex(p=>p.pid===m.pid);
  if(m.t==='hb'){
   const name=String(m.name||'').trim().slice(0,16)||'Joueur';
   if(i<0&&S.out&&m.pid in S.out&&S.out[m.pid]===(m.j||0))return hostNet.send('p/'+m.pid,{t:'no',why:'kick'});
   if(i<0){
    const j=S.P.findIndex((p,x)=>x&&p.name.toLowerCase()===name.toLowerCase()&&Date.now()-(p.seen||0)>12000);
    if(j>0){S.P[j].pid=m.pid;S.P[j].ack=0;i=j}
    else if(S.step==='lobby'&&S.P.length<18){let n=name,k=2;while(S.P.some(p=>p.name.toLowerCase()===n.toLowerCase()))n=name+' '+k++;S.P.push({pid:m.pid,name:n,seen:0});i=S.P.length-1;H.fit()}
    else return hostNet.send('p/'+m.pid,{t:'no',why:S.step==='lobby'?'plein':'encours'});
    S.P[i].seen=Date.now();H.push();
   }
   S.P[i].seen=Date.now();S.P[i].j=m.j||0;
   if(m.boot!==S.boot||m.ver!==sent[m.pid]?.ver)H.send(i,true);
  }else if(m.t==='a'&&i>0){S.P[i].seen=Date.now();if(m.n>(S.P[i].ack||0)){S.P[i].ack=m.n;H.act(i,m);H.push()}else H.send(i,true)}
 },
 fit(){if(!C.custom)C.comp=preset(Math.max(4,S.P.length))},
 send(i,force){
  const p=S.P[i];if(!i)return;const v=H.view(i),j=JSON.stringify(v),o=sent[p.pid]||{ver:0};
  if(o.j!==j)sent[p.pid]={j,ver:Math.max(o.ver+1,Date.now()-S.boot)};else if(!force)return;
  hostNet.send('p/'+p.pid,{t:'v',boot:S.boot,ver:sent[p.pid].ver,v});
 },
 push(force){if(!S)return;S.P.forEach((p,i)=>H.send(i,force===true));store('host',{C,S});UI.set(H.view(0))},

 /* ce que chaque joueur a le droit de voir */
 view(i){
  const p=S.P[i],st=S.step,all=st==='end'||(p.alive===false&&!S.pending?.includes(i)&&st!=='hunter');
  const v={code:S.code,step:st==='call'||st==='act'?'night':st,k:S.k,night:S.night,me:i,ack:p.ack||0,comp:st==='lobby'?null:S.comp,
   pl:S.P.map((q,j)=>({n:q.name,a:q.alive!==false,r:all||j===i||(C.reveal&&q.alive===false)?q.role:undefined,c:S.captain===j&&q.alive?1:undefined}))};
  if(st==='lobby')return v;
  if(S.lovers?.includes(i)&&S.told)v.love=S.lovers.find(x=>x!==i);
  if(st==='deal'||st==='lov'){v.done=!!S.done[i];v.left=S.P.filter((q,j)=>!S.done[j]).map(q=>q.name)}
  if(st==='lov'){v.isLove=!!S.lovers?.includes(i);if(v.isLove)v.love=S.lovers.find(x=>x!==i)}
  if(st==='call'||st==='act'){
   v.msg=S.msg;const r=S.queue[S.qi];
   if(p.alive&&p.role==='petitefille'&&r==='loup'&&!S.lost&&!S.closing)v.spy=1;
   if(st==='act'&&H.who(r).includes(i)){v.turn=r;
    if(r==='voleur')v.centre=S.centre;
    if(r==='voyante'&&S.seen!=null)v.seen={i:S.seen,r:S.P[S.seen].role};
    if(r==='salvateur')v.last=S.lastP;
    if(r==='loup')v.pack=H.who('loup').map(j=>({i:j,x:S.done[j]?.x??null,ok:!!S.done[j]?.ok}));
    if(r==='sorciere'){v.victim=S.victim;v.life=S.life;v.death=S.death}}
  }else v.msg='';
  if(st==='report'){v.kind=S.kind;v.rep=S.report.map(x=>({i:x.i,w:x.why==='loup'||x.why==='poison'?'nuit':x.why}));v.res=S.kind==='vote'?S.res:null;v.lostNow=S.lostNow}
  if(st==='hunter'){v.who=S.pending[0];v.turn=v.who===i?'chasseur':null}
  if(st==='heir'){v.who=S.captain;v.turn=v.who===i?'heritier':null}
  if(st==='tie'){v.cands=S.cands;v.turn=S.captain===i?'egalite':null;v.res=S.res}
  if(st==='elect'||st==='vote'){v.mine=S.votes[i]===undefined?null:S.votes[i];v.voted=S.votes[i]!==undefined;v.n=Object.keys(S.votes).length;v.of=H.alive().length;v.cands=S.cands}
  if(st==='debate'){v.run=!!S.until;v.sec=H.left()}
  if(st==='end'){v.win=S.win;v.log=S.log;v.lovers=S.lovers}
  return v;
 },

 /* déroulé */
 start(){
  if(S.P.length<4||H.others()>H.need())return;
  const comp={...C.comp};comp.villageois=H.need()-H.others();const n=S.P.length,deck=Object.entries(comp).flatMap(([r,k])=>Array(k||0).fill(r));
  do{for(let i=deck.length;i>1;){const j=crypto.getRandomValues(new Uint32Array(1))[0]%i--;[deck[i],deck[j]]=[deck[j],deck[i]]}}while(!deck.slice(0,n).includes('loup'));
  S.P.forEach((p,i)=>{p.role=deck[i];p.alive=true});tok++;
  Object.assign(S,{comp,centre:deck.slice(n),night:0,queue:[],qi:0,lovers:null,told:false,captain:null,elected:false,life:true,death:true,lastP:null,hit:false,lost:false,lostNow:false,report:[],pending:[],log:[],cands:null,res:null,second:false});
  H.step('deal');
 },
 lobby(){tok++;hush();paused=false;S.P.forEach(p=>{delete p.role;p.alive=true});H.step('lobby');H.fit()},
 async night(){
  S.night++;H.log('— Nuit '+S.night);S.prot=S.victim=S.poison=S.seen=null;S.heal=false;S.qi=0;S.closing=true;
  S.queue=[...(S.night===1?['voleur','cupidon','amoureux']:[]),'voyante','salvateur','loup','sorciere'].filter(r=>S.comp[r==='amoureux'?'cupidon':r]);
  const t=++tok;H.step('call');S.msg='La nuit tombe. Ferme les yeux.';H.push();
  await say('nuit');await wait(3000);if(t===tok)H.call();
 },
 async call(){
  const t=++tok;let r=S.queue[S.qi];
  while(r&&r!=='amoureux'&&r!=='loup'&&(S.lost||(C.reveal&&!S.comp.voleur&&!H.who(r).length)))r=S.queue[++S.qi];
  if(!r)return H.dawn();
  if(r==='amoureux'){H.step('lov');H.push();say('tour');return}
  S.closing=false;H.step('call');S.msg=R[r].s+(r==='loup'?' se réveillent':' se réveille');H.push();
  await say(r+'_on');if(t!==tok)return;
  if(H.who(r).length){S.t0=Date.now();H.step('act');H.push()}
  else{await wait(7000+Math.random()*7000);if(t===tok)H.closeRole(true)}
 },
 async closeRole(fake){
  const t=++tok,r=S.queue[S.qi++];S.closing=true;H.step('call');S.msg='Referme les yeux';H.push();
  await wait(fake?300:Math.max(1200,6000-(Date.now()-S.t0)));if(t!==tok)return;
  await say(r+'_off');await wait(2200);if(t===tok)H.call();
 },
 async lovDone(){const t=++tok;S.told=true;S.qi++;S.closing=true;H.step('call');S.msg='Referme les yeux';H.push();await say('renuit');await wait(2500);if(t===tok)H.call()},
 kill(i,why){
  const p=S.P[i];if(!p.alive)return;p.alive=false;S.report.push({i,why});
  H.log(`${p.name} (${R[p.role].n}) ${{loup:'est dévoré par les loups',poison:'est empoisonné par la Sorcière',vote:'est éliminé par le village',tir:'est abattu par le Chasseur',amour:'meurt de chagrin'}[why]}`);
  if(p.role==='ancien'&&['vote','poison','tir'].includes(why))S.lost=S.lostNow=true;
  if(p.role==='chasseur'&&!S.lost)S.pending.push(i);
  if(S.lovers?.includes(i))S.lovers.forEach(j=>H.kill(j,'amour'));
 },
 dawn(){
  S.report=[];S.lostNow=false;const v=S.victim;
  if(v!=null&&!S.heal){if(S.P[v].role==='ancien'&&!S.hit){S.hit=true;H.log(S.P[v].name+' (Ancien) survit aux loups')}else H.kill(v,'loup')}
  if(v!=null&&S.heal)H.log(S.P[v].name+' est sauvé par la Sorcière');
  if(S.poison!=null)H.kill(S.poison,'poison');
  S.kind='nuit';S.after='day';H.step('report');H.push();
  const n=S.report.length;say(n?n>1?'aube2':'aube1':'aube0',S.report.map(x=>S.P[x.i].name+' est mort.').join(' '));
 },
 win(){
  const a=H.alive();if(!a.length)return'personne';
  if(a.length===2&&S.lovers&&a.every(i=>S.lovers.includes(i))&&H.wolf(a[0])!==H.wolf(a[1]))return'amoureux';
  if(!a.some(H.wolf))return'village';if(a.every(H.wolf))return'loups';
 },
 next(){
  S.report=[];S.lostNow=false;S.cands=null;S.second=false;
  if(S.pending.length){H.step('hunter');say('chasseur');return}
  const w=H.win();if(w){S.win=w;H.step('end');say('fin_'+w);return}
  if(S.captain!=null&&!S.P[S.captain].alive){H.step('heir');say('heritier');return}
  if(S.after==='night'){H.step('ready');return}
  if(C.captain&&!S.elected){H.step('elect');say('capitaine');return}
  H.debate();
 },
 debate(){H.step('debate');S.left=C.mins*60;S.until=null;S.cands=null;S.spoke=0},
 left:()=>S.until?Math.max(0,Math.ceil((S.until-Date.now())/1000)):S.left,
 tops(){const c={};Object.entries(S.votes).forEach(([i,x])=>{if(x!=null)c[x]=(c[x]||0)+(S.step==='vote'&&+i===S.captain?2:1)});
  const m=Math.max(0,...Object.values(c));return{m,t:Object.keys(c).filter(x=>c[x]===m).map(Number)}},
 count(){
  if(S.step==='elect'){let{t}=H.tops();if(!t.length)t=S.cands||H.alive();
   if(t.length>1&&!S.second){S.second=true;H.step('elect');S.cands=t;return}
   S.captain=t[Math.random()*t.length|0];S.elected=true;H.log(S.P[S.captain].name+' est élu capitaine');H.debate();return}
  const{m,t}=H.tops(),blank=Object.entries(S.votes).reduce((n,[i,x])=>n+(x==null?(+i===S.captain?2:1):0),0);
  S.res=Object.entries(S.votes).map(([i,x])=>[+i,x]);
  if(!t.length||blank>=m)return H.verdict(null);
  if(t.length===1)return H.verdict(t[0]);
  if(S.captain!=null){H.step('tie');S.cands=t;say('egalite');return}
  H.verdict(null);
 },
 verdict(x){H.log('— Jour '+S.night);S.report=[];if(x!=null)H.kill(x,'vote');else H.log('Personne n’est éliminé');S.kind='vote';S.after='night';H.step('report')},
 shoot(x){S.pending.shift();S.report=[];S.lostNow=false;if(x!=null)H.kill(x,'tir');S.kind='tir';if(S.report.length)H.step('report');else H.next()},

 /* actions des joueurs, toujours vérifiées */
 act(i,m){
  if(m.k!==S.k)return;const p=S.P[i],x=m.x,ok=j=>Number.isInteger(j)&&S.P[j]?.alive,st=S.step;
  if(st==='deal'||st==='lov'){S.done[i]=1;if(S.P.every((q,j)=>S.done[j]))st==='deal'?H.step('ready'):H.lovDone();return}
  if(st==='elect'||st==='vote'){if(!p.alive||!(ok(x)||(x===null&&st==='vote'))||(S.cands&&x!=null&&!S.cands.includes(x)))return;S.votes[i]=x;if(H.alive().every(j=>S.votes[j]!==undefined))H.count();return}
  if(st==='tie'&&i===S.captain){if(x===null||S.cands.includes(x))H.verdict(x);return}
  if(st==='hunter'&&i===S.pending[0]){if(x===null||ok(x))H.shoot(x);return}
  if(st==='heir'&&i===S.captain){if(ok(x)){S.captain=x;H.next()}return}
  if(st!=='act')return;const r=S.queue[S.qi];if(!H.who(r).includes(i))return;
  if(r==='voleur'){const f=S.centre.every(c=>c==='loup');if(x===null?f:![0,1].includes(x))return;if(x!==null){H.log(`${p.name} (Voleur) prend la carte ${R[S.centre[x]].n}`);p.role=S.centre[x];S.centre[x]='voleur'}}
  else if(r==='cupidon'){if(!Array.isArray(x)||x.length!==2||x[0]===x[1]||!x.every(ok))return;S.lovers=x;H.log('Amoureux : '+x.map(j=>S.P[j].name).join(' et '))}
  else if(r==='voyante'){if(S.seen==null){if(!ok(x)||x===i)return;S.seen=x;H.log(`La Voyante sonde ${S.P[x].name} (${R[S.P[x].role].n})`);return}}
  else if(r==='salvateur'){if(!ok(x)||x===S.lastP)return;S.prot=S.lastP=x;H.log('Le Salvateur protège '+S.P[x].name)}
  else if(r==='loup'){if(!(x===-1||(ok(x)&&!H.wolf(x))))return;S.done[i]={x,ok:!!m.ok};const w=H.who('loup');if(!w.every(j=>S.done[j]?.ok&&S.done[j].x===x))return;S.victim=x===-1||x===S.prot?null:x}
  else if(r==='sorciere'){if(m.heal&&S.life&&S.victim!=null){S.heal=true;S.life=false}if(S.death&&ok(x)&&x!==i&&x!==S.victim){S.poison=x;S.death=false}}
  H.closeRole();
 },
 /* le meneur débloque une étape si quelqu'un ne répond plus */
 skip(){
  const st=S.step;
  if(st==='deal')H.step('ready');else if(st==='lov')H.lovDone();else if(st==='call')H.call();
  else if(st==='act'){const r=S.queue[S.qi];if(r==='loup'){const c=Object.values(S.done).map(d=>d.x).filter(x=>x>=0);const x=c[0];S.victim=x==null||x===S.prot?null:x}H.closeRole()}
  else if(st==='hunter')H.shoot(null);else if(st==='elect'||st==='vote')H.count();else if(st==='tie')H.verdict(null);
  else if(st==='heir'){const a=H.alive();S.captain=a[Math.random()*a.length|0];H.next()}
 },
 leave(i){const p=S.P[i];p.alive=false;H.log(p.name+' quitte la partie');if(S.captain===i)S.captain=null;const w=H.win();if(w){S.win=w;H.step('end');say('fin_'+w)}}
};
/* commandes du téléphone meneur */
const HC={
 role(v){const[r,d]=v.split(':');C.comp[r]=Math.max(r==='loup'?1:0,Math.min(r==='loup'?6:1,(C.comp[r]||0)+ +d));C.custom=true},
 reset(){C.custom=false;H.fit()},opt(v){C[v]=!C[v];if(v==='voice')hush()},mins(v){C.mins=Math.min(15,Math.max(1,C.mins+ +v))},
 test(){say('nuit')},kick(v){(S.out=S.out||{})[S.P[+v].pid]=S.P[+v].j||0;hostNet.send('p/'+S.P[+v].pid,{t:'no',why:'kick'});S.P.splice(+v,1);H.fit()},
 start(){H.start()},night(){H.night()},next(){hush();H.next()},
 clock(){if(S.until){S.left=H.left();S.until=null}else{if(S.left<=0)S.left=60;S.until=Date.now()+S.left*1000;if(!S.spoke){S.spoke=1;say('debat')}}},
 more(){if(S.until)S.until+=30000;else S.left+=30},
 tovote(){S.until=null;H.step('vote');say('vote')},
 skip(){H.skip()},leave(v){H.leave(+v)},lobby(){H.lobby()},
 resume(){paused=false;if(['call','act'].includes(S.step))H.call()}
};
setInterval(()=>{if(S?.step==='debate'&&S.until&&!H.left()){S.until=null;S.left=0;beep();setTimeout(beep,500);H.push()}},400);
