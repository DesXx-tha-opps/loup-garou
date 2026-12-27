/* ---------- Mémoire locale et son ---------- */
const KEY='lgsite.'+(new URLSearchParams(location.search).get('j')||'').replace(/\W/g,'');/* ?j=2 : simule un autre téléphone dans le même navigateur */ const store=(k,v)=>{try{v===null?localStorage.removeItem(KEY+k):localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}},recall=k=>{try{return JSON.parse(localStorage.getItem(KEY+k))}catch{return null}};
let ME=recall('me')||{pid:rnd(16),name:''};store('me',ME);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let ac,ambG,cur;const buf={};
function audio(){
 try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
  Object.keys(VOIX).forEach(async k=>{try{buf[k]=await ac.decodeAudioData(Uint8Array.from(atob(VOIX[k]),c=>c.charCodeAt(0)).buffer)}catch{}});
  const L=ac.sampleRate*11,b=ac.createBuffer(1,L,ac.sampleRate),d=b.getChannelData(0);let x=0;
  for(let i=0;i<L;i++){x=(x+.02*(Math.random()*2-1))/1.02;d[i]=x*(2+1.2*Math.sin(i/L*Math.PI*4))}
  for(let k=0;k<70;k++){let p=Math.random()*(L-3000)|0,a=.1+Math.random()*.5;for(let i=0;i<1800;i++)d[p+i]+=a*(Math.random()*2-1)*Math.exp(-i/220)}
  const s=ac.createBufferSource();s.buffer=b;s.loop=true;ambG=ac.createGain();ambG.gain.value=0;s.connect(ambG).connect(ac.destination);s.start()}
  ac.resume()}catch{}
}
const ambient=on=>{if(ambG)ambG.gain.setTargetAtTime(on&&C.amb?.45:0,ac.currentTime,.6)};
function hush(){try{cur?.stop()}catch{}cur=null;try{speechSynthesis.cancel()}catch{}}
const tts=text=>new Promise(ok=>{const max=setTimeout(ok,1500+text.length*90);try{const u=new SpeechSynthesisUtterance(text);u.lang='fr-FR';u.rate=.95;u.onend=()=>{clearTimeout(max);ok()};speechSynthesis.speak(u)}catch{}});
async function say(k,extra){
 hush();if(!C.voice)return wait(1200+V[k].length*45);if(!buf[k])await wait(700);
 if(buf[k]&&ac?.state==='running'){const s=cur=ac.createBufferSource();s.buffer=buf[k];s.connect(ac.destination);s.start();await wait(buf[k].duration*1000+150);if(extra&&cur===s&&window.speechSynthesis)await tts(extra)}
 else await tts(V[k]+' '+(extra||''));
}
function beep(){try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=660;g.gain.setValueAtTime(.4,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.9);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+1)}catch{}}
let lock;async function awake(){try{if((!lock||lock.released)&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}catch{}}

/* ---------- Joueur : reçoit sa vue, envoie ses choix ---------- */
let net=null,room=null,W=null,boot=0,ver=0,lastB=0,out=null,refused=null,hbT,secAt=0;
const isHost=()=>!!S;
let entry=0;/* change à chaque entrée volontaire : un joueur retiré peut revenir */
function join(code){
 entry=Date.now();room=code;W=null;boot=ver=0;refused=null;out=null;net?.close();store('room',code);lastB=Date.now();
 net=Net(code,['all','p/'+ME.pid],(t,m)=>{
  if(t===null)return hb();lastB=Date.now();UI.link();
  if(m.t==='b'){if(boot&&m.boot!==boot)hb()}
  else if(m.t==='no'){refused=m.why;W=null;if(m.why==='kick')store('room',null);UI.draw()}
  else if(m.t==='v'&&(m.boot>boot||(m.boot===boot&&m.ver>ver))){boot=m.boot;ver=m.ver;refused=null;if(out&&m.v.ack>=out.n)out=null;UI.set(clean(m.v))}
  else if(m.t==='v'&&m.ver===ver&&out&&m.v.ack>=out.n){out=null;UI.draw()}
 });
 clearInterval(hbT);hbT=setInterval(()=>{hb();UI.link()},3000);
}
/* ce qui arrive du réseau est traité comme non fiable : les nombres restent des nombres */
function clean(v){
 for(const k of['k','night','me','ack','n','of','sec'])if(v[k]!==undefined)v[k]=Number(v[k])||0;
 if(Array.isArray(v.cands))v.cands=v.cands.map(x=>Number(x)||0);else v.cands=null;
 if(v.comp)for(const k in v.comp)v.comp[k]=Number(v.comp[k])||0;
 return v;
}
const hb=()=>{if(net&&refused!=='kick')net.send('h',{t:'hb',pid:ME.pid,name:ME.name,boot,ver,j:entry})};
function send(x,extra={}){
 const m={k:W.k,x,...extra};
 if(isHost()){H.act(0,m);H.push();return}
 out={t:'a',pid:ME.pid,n:Math.max(Date.now(),(out?.n||0)+1),...m};net.send('h',out);UI.draw();
}
setInterval(()=>{if(out&&net){if(W&&W.k!==out.k){out=null;UI.draw()}else net.send('h',out)}},1300);

/* ---------- Écrans ---------- */
const app=document.getElementById('app'),dlg=document.getElementById('dlg');
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ic=r=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${R[r].i}"/></svg>`;
const btn=(a,t,o={})=>`<button class="${o.c??'go'}" data-a="${a}" data-v="${o.v??''}" ${o.off?'disabled':''}>${t}</button>`;
const stp=(a,l,x,r='')=>`<div class="step"><button data-a="${a}" data-v="${r}-1" aria-label="Moins, ${l}">−</button><output>${x}</output><button data-a="${a}" data-v="${r}1" aria-label="Plus, ${l}">+</button></div>`;
const card=r=>`<div class="card ${r==='loup'?'bad':''}">${ic(r)}<h2>${R[r].n}</h2><p>${R[r].d}</p></div>`;
const nm=i=>esc(W.pl[i].n),aliveL=()=>W.pl.map((p,i)=>i).filter(i=>W.pl[i].a);
const top=t=>`<div class="top"><span class="soft">${t}</span><button data-a="menu">Menu</button></div>`;
const mid=(h,p='')=>`<div class="mid"><h1>${h}</h1>${p}</div>`;
const hostBar=x=>isHost()?`<div class="end">${x}</div>`:'<div class="end"><p class="soft" style="text-align:center">L’hôte fait avancer la partie.</p></div>';
const pick=(ids,note=()=>'')=>`<div class="grid">${ids.map(i=>`<button data-a="pick" data-v="${i}" aria-pressed="${sel.includes(i)}" ${out?'disabled':''}>${nm(i)}${note(i)}</button>`).join('')}</div>`;
let sel=[],heal=false,shown=0,lastK='',homeErr='';
const dead=()=>!W.pl[W.me].a;
const link=()=>location.origin+location.pathname+'#'+W.code;
const qr=t=>{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag({cellSize:4,margin:12,scalable:true})};

const T={
 lobby(){
  const list=`<section><div class="top"><h2>${W.pl.length} joueur${W.pl.length>1?'s':''}</h2></div><div>${W.pl.map((p,i)=>`<div class="row"><i class="dot" data-i="${i}"></i><div><b>${esc(p.n)}</b></div>${isHost()&&i?`<button data-a="h:kick" data-v="${i}" aria-label="Retirer ${esc(p.n)}">Retirer</button>`:`<span class="soft">${i?'':'Hôte'}</span>`}</div>`).join('')}</div></section>`;
  if(!isHost())return `${hero}<header><h1>Tu es dans la partie</h1><p class="soft">Code ${esc(W.code.toUpperCase())}. L’hôte lance quand tout le monde est là.</p></header>${list}`;
  const v=H.need()-H.others(),few=S.P.length<4;
  return `<header class="inv"><div class="qr">${qr(link())}</div><div><p class="soft">Scannez, ou entrez le code</p><h1 class="code">${W.code.toUpperCase()}</h1>${btn('share','Partager le lien',{c:'ghost'})}</div></header>${list}
  <section><div class="top"><h2>Rôles</h2>${C.custom?btn('h:reset','Conseillés',{c:''}):''}</div><div>${PICK.map(r=>`<div class="row">${ic(r)}<div><b>${R[r].n}</b><small>${R[r].d}</small></div>${stp('h:role',R[r].n,C.comp[r]||0,r+':')}</div>`).join('')}<div class="row">${ic('villageois')}<div><b>Villageois</b><small>Complète automatiquement${C.comp.voleur?', avec 2 cartes au milieu pour le Voleur':''}.</small></div><output style="width:124px;text-align:center;font-size:21px;font-weight:800">${Math.max(0,v)}</output></div></div></section>
  <section><h2>Options</h2>${[['captain','Élire un capitaine'],['show','Révéler le rôle des morts pendant la partie'],['voice','Voix du maître du jeu'],['amb','Fond sonore la nuit']].map(([k,t])=>`<label class="sw"><input type="checkbox" id="opt-${k}" data-a="h:opt" data-v="${k}" ${C[k]?'checked':''}><span>${t}</span></label>`).join('')}<div class="top"><span>Débat, en minutes</span>${stp('h:mins','minutes de débat',C.mins)}</div>${btn('h:test','Tester la voix',{c:'ghost'})}</section>
  <div class="end">${few?'<p class="err">Il faut au moins 4 joueurs connectés.</p>':v<0?`<p class="err">Trop de rôles pour ${S.P.length} joueurs : enlevez-en ${-v}.</p>`:''}${btn('h:start','Lancer la partie',{off:few||v<0})}<small class="soft">Voix : Piper, corpus SIWIS (CC BY 4.0).</small></div>`},
 deal(){return `${top('Ta carte')}${card(W.pl[W.me].r)}${W.done?`<p class="soft">On attend : ${W.left.map(esc).join(', ')}</p>`:'<p class="soft">Ne montre ton écran à personne.</p>'}<div class="end">${W.done?'':btn('ok','J’ai vu ma carte',{off:!!out})}</div>`},
 ready(){return `${top(W.night?'Fin du jour '+W.night:'Tout le monde a sa carte')}${mid(W.night?'La nuit va tomber':'Première nuit',`<p>Garde ton téléphone en main, écran vers toi. La voix sort du téléphone de l’hôte : quand elle t’appelle, ouvre les yeux et regarde ton écran.</p>`)}${hostBar(btn('h:night','Faire tomber la nuit'))}`},
 night(){
  if(W.turn)return N[W.turn]();
  if(W.spy)return `${top('Petite Fille')}${mid('Les loups choisissent','<p>Tu peux entrouvrir les yeux pour espionner. S’ils te voient, tant pis pour toi.</p>')}`;
  return dead()?`${top('Nuit '+W.night)}${mid('Tu es mort',`<p>Tu peux regarder, mais en silence.</p><p class="soft">${esc(W.msg)}</p>`)}`:`${top('Nuit '+W.night)}<button class="tap" data-a="tap"><b>${esc(W.msg)}</b><span>Yeux fermés, tapote ton écran de temps en temps : comme ça, personne ne sait qui joue.</span></button>`},
 lov(){return `${top('En secret')}<div class="card">${ic(W.isLove?'cupidon':'villageois')}<h2>${W.isLove?'Amoureux de '+nm(W.love):'Pas amoureux'}</h2><p>${W.isLove?'Si l’un de vous meurt, l’autre aussi. Si vous n’êtes pas du même camp, vous gagnez en restant les deux derniers.':'Cupidon ne t’a pas choisi. Garde un visage neutre.'}</p></div>${W.done?`<p class="soft">On attend : ${W.left.map(esc).join(', ')}. Referme déjà les yeux.</p>`:''}<div class="end">${W.done?'':btn('ok','C’est vu, je referme les yeux',{off:!!out})}</div>`},
 report(){
  const t=W.kind==='nuit'?(W.rep.length?'Le village se réveille':'Personne n’est mort'):W.kind==='tir'?'Le Chasseur a tiré':W.rep.length?'Le village a tranché':'Personne n’est éliminé';
  return `${top('Jour '+W.night)}${mid(t,W.rep.map(x=>`<div class="card">${W.show?ic(W.pl[x.i].r):''}<h2>${nm(x.i)}</h2><p>${x.w==='amour'?'Meurt de chagrin, par amour.':x.w==='nuit'?'Mort cette nuit.':'Éliminé.'}${W.show?` C’était : <b>${R[W.pl[x.i].r].n}</b>.`:''}</p></div>`).join('')+(W.lostNow?'<p><b>Le village a tué l’Ancien : les villageois perdent leurs pouvoirs.</b></p>':''))}${votes()}${hostBar(btn('h:next','Continuer'))}`},
 hunter(){return W.turn?`${top('Chasseur')}<h2>Tu meurs. Qui emportes-tu ?</h2>${pick(aliveL())}<div class="end">${btn('ok','Tirer',{off:!sel.length||out})}${btn('ok','Ne pas tirer',{c:'ghost',v:'none',off:!!out})}</div>`:`${top('Jour '+W.night)}${mid('Le Chasseur vise…',`<p>${nm(W.who)} était le Chasseur et choisit qui emporter.</p>`)}`},
 heir(){return W.turn?`${top('Capitaine')}<h2>Tu étais capitaine. Qui te succède ?</h2>${pick(aliveL())}<div class="end">${btn('ok','Nommer capitaine',{off:!sel.length||out})}</div>`:`${top('Jour '+W.night)}${mid('Un nouveau capitaine',`<p>${nm(W.who)} choisit son successeur.</p>`)}`},
 tie(){return W.turn?`${top('Capitaine')}<h2>Égalité : à toi de trancher</h2>${pick(W.cands)}<div class="end">${btn('ok','Éliminer',{off:!sel.length||out})}${btn('ok','Épargner tout le monde',{c:'ghost',v:'none',off:!!out})}</div>${votes()}`:`${top('Jour '+W.night)}${mid('Égalité',`<p>Entre ${W.cands.map(nm).join(' et ')}. Le capitaine tranche.</p>`)}${votes()}`},
 elect(){return ballot(W.cands?'Égalité : revotez':'Élisez un capitaine','<p>Sa voix comptera double, et il tranchera les égalités.</p>','Voter')},
 vote(){return ballot('Qui est le loup ?',cap(),'Voter contre',1)},
 debate(){return `${top('Jour '+W.night)}<h1>Débat</h1><div class="clock" id="clock"></div>${isHost()?`<div class="seg">${btn('h:clock',W.run?'Pause':'Lancer',{c:''})}${btn('h:more','+ 30 s',{c:''})}</div>`:''}${cap()}<section><h2>${aliveL().length} en vie</h2><p>${aliveL().map(nm).join(', ')}</p></section>${isHost()?`<div class="end">${btn('h:tovote','Passer au vote')}</div>`:''}`},
 end(){return `${top('Fin de partie')}<h1>${{village:'Le village a gagné',loups:'Les loups ont gagné',amoureux:'Les amoureux ont gagné',personne:'Personne ne gagne'}[W.win]}</h1><section>${W.pl.map((p,i)=>`<div class="row">${ic(p.r)}<div><b>${esc(p.n)}</b><small>${R[p.r].n}${W.lovers?.includes(i)?', amoureux':''}</small></div><span>${p.a?'En vie':'Mort'}</span></div>`).join('')}</section><section><h2>Ce qui s’est passé</h2><div>${W.log.map(l=>l[0]==='—'?`<p style="margin-top:10px"><b>${esc(l.slice(2))}</b></p>`:`<p>${esc(l)}</p>`).join('')}</div></section>${hostBar(btn('h:start','Rejouer, mêmes joueurs')+btn('h:lobby','Retour au salon',{c:'ghost'}))}`}
};
const cap=()=>{const i=W.pl.findIndex(p=>p.c);return i>=0?`<p class="soft">Capitaine : <b>${nm(i)}</b>. Sa voix compte double.</p>`:'<p class="soft">En cas d’égalité, personne n’est éliminé.</p>'};
const votes=()=>W.res?.length?`<section><h2>Les votes</h2><div>${W.res.map(([i,x])=>`<p><b>${nm(i)}</b> → ${x==null?'blanc':nm(x)}</p>`).join('')}</div></section>`:'';
function ballot(h,p,b,blank){
 const c=`<p class="soft">${W.n} vote${W.n>1?'s':''} sur ${W.of}</p>`,force=isHost()&&W.n?btn('h:skip','Clore le vote maintenant',{c:'ghost'}):'';
 if(dead())return `${top('Jour '+W.night)}${mid(h,'<p>Les morts ne votent pas.</p>'+c)}<div class="end">${force}</div>`;
 return `${top('Jour '+W.night)}<h1>${h}</h1>${p}${pick(W.cands||aliveL())}${c}${W.voted?`<p><b>Ton vote : ${W.mine==null?'blanc':nm(W.mine)}.</b> Tu peux encore changer.</p>`:''}<div class="end">${btn('ok',b,{off:!sel.length||out})}${blank?btn('ok','Voter blanc',{c:'ghost',v:'none',off:!!out}):''}${force}</div>`;
}
const N={
 voleur(){const f=W.centre.every(x=>x==='loup');return `${top('Voleur')}<h2>Échanger ta carte ?</h2><div class="grid">${W.centre.map((c,i)=>`<button data-a="pick" data-v="${i}" aria-pressed="${sel.includes(i)}">${ic(c)}<br>${R[c].n}</button>`).join('')}</div>${f?'<p>Deux loups : tu es obligé d’en prendre un.</p>':''}<div class="end">${btn('ok','Prendre cette carte',{off:!sel.length||out})}${btn('ok','Rester Voleur',{c:'ghost',v:'none',off:f||out})}</div>`},
 cupidon(){return `${top('Cupidon')}<h2>Choisis deux amoureux</h2><p class="soft">Tu peux te choisir.</p>${pick(aliveL())}<div class="end">${btn('ok','Les unir',{off:sel.length<2||out})}</div>`},
 voyante(){return W.seen?`${top('Voyante')}<h2>${nm(W.seen.i)} est…</h2>${card(W.seen.r)}<div class="end">${btn('ok','Vu, je me rendors',{off:!!out})}</div>`:`${top('Voyante')}<h2>Qui veux-tu sonder ?</h2>${pick(aliveL().filter(i=>i!==W.me))}<div class="end">${btn('ok','Voir son rôle',{off:!sel.length||out})}</div>`},
 salvateur(){return `${top('Salvateur')}<h2>Qui protèges-tu ?</h2>${pick(aliveL().filter(i=>i!==W.last))}<div class="end">${btn('ok','Protéger',{off:!sel.length||out})}</div>`},
 loup(){
  const pack=W.pack.map(p=>p.i),mine=W.pack.find(p=>p.i===W.me),others=W.pack.filter(p=>p.i!==W.me);
  const note=i=>{const w=others.filter(p=>p.x===i);return (i===W.me?'<small>toi</small>':pack.includes(i)?'<small>loup</small>':'')+(w.length?`<small>${w.map(p=>nm(p.i)+(p.ok?' ✓':'')).join(', ')}</small>`:'')};
  return `${top('Loup-Garou')}<h2>Qui dévorez-vous ?</h2>${others.length?`<p class="soft">Avec toi : ${others.map(p=>nm(p.i)).join(', ')}. Validez tous la même victime.</p>`:''}${pick(aliveL(),note)}${sel.length&&pack.includes(sel[0])?'<p><b>Attention : c’est un loup.</b> Si la Sorcière ne le sauve pas, il meurt vraiment.</p>':''}${mine.ok&&!out?`<p><b>Tu as validé : ${mine.x===-1?'personne':nm(mine.x)}.</b> On attend les autres.</p>`:''}<div class="end">${btn('ok','Dévorer',{off:!sel.length||out})}${btn('ok','Personne'+(others.some(p=>p.x===-1)?' (proposé par la meute)':''),{c:'ghost',v:'none',off:!!out})}</div>`},
 sorciere(){const v=W.victim;return `${top('Sorcière')}<h2>${v==null?'Aucune victime cette nuit':v===W.me?'Tu es la victime des loups':nm(v)+' est la victime des loups'}</h2>${v!=null&&W.life?`<button data-a="heal" aria-pressed="${heal}" class="${heal?'go':'ghost'}">${heal?'Potion de vie utilisée':'Utiliser la potion de vie'}</button>`:`<p class="soft">${W.life?'Il te reste la potion de vie.':'Potion de vie déjà utilisée.'}</p>`}${W.death?`<h2>Empoisonner quelqu’un ?</h2>${pick(aliveL().filter(i=>i!==W.me&&i!==v))}`:'<p class="soft">Potion de mort déjà utilisée.</p>'}<div class="end">${btn('ok',sel.length?'Empoisonner '+nm(sel[0]):heal?'Sauver et me rendormir':'Me rendormir',{off:!!out})}</div>`}
};
const nameField=`<label>Ton prénom<input type="text" id="nom" maxlength="16" autocomplete="off" value="${esc(ME.name)}"></label>`;
const home={
 start:()=>`${hero}<header><h1>Loup-garou, chacun son téléphone</h1><p class="soft">Un téléphone mène la partie à voix haute, et chacun joue sur le sien.</p></header><section>${nameField}<p class="err">${homeErr}</p></section><div class="end">${btn('create','Créer une partie')}<p class="soft" style="text-align:center">ou rejoins avec un code</p><div class="seg"><input type="text" id="code" aria-label="Code de la partie" placeholder="Code" maxlength="6" autocapitalize="characters" autocomplete="off">${btn('joincode','Rejoindre',{c:''})}</div></div>`,
 join:()=>`${hero}<header><h1>Rejoins la partie</h1><p class="soft">Code ${esc(room.toUpperCase())}</p></header><section>${nameField}<p class="err">${homeErr}</p></section><div class="end">${btn('enter','Entrer')}${btn('home','Créer ma propre partie',{c:'ghost'})}</div>`,
 wait:()=>`${mid('Connexion…',`<p>On cherche la partie ${esc(room.toUpperCase())}. Vérifie que le téléphone de l’hôte est allumé, sur la page du jeu.</p>`)}<div class="end">${btn('home','Annuler',{c:'ghost'})}</div>`,
 no:()=>`${mid({kick:'L’hôte t’a retiré',plein:'La partie est pleine',encours:'La partie est déjà lancée'}[refused]||'Impossible d’entrer',refused==='encours'?'<p>Tu entreras automatiquement à la prochaine. Si tu jouais déjà et que tu as changé de navigateur, reviens avec exactement le même prénom : tu récupères ta place après quelques secondes.</p>':'')}<div class="end">${refused==='kick'?btn('back','Revenir dans la partie'):''}${btn('home','Retour',{c:'ghost'})}</div>`,
 paused:()=>`${mid('Partie en cours',`<p>${['call','act'].includes(S.step)?'C’est la nuit : tout le monde ferme les yeux. Le rôle en cours sera rappelé.':'Reprends là où vous en étiez, les autres sont toujours dans la partie.'}</p>`)}<div class="end">${btn('h:resume','Reprendre')}${btn('home','Quitter cette partie',{c:'ghost'})}</div>`
};
let stage='start';
const UI={
 set(v){const k=v.step+v.k+(v.seen?1:0)+(v.turn||'');if(k!==lastK){sel=[];heal=false;lastK=k;shown=performance.now();UI.jump=1;if(v.step!=='lobby'&&dlg.open&&v.step!==W?.step)dlg.close()}
  if(v.step==='debate')secAt=Date.now()+v.sec*1000;W=v;UI.draw()},
 draw(){
  const scr=paused?'paused':refused?'no':!W?stage:null,day=!scr&&['report','hunter','elect','heir','tie','debate','vote','end'].includes(W.step);
  document.body.classList.toggle('day',!!day);document.body.classList.toggle('dark',!scr&&W.step==='night'&&!W.turn);
  if(isHost())ambient(!paused&&['call','act'].includes(S.step));
  const y=scrollY,html=scr?home[scr]():T[W.step]();if(html!==UI.html){app.innerHTML=html;UI.html=html}if(UI.jump){scrollTo(0,0);UI.jump=0}else scrollTo(0,y);
  UI.dots();UI.clock();UI.link();
 },
 dots(){if(W?.step==='lobby')document.querySelectorAll('.dot').forEach(d=>{const i=+d.dataset.i;d.classList.toggle('on',!isHost()||!i||Date.now()-(S.P[i]?.seen||0)<10000)})},
 clock(){const e=document.getElementById('clock');if(!e||!W)return;const t=W.run?Math.max(0,Math.ceil((secAt-Date.now())/1000)):W.sec;e.textContent=(t/60|0)+':'+String(t%60).padStart(2,'0')},
 link(){const n=isHost()?hostNet:net,bad=(isHost()&&!paused&&hostNet&&!n.up())||(!isHost()&&W&&(Date.now()-lastB>11000||!n?.up()));document.getElementById('net').hidden=!bad||Date.now()-t00<6000}
};
const t00=Date.now();setInterval(()=>{UI.clock();UI.link()},400);
function menu(){
 dlg.innerHTML=`<div><h2>Menu</h2>${btn('mycard','Revoir ma carte')}${W.love!=null&&W.step!=='lov'?'<p class="soft">Ta carte rappelle aussi de qui tu es amoureux.</p>':''}<p>Dans cette partie :</p><ul>${Object.keys(R).filter(r=>W.comp?.[r]).map(r=>`<li><b>${R[r].n}${W.comp[r]>1?' × '+W.comp[r]:''}</b> : ${R[r].d}</li>`).join('')}</ul>${isHost()?`<h2>Hôte</h2>${['deal','lov','call','act','hunter','heir','tie','elect','vote'].includes(S.step)?btn('h:skip',['call','act'].includes(S.step)?'Passer le rôle en cours':'Passer cette étape',{c:'ghost'}):''}${S.step==='debate'?`<p>Quelqu’un doit partir ?</p><div class="grid">${aliveL().map(i=>`<button data-a="h:leave" data-v="${i}">${nm(i)}</button>`).join('')}</div>`:''}${btn('quit','Arrêter la partie',{c:'ghost'})}`:btn('quitp','Quitter la partie',{c:'ghost'})}${btn('close','Fermer',{c:'ghost'})}</div>`;
 dlg.showModal();
}
const getName=()=>{const n=(document.getElementById('nom')?.value||'').trim();if(!n){homeErr='Entre ton prénom.';ME.name='';return false}ME.name=n;store('me',ME);homeErr='';return true};
const A={
 create(){if(!getName())return;audio();net?.close();net=null;clearInterval(hbT);room=null;store('room',null);H.create(ME.name)},
 joincode(){const c=document.getElementById('code').value.trim().toLowerCase();const ok=getName();if(c.length!==6){homeErr='Le code fait 6 caractères.';return}if(ok)A.go(c)},
 back(){A.go(room)},
 enter(){if(getName())A.go(room)},
 go(c){location.hash=c;stage='wait';join(c)},
 home(){tok++;hush();paused=false;if(S){hostNet?.close();clearInterval(beat);S=null;store('host',null)}net?.close();net=null;clearInterval(hbT);room=null;W=null;refused=null;out=null;store('room',null);history.replaceState(null,'',location.pathname);stage='start';ambient(false);if(dlg.open)dlg.close()},
 async share(){const u=link();try{if(navigator.share)await navigator.share({title:'Loup-garou',text:'Rejoins la partie, code '+W.code.toUpperCase(),url:u});else{await navigator.clipboard.writeText(u);document.querySelector('[data-a=share]').textContent='Lien copié'}}catch{}},
 pick(v){v=+v;const m=W.turn==='cupidon'?2:1;sel=sel.includes(v)?sel.filter(x=>x!==v):m===1?[v]:[...sel,v].slice(-2)},
 heal(){heal=!heal},tap(){},
 ok(v){
  if(out)return;const x=v==='none'?null:sel[0]??null;
  if(W.turn==='loup')return send(v==='none'?-1:x,{ok:true});
  if(W.turn==='cupidon')return send([...sel]);
  if(W.turn==='sorciere')return send(x,{heal});
  if(W.step==='night'&&W.turn==='voyante'&&W.seen)return send(null);
  send(x)},
 menu(){menu()},close(){dlg.close()},
 mycard(){dlg.innerHTML=`<div>${card(W.pl[W.me].r)}${W.love!=null?`<p>Tu es amoureux de <b>${nm(W.love)}</b>.</p>`:''}${btn('close','Cacher')}</div>`},
 quit(){dlg.innerHTML=`<div><h2>Arrêter cette partie ?</h2>${btn('h:lobby','Retour au salon, avec les mêmes joueurs')}${btn('home','Fermer le salon pour tout le monde',{c:'ghost'})}${btn('close','Continuer à jouer',{c:'ghost'})}</div>`},
 quitp(){dlg.innerHTML=`<div><h2>Quitter la partie ?</h2><p>Tu pourras revenir avec le même code et le même prénom.</p>${btn('home','Quitter')}${btn('close','Continuer à jouer',{c:'ghost'})}</div>`}
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled||(W&&performance.now()-shown<400))return;awake();
 const a=b.dataset.a,v=b.dataset.v;
 if(a.startsWith('h:')){if(!S)return;audio();if(dlg.open)dlg.close();HC[a.slice(2)](v);H.push();return}
 if(isHost())audio();A[a](v);if(!['share','tap','menu','close','mycard','quit','quitp'].includes(a)&&!(a==='ok'))UI.draw();
});
dlg.addEventListener('close',()=>{dlg.innerHTML=''});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='nom')document.querySelector('[data-a=enter],[data-a=create]')?.click()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)return;awake();(isHost()?hostNet:net)?.wake();if(isHost()&&ac&&ac.state!=='running')ac.resume().catch(()=>{});hb();
});
window.addEventListener('online',()=>(isHost()?hostNet:net)?.wake());
{
 const h=location.hash.slice(1).toLowerCase(),old=recall('host');
 const code=/^[a-z0-9]{6}$/.test(h)?h:null;
 if(old?.S&&(!code||code===old.S.code)){C={...C,...old.C};S=old.S;S.boot=Date.now();paused=S.step!=='lobby';W=H.view(0);H.open();H.push()}
 else if(code){room=code;if(recall('room')===code&&ME.name){stage='wait';join(code)}else stage='join'}
 UI.draw();
}
