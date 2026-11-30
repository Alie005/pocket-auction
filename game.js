'use strict';
/* Pocket Auction — single-player vs bots. Stage = painted plate (assets/plate.webp) + live UI laid over it in plate pixel coordinates. */
const $app=document.getElementById('app');
const ITEMS={
 painting:{n:'Vintage Painting',s:'Painting',pts:1,w:3,r:'Common',sz:232},
 teapot:{n:'Porcelain Teapot',s:'Teapot',pts:1,w:3,r:'Common',sz:216},
 vase:{n:'Ming Vase',s:'Vase',pts:1,w:3,r:'Common',sz:132},
 clock:{n:'Gilded Pocket Clock',s:'Clock',pts:1,w:3,r:'Common',sz:150},
 key:{n:'Antique Key',s:'Key',pts:1,w:3,r:'Common',sz:196},
 telescope:{n:'Captain’s Telescope',s:'Telescope',pts:1,w:3,r:'Common',sz:214},
 pearls:{n:'Pearl Necklace',s:'Pearl necklace',p:'Pearl necklaces',pts:2,w:2,r:'Uncommon',sz:218},
 ruby:{n:'Blood Ruby',s:'Ruby',p:'Rubies',pts:2,w:1,r:'Rare',sz:190},
 crown_coin:{n:'Royal Crown Coin',s:'Crown coin',pts:2,w:2,r:'Rare',sz:172}};
/* characters: bubble colour, leaderboard row colour, tag icon */
const CH=[{name:'Alex',style:'aggressive',bub:'#3b2d4d',row:'#c3e4a6',ico:'crown'},{name:'Zuri',style:'bluffer',bub:'#2d5240',row:'#ffe39a',ico:'star'},{name:'Mwangi',style:'cautious',bub:'#26406b',row:'#d3e0f3',ico:'bluestar'},{name:'Njeri',style:'aggressive',bub:'#55295f',row:'#f6cfe2',ico:'diamond'}];
const THEMES={crimson:{n:'Crimson Hall',cost:0},midnight:{n:'Midnight Velvet',cost:40},emerald:{n:'Emerald Salon',cost:60}};
const ROUNDS=6,COINS=10,CHAIRS={2:[325,905],3:[115,325,905],4:[115,325,905,1115]};
const W=1230,H=725,ANCHOR=[615,553];
const L=x=>(x/W*100).toFixed(3)+'%',T=y=>(y/H*100).toFixed(3)+'%',S=s=>(s/W*100).toFixed(3)+'cqw';
const box=(x,y,w,h)=>`left:${L(x)};top:${T(y)};width:${L(w)};height:${T(h)}`;
const img=t=>`assets/items/${t}.png`,ui=n=>`assets/ui/${n}.png`,pl=t=>ITEMS[t].p||ITEMS[t].s+'s';
const ic=(n,c='')=>`<img class="ic ${c}" src="${ui(n)}" alt="">`;
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const wset=k=>{const o=[];while(o.length<k)o.push(pick(Object.keys(ITEMS).filter(x=>!o.includes(x)).flatMap(x=>Array(ITEMS[x].w).fill(x))));return o};

/* ---------- profile / persistence ---------- */
const KEY='pocketAuction.v2';
const DEF={name:'',av:0,gold:30,xp:0,owned:{},matches:0,wins:0,pts:0,league:{Alex:14,Zuri:11,Mwangi:9,Njeri:6},h2h:{},hist:[],theme:'crimson',themes:['crimson'],sfx:true,auto:true,timer:15,rivals:3,hard:false,rivalStyle:'calm',featured:null};
let P;try{P=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){P=Object.assign({},DEF)}
P.rivalStyle=P.rivalStyle|| (P.hard?'sharp':'calm');
if(!P.featured)P.featured=wset(4);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
const lvl=()=>1+Math.floor(P.xp/50);

/* ---------- sound ---------- */
let AC;
function beep(f,d=.08,t='sine',v=.06){if(!P.sfx)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=t;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(AC.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.stop(AC.currentTime+d)}catch(e){}}
const sfx={tick:()=>beep(880,.05,'square',.025),last:()=>beep(1320,.14,'square',.05),gavel:()=>{beep(150,.22,'triangle',.25);beep(90,.3,'sine',.2)},win:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.22,'triangle',.07),i*120)),tap:()=>beep(600,.05,'triangle',.04)};

/* ---------- shell ---------- */
let screen='title',tab='auction',G=null,modal=null,profileOpen=false,controlOpen=null;
function show(s,t){screen=s;if(t)tab=t;modal=null;profileOpen=false;controlOpen=null;render()}
function openModal(m){modal=m;if(screen==='match'){const o=document.getElementById('mod');if(o)o.remove();$app.insertAdjacentHTML('beforeend',`<div id="mod">${modalHTML()}</div>`)}else render()}
function closeModal(){modal=null;const o=document.getElementById('mod');if(o)o.remove();if(screen!=='match')render()}
function render(){
 const shelfTimes=screen==='lobby'?[...document.querySelectorAll('.shelf-track')].map(el=>el.getAnimations()[0]?.currentTime):[];
 document.body.dataset.theme=P.theme;document.body.dataset.screen=screen;
 $app.innerHTML=({title,profile,lobby,match,final})[screen]()+(modal&&screen!=='match'?modalHTML():'');
 if(screen==='match')mountMatch();
 if(screen==='lobby')document.querySelectorAll('.shelf-track').forEach((el,i)=>{const a=el.getAnimations()[0];if(a&&shelfTimes[i]!=null)a.currentTime=shelfTimes[i]});
}
const topbar=()=>`<header class="top"><img class="logo" src="${ui('logo')}" alt="Pocket Auction"><div class="gold-balance">${ic('coin')}<span><b>${P.gold}</b><small>Gold</small></span></div><button class="ib" data-a="help" aria-label="How to play">${ic('help')}</button><button class="ib" data-a="settings" aria-label="Settings">${ic('gear')}</button></header>`;

function title(){return `<main class="title"><div class="spot"></div><img class="orb o1" src="${img('ruby')}" alt=""><img class="orb o2" src="${img('pearls')}" alt=""><img class="orb o3" src="${img('key')}" alt="">
 <img class="logoimg" src="${ui('logo')}" alt="Pocket Auction"><div class="hero"><img src="${img('crown_coin')}" alt=""></div>
 <p class="tag">Outbid. Outwit. Outcollect.</p><button class="btn big" data-a="start">${ic('gavel_btn','bi')}PLAY</button><small class="fine">Single-player prototype · online rooms coming later</small></main>`}

let draft={name:'',av:0};
function profile(){return `<main class="reg"><div class="ticket"><img class="logo2" src="${ui('logo')}" alt=""><h2>Bidder Registration</h2><p>Every bidder needs a paddle. Pick yours.</p>
 <label>Your name<input id="nm" maxlength="12" value="${draft.name}" placeholder="e.g. Sam" autocomplete="off"></label>
 <div class="avs" role="radiogroup" aria-label="Avatar">${[0,1,2,3].map(i=>`<button class="pickav ${draft.av===i?'on':''}" data-a="pickav" data-v="${i}" role="radio" aria-checked="${draft.av===i}">${avatarSVG(i)}<small>${CH[i].name}</small></button>`).join('')}</div>
 <button class="btn big" data-a="register">Get my paddle</button></div></main>`}

function lobby(){
 const tabs=[['auction','nav_auction','Auction'],['collection','nav_book','My Collection'],['friends','nav_friends','Friends'],['league','nav_trophy','Leagues'],['shop','nav_shop','Shop']];
 const body={auction:lobbyAuction,collection:lobbyCollection,friends:lobbyFriends,league:lobbyLeague,shop:lobbyShop}[tab]();
 return `<main class="lobby">${topbar()}<section class="lbody lbody-${tab}">${body}</section><nav class="nav">${tabs.map(([k,i,n])=>`<button class="${tab===k?'on':''}" data-a="tab" data-v="${k}">${ic(i)}<span>${n}</span></button>`).join('')}</nav></main>`}
function lobbyAuction(){
 const last=P.hist[0];
 const moving=[...P.featured],rolling=[...moving,...moving,...moving];
 const styleOptions=[['Calm & measured','calm'],['Sharp & competitive','sharp'],['Bold bluffer','bluffer'],['Careful strategist','cautious']];
 const career=profileOpen?`<div id="career-popover" class="profile-popover" role="dialog" aria-label="${P.name}'s career"><h3>${P.name}'s career</h3><div class="stats"><div><b>${P.matches}</b><small>Matches</small></div><div><b>${P.wins}</b><small>Wins</small></div><div><b>${P.pts}</b><small>League pts</small></div><div><b>${Object.values(P.owned).reduce((a,b)=>a+b,0)}</b><small>Items won</small></div></div>${last?`<p class="note">Last match: ${last.rank===1?'Won':'Finished #'+last.rank} with ${last.score} pts (+${last.gold} gold)</p>`:'<p class="note">No matches yet. Your first win is waiting.</p>'}</div>`:'';
 return `<div class="profile-anchor"><button class="profile-pfp" data-a="toggleprofile" aria-label="Show ${P.name}'s profile" aria-expanded="${profileOpen}" aria-controls="career-popover"><span class="mini big">${avatarSVG(P.av)}</span></button><div class="prof-copy"><b>${P.name}</b><small>Level ${lvl()} · ${P.xp%50}/50 XP</small></div>${career}</div>
 <div class="auction-heading"><h2>Next Auction</h2></div>
 <div class="card hero2"><div class="shelf" aria-label="Rolling auction items"><div class="shelf-track">${rolling.map((t,i)=>`<figure style="--i:${i}"><img src="${img(t)}" alt="${ITEMS[t].n}"><figcaption>${ITEMS[t].s}</figcaption></figure>`).join('')}</div></div>
 <div class="auction-controls"><div class="control-pills"><div class="control-group"><div class="control-row"><button class="control-pill" data-a="togglecontrol" data-v="rivals" aria-expanded="${controlOpen==='rivals'}">Rivals</button></div></div><div class="control-group"><div class="control-row"><button class="control-pill" data-a="togglecontrol" data-v="style" aria-expanded="${controlOpen==='style'}">Rival style</button></div></div></div>${controlOpen==='rivals'?`<div class="control-panel slider-panel"><label for="rival-range"><span>Min players</span><span>Max players</span></label><div class="fine-tune"><button class="mini-step" data-a="rivalsstep" data-v="-1" aria-label="Fewer players">−</button><input id="rival-range" type="range" min="1" max="3" step="1" value="${P.rivals}" data-a="rivals" aria-label="Players"><button class="mini-step" data-a="rivalsstep" data-v="1" aria-label="More players">+</button></div><div class="range-labels"><span>2 players</span><span>4 players</span></div></div>`:controlOpen==='style'?`<div class="control-panel style-panel"><label for="style-select">Style</label><select id="style-select" data-a="style">${styleOptions.map(([label,value])=>`<option value="${value}" ${P.rivalStyle===value?'selected':''}>${label}</option>`).join('')}</select></div>`:''}</div></div>
 <button class="btn big lobby-enter" data-a="play">${ic('gavel_btn','bi')}Enter the auction hall</button>`}
function lobbyCollection(){
 const tot=Object.keys(ITEMS).filter(t=>P.owned[t]).length;
 return `<div class="card"><h2>My Collection</h2><p>${tot} of ${Object.keys(ITEMS).length} treasures discovered. Win lots in auctions to fill the cabinet.</p></div>
 <div class="grid">${Object.keys(ITEMS).map(t=>{const n=P.owned[t]||0;return `<article class="item ${n?'':'lock'}"><img src="${img(t)}" alt="${n?ITEMS[t].n:'Undiscovered item'}"><h4>${n?ITEMS[t].n:'???'}</h4><small>${ITEMS[t].r} · ${ITEMS[t].pts} pt${ITEMS[t].pts>1?'s':''}</small><span class="count">×${n}</span></article>`}).join('')}</div>`}
function lobbyFriends(){
 return `<div class="card"><h2>Friends</h2><p>Your rivals at the auction house. Online friends and invites arrive with multiplayer.</p>
 ${CH.map((c,i)=>{const h=P.h2h[c.name]||{w:0,l:0};return `<div class="lrow" style="background:${c.row}"><span class="mini">${avatarSVG(i)}</span><span class="nm">${c.name}<small>${c.style}</small></span><b>${h.w}–${h.l}<small>you vs them</small></b></div>`}).join('')}
 <button class="btn ghost" disabled style="margin-top:12px">Invite a friend · coming soon</button></div>`}
function lobbyLeague(){
 const rows=Object.entries(P.league).map(([n,p])=>({n,p,me:0})).concat([{n:P.name,p:P.pts,me:1}]).sort((a,b)=>b.p-a.p);
 const medal=i=>i<3?ic('medal'+(i+1)):`<b class="rk">${i+1}</b>`;
 return `<div class="card"><h2>${ic('trophy','ti')}Season 1 League</h2><p>Finish matches to earn league points: 10 / 6 / 3 / 1 for 1st to 4th.</p>
 ${rows.map((r,i)=>{const bi=CH.findIndex(b=>b.name===r.n);return `<div class="lrow ${r.me?'me':''}" ${bi>=0?`style="background:${CH[bi].row}"`:''}><span class="rkw">${medal(i)}</span><span class="mini">${avatarSVG(r.me?P.av:bi)}</span><span class="nm">${r.n}${r.me?' (you)':''}</span><b>${r.p}<small>pts</small></b></div>`}).join('')}</div>
 <div class="card"><h3>Recent matches</h3>${P.hist.length?P.hist.map(h=>`<div class="lrow"><b class="rk">#${h.rank}</b><span class="nm">${h.players} players · ${h.score} pts</span><b>+${h.gold}</b></div>`).join(''):'<p class="note">Nothing yet.</p>'}</div>`}
function lobbyShop(){
 return `<div class="card"><h2>Room Themes</h2><p>Re-colour the auction hall. Earn Gold by finishing matches.</p></div>
 ${Object.entries(THEMES).map(([k,t])=>{const own=P.themes.includes(k);return `<div class="card theme th-${k}"><div class="swatch"></div><div class="tx"><h3>${t.n}</h3><small>${own?(P.theme===k?'Equipped':'Owned'):t.cost+' Gold'}</small></div>
 <button class="btn sm ${own?'y':''}" data-a="theme" data-v="${k}" ${P.theme===k||(!own&&P.gold<t.cost)?'disabled':''}>${P.theme===k?'Equipped':own?'Equip':'Buy'}</button></div>`}).join('')}`}

function modalHTML(){
 if(modal==='help')return `<div class="modal"><div class="card mc"><h2>How to play</h2><ol><li>Each round one item goes on the podium. Bid in secret before the clock hits zero.</li><li>Highest bid wins and pays it. A tie withdraws the item.</li><li>You hold <b>10 coins</b> for all 6 rounds.</li><li>Your secret goal (like “3 paintings”) earns a big bonus.</li><li>Score = item points + goal bonus + 1 point per 2 spare coins.</li></ol><button class="btn" data-a="close">Got it</button></div></div>`;
 if(modal==='pause')return `<div class="modal"><div class="card mc"><h2>Paused</h2><button class="btn" data-a="close">Resume</button><button class="btn y" data-a="help">How to play</button><button class="btn ghost" data-a="quit">Quit match</button></div></div>`;
 return `<div class="modal"><div class="card mc"><h2>Settings</h2>
 <label class="tg">Sound effects<button class="chip ${P.sfx?'on':''}" data-a="sfx">${P.sfx?'On':'Off'}</button></label>
 <label class="tg">Auto-start next round<button class="chip ${P.auto?'on':''}" data-a="auto">${P.auto?'On':'Off'}</button></label>
 ${screen==='match'?'':`<div class="tg">Bid timer<div class="seg">${[10,15,20].map(s=>`<button class="${P.timer===s?'on':''}" data-a="timer" data-v="${s}">${s}s</button>`).join('')}</div></div><button class="btn y" data-a="editprof">Change name / avatar</button><button class="btn ghost" data-a="reset">Reset all progress</button>`}<button class="btn" data-a="close">Done</button></div></div>`}

/* ---------- match setup ---------- */
function startMatch(){
 const n=P.rivals+1,feat=P.featured;
 const bag=feat.flatMap(x=>Array(ITEMS[x].w).fill(x)),deck=Array.from({length:ROUNDS},()=>pick(bag));
 const cnt=t=>deck.filter(d=>d===t).length,types=feat.filter(t=>cnt(t)>=2),used=new Set();
 const goal=()=>{let pool=types.filter(t=>!used.has(t));if(!pool.length)pool=types;const t=pick(pool);used.add(t);const k=cnt(t)>=3&&Math.random()<.5?3:2;return{t,n:k,bonus:k===3?9:6}};
 const bots=[0,1,2,3].filter(i=>i!==P.av).slice(0,n-1).map(i=>({name:CH[i].name,av:i,human:false,style:CH[i].style}));
 const me={name:P.name,av:P.av,human:true};
 const players=(n===2?[me,bots[0]]:[bots[0],me].concat(bots.slice(1)));
 players.forEach((p,i)=>Object.assign(p,{x:CHAIRS[n][i],coins:COINS,items:[],bid:0,locked:false,goal:goal()}));
 G={players,me:players.indexOf(me),deck,round:0,state:'intro',sec:P.timer,bid:0,timers:[],T:P.timer};
 screen='match';modal=null;render();
}
const at=(fn,ms)=>{const h=setTimeout(fn,ms);G&&G.timers.push(h);return h};
function stopTimers(){if(!G)return;G.timers.forEach(clearTimeout);clearInterval(G.iv);G.timers=[]}
const gcnt=(p,t)=>p.items.filter(x=>x===t).length,gdone=p=>gcnt(p,p.goal.t)>=p.goal.n,ipts=p=>p.items.reduce((s,t)=>s+ITEMS[t].pts,0);
const live=p=>ipts(p)+Math.floor(p.coins/2),total=p=>live(p)+(gdone(p)?p.goal.bonus:0);

/* ---------- match screen ---------- */
function match(){return `<main class="match"><section class="stage" id="stage"><div class="bg"></div><div class="glow" style="left:${L(615)};top:${T(430)}"></div><div id="lotwrap"></div><div id="seats"></div><div id="plates"></div>
 <div class="hudp" style="${box(380,14,470,98)}">${ic('coin')}<span class="c"><b id="mycoins">10</b><small>Your Coins</small></span><i class="div"></i>${ic('gavel')}<b class="rdn" id="rdno">Round 1/${ROUNDS}</b></div>
 <button class="ib hb" data-a="help" aria-label="How to play" style="${box(930,26,74,74)}">${ic('help')}</button><button class="ib hb" data-a="settings" aria-label="Settings" style="${box(1030,26,74,74)}">${ic('gear')}</button><button class="ib hb" data-a="pause" aria-label="Pause" style="${box(1130,26,74,74)}">${ic('menu')}</button>
 <div class="banner" style="${box(430,145,370,96)}">${ic('laurel_l','lL')}<span><small>Current Item</small><b id="iname"></b></span>${ic('laurel_r','lR')}</div>
 <div class="clk" id="board" style="${box(858,158,268,152)}"><div class="row">${ic('stopwatch')}<div class="led">${clockSVG()}</div></div><p id="bsub">Get ready…</p></div>
 <div class="stamp" id="stamp"></div></section><section class="panel" id="panel"></section></main>`}

function mountMatch(){
 document.getElementById('seats').innerHTML=G.players.map((p,i)=>{const c=CH[p.av];return `<div class="seat ${p.human?'you':''}" id="s${i}" style="left:${L(p.x)};top:${T(332)};width:${S(215)}"><div class="bub" style="--b:${c.bub}">${ic(c.ico)}<b>${p.name}</b><span class="sc">${ic('coin')}<em>${p.coins}</em></span></div><div class="av">${avatarSVG(p.av)}</div><div class="think" id="t${i}"></div></div>`}).join('');
 document.getElementById('plates').innerHTML=G.players.map((p,i)=>`<div class="plate" id="p${i}" style="left:${L(p.x)};top:${T(646)}"></div>`).join('');
 beginRound();
}
function stamp(txt,cls='',ms=1200){const s=document.getElementById('stamp');if(!s)return;s.className='stamp';void s.offsetWidth;s.className='stamp show '+cls;s.textContent=txt;at(()=>s.classList.remove('show'),ms)}
function setClock(sec){const b=document.getElementById('board');if(!b)return;setSegs(b,String(Math.max(0,sec)).padStart(4,'0'));b.classList.toggle('hot',sec<=5&&sec>0&&G.state==='bidding');b.classList.toggle('zero',sec<=0)}
const bsub=t=>{const e=document.getElementById('bsub');if(e)e.textContent=t};
function showLot(t){
 const w=document.getElementById('lotwrap'),z=ITEMS[t].sz;
 w.innerHTML=`<div class="lsh" style="left:${L(ANCHOR[0])};top:${T(ANCHOR[1]-2)};width:${S(z*.82)}"></div><img class="lot" src="${img(t)}" alt="${ITEMS[t].n}" style="left:${L(ANCHOR[0])};top:${T(ANCHOR[1]+2)};width:${S(z)}">`;
}
function seatUp(i){const p=G.players[i],e=document.getElementById('s'+i);if(!e)return;e.querySelector('.sc em').textContent=p.coins;
 const th=document.getElementById('t'+i);th.className='think'+(p.locked?' ok':G.state==='bidding'?' dots':'');th.innerHTML=p.locked&&G.state==='bidding'?'✓':G.state==='bidding'?'<i></i><i></i><i></i>':'';
 const pe=document.getElementById('p'+i);if(G.state==='bidding'||G.state==='intro'||G.state==='timeup'){pe.className='plate show wait';pe.innerHTML=`Bid: ${p.locked&&G.state!=='intro'?'✓':'?'}`}
 if(i===G.me)document.getElementById('mycoins').textContent=p.coins}

function beginRound(){
 const t=G.deck[G.round];
 G.state='intro';G.bid=0;G.players.forEach(p=>{p.bid=0;p.locked=false;p.lockAt=rnd(3,Math.max(4,G.T-2))});
 document.getElementById('rdno').textContent=`Round ${G.round+1}/${ROUNDS}`;
 document.getElementById('iname').textContent=ITEMS[t].n;
 showLot(t);document.getElementById('stage').classList.remove('sold');document.querySelectorAll('.seat').forEach(e=>e.classList.remove('win'));
 setClock(G.T);bsub('Get ready…');G.players.forEach((_,i)=>seatUp(i));renderPanel();
 stamp(`ROUND ${G.round+1}`,'',1400);at(startBidding,1700);
}
function startBidding(){G.state='bidding';G.sec=G.T;bsub('Place your bid!');G.players.forEach((_,i)=>seatUp(i));renderPanel();if(!G.paused)runClock()}
function runClock(){
 clearInterval(G.iv);
 G.iv=setInterval(()=>{G.sec--;setClock(G.sec);const b=document.getElementById('board');b.classList.remove('tick');void b.offsetWidth;b.classList.add('tick');G.sec<=5&&G.sec>0?sfx.last():sfx.tick();
  const el=G.T-G.sec;G.players.forEach((p,i)=>{if(!p.human&&!p.locked&&el>=p.lockAt){p.locked=true;seatUp(i)}});
  if(G.sec<=0||G.players.every(p=>p.locked))endBidding(G.sec<=0)},1000);
}
function endBidding(timeUp){
 clearInterval(G.iv);G.state='timeup';const me=G.players[G.me];
 if(!me.locked){me.bid=G.bid;me.locked=true}
 setClock(timeUp?0:G.sec);bsub(timeUp?'Time’s up!':'All bids in!');stamp(timeUp?'TIME’S UP!':'ALL BIDS IN!','bad',1100);sfx.gavel();
 G.players.forEach((p,i)=>{if(!p.human)p.bid=botBid(p);seatUp(i)});renderPanel();at(reveal,1300);
}
function botBid(p){
 const t=G.deck[G.round],left=ROUNDS-G.round-1,g=p.goal,want=t===g.t&&gcnt(p,t)<g.n,hard=P.hard;
 const mult={cautious:.7,aggressive:1.25,bluffer:1}[p.style];let b;
 if(want){const need=Math.max(1,Math.min(g.n-gcnt(p,t),left+1));b=p.coins/need*(hard?.6+Math.random()*.3:.45+Math.random()*.7)*mult}
 else if(p.style==='bluffer'&&Math.random()<.35)b=rnd(3,6);else b=Math.random()<.5?rnd(0,2):rnd(1,3);
 if(ITEMS[t].pts>1&&!want&&hard)b+=1;
 return Math.max(0,Math.min(p.coins,Math.round(b)));
}
function reveal(){
 G.state='reveal';bsub('Revealing bids…');
 G.players.forEach((p,i)=>at(()=>{const e=document.getElementById('p'+i);e.className='plate show';e.innerHTML=`${ic('coin')}<b>Bid: ${p.bid}</b>`;sfx.tick()},i*450+200));
 at(resolve,G.players.length*450+700);
}
function resolve(){
 const t=G.deck[G.round],ps=G.players,top=Math.max(...ps.map(p=>p.bid)),tied=ps.filter(p=>p.bid===top);let w=null,msg;
 if(top===0)msg='No bids. The item goes unsold.';
 else if(tied.length>1)msg=`${tied.map(p=>p.human?'You':p.name).join(' & ')} tied at ${top}. Item withdrawn.`;
 else{w=tied[0];w.coins-=top;w.items.push(t);msg=`${w.human?'You win':w.name+' wins'} the ${ITEMS[t].n} for ${top} coin${top>1?'s':''}!`;
  if(w.human){P.owned[t]=(P.owned[t]||0)+1;save()}}
 G.last={w,msg,t,bids:ps.map(p=>({n:p.human?'You':p.name,b:p.bid,w:p===w}))};
 const stage=document.getElementById('stage');
 if(w){const s=document.getElementById('s'+ps.indexOf(w));s.classList.add('win');stage.style.setProperty('--dx',((w.x-ANCHOR[0])/W*100).toFixed(2)+'cqw');stage.classList.add('sold');stamp('SOLD!','good',1400);sfx.win();
  const pe=document.getElementById('p'+ps.indexOf(w));pe.classList.add('gold')}
 else stamp('NO SALE','bad',1400);
 sfx.gavel();bsub(w?'Sold!':'No sale');ps.forEach((_,i)=>seatUp(i));at(showResult,1900);
}
function showResult(){G.state='result';renderPanel();if(P.auto)startAuto()}
function startAuto(){let s=6;const go=()=>{const b=document.getElementById('nextbtn');if(!b||G.state!=='result')return;b.querySelector('em').textContent=s;if(s<=0){nextRound();return}s--;at(go,1000)};go()}
function nextRound(){stopTimers();G.round++;G.round>=ROUNDS?finishMatch():beginRound()}

function renderPanel(){
 const me=G.players[G.me],el=document.getElementById('panel');if(!el)return;
 if(G.state==='result'){const L_=G.last,last=G.round>=ROUNDS-1;
  el.className='panel result';el.innerHTML=`<div class="card rc"><h3>Round ${G.round+1} result</h3><div class="winrow">${L_.w?`<span class="mini big">${avatarSVG(L_.w.av)}</span>`:'<span class="mini big">?</span>'}<div><b>${L_.w?(L_.w.human?'You':L_.w.name):'No winner'}</b><p>${L_.msg}</p></div><img src="${img(L_.t)}" alt=""></div>
  <div class="bids">${L_.bids.map(b=>`<span class="${b.w?'w':''}">${b.n} <b>${b.b}</b></span>`).join('')}</div>
  <button class="btn go" id="nextbtn" data-a="next">${ic('gavel_btn','bi')}${last?'See final results':'Play next round'}${P.auto?' (<em>6</em>)':''}</button></div>
  <div class="card goalc">${goalHTML(me)}</div><div class="card lbc">${lbHTML()}</div>`;return}
 const dis=G.state!=='bidding'||me.locked;el.className='panel';
 el.innerHTML=`<div class="card bidc"><h3>Your Bid</h3><div class="stepper"><button class="sbtn" data-a="dec" ${dis?'disabled':''} aria-label="Lower bid">−</button><div class="val">${ic('coin')}<b id="bidv">${G.bid}</b></div><button class="sbtn" data-a="inc" ${dis?'disabled':''} aria-label="Raise bid">+</button></div>
 <p class="left">You will have: <b id="leftv">${me.coins-G.bid}</b> coins left</p><button class="btn go" data-a="submit" ${dis?'disabled':''}>${ic('gavel_btn','bi')}${me.locked?'Bid locked':'Submit Bid'}</button></div>
 <div class="card goalc">${goalHTML(me)}</div><div class="card lbc">${lbHTML()}</div>`;
}
const goalHTML=p=>`<h3 class="ph">${ic('target')}Your Collection Goal</h3><div class="gbody"><div class="gframe"><img src="${img(p.goal.t)}" alt="${ITEMS[p.goal.t].n}"></div><div><small>Collect</small><b>${p.goal.n} ${pl(p.goal.t)}</b><div class="prog">${Math.min(gcnt(p,p.goal.t),p.goal.n)} / ${p.goal.n}</div></div></div>`;
const lbHTML=()=>`<h3>${ic('trophy','ti')}Leaderboard</h3>`+G.players.map(p=>({p,s:live(p)})).sort((a,b)=>b.s-a.s).map((r,i)=>`<div class="lrow ${r.p.human?'me':''}" style="background:${CH[r.p.av].row}"><span class="rkw">${i<3?ic('medal'+(i+1)):`<b class="rk">${i+1}</b>`}</span>${ic(CH[r.p.av].ico,'ti')}<span class="nm">${r.p.name}</span><b>${r.s}<small>pts</small></b></div>`).join('');

/* ---------- final ---------- */
function finishMatch(){
 stopTimers();const ps=G.players.map(p=>Object.assign(p,{score:total(p)})).sort((a,b)=>b.score-a.score||b.coins-a.coins||b.items.length-a.items.length);
 const me=G.players[G.me],rank=ps.indexOf(me)+1,gt=gdone(me),pts=[10,6,3,1];
 const gold=8+(rank===1?20:rank===2?10:0)+(gt?10:0),xp=10+(rank===1?20:0)+(gt?10:0);
 ps.forEach((p,i)=>{if(!p.human){P.league[p.name]=(P.league[p.name]||0)+pts[i];const h=P.h2h[p.name]=P.h2h[p.name]||{w:0,l:0};me.score>p.score?h.w++:h.l++}});
 P.pts+=pts[rank-1];P.gold+=gold;P.xp+=xp;P.matches++;if(rank===1)P.wins++;P.hist.unshift({rank,score:me.score,players:ps.length,gold});P.hist=P.hist.slice(0,6);P.featured=wset(4);save();
 G.res={ps,rank,gold,xp,lp:pts[rank-1],gt};screen='final';modal=null;render();if(rank===1)sfx.win();
}
function final(){
 const {ps,rank,gold,xp,lp,gt}=G.res,w=ps[0],order=[1,0,2,3].filter(i=>ps[i]);
 return `<main class="final"><div class="spot"></div><img class="logo2 w" src="${ui('logo')}" alt=""><h1>${w.human?'You win the auction!':w.name+' wins the auction!'}</h1><p class="sub">${rank===1?'A masterful performance.':`You finished #${rank}.`}</p>
 <div class="pod">${order.map(i=>`<div class="step s${i+1}"><div class="who">${i===0?`<img class="trophy" src="${img('crown_coin')}" alt="">`:''}<span class="mini big">${avatarSVG(ps[i].av)}</span><b>${ps[i].human?'You':ps[i].name}</b></div><div class="blk"><b>${i+1}</b><small>${ps[i].score} pts</small></div></div>`).join('')}</div>
 <div class="card"><h3>Scoreboard</h3>${ps.map((p,i)=>`<div class="frow ${p.human?'me':''}"><b class="rk">${i+1}</b><span class="mini">${avatarSVG(p.av)}</span><div class="nm"><b>${p.human?'You':p.name}</b><small>${p.items.length} item${p.items.length===1?'':'s'} (${ipts(p)} pts) · goal ${gdone(p)?'done +'+p.goal.bonus:'missed'} · ${p.coins} coins left</small><div class="got">${p.items.map(t=>`<img src="${img(t)}" alt="${ITEMS[t].n}">`).join('')||'<small>nothing won</small>'}</div></div><b>${p.score}</b></div>`).join('')}</div>
 <div class="card rew"><h3>Rewards</h3><div class="stats"><div><b>+${gold}</b><small>Gold</small></div><div><b>+${xp}</b><small>XP</small></div><div><b>+${lp}</b><small>League pts</small></div></div>${gt?'<p class="note">Goal completed: bonus earned!</p>':''}</div>
 <div class="btns"><button class="btn" data-a="again">Play again</button><button class="btn y" data-a="lobby">Back to lobby</button></div></main>`}

/* ---------- actions ---------- */
const ACT={
 start(){sfx.tap();P.name?show('lobby','auction'):(draft={name:'',av:0},show('profile'))},
 pickav(v){draft.name=document.getElementById('nm').value;draft.av=+v;render();document.getElementById('nm').focus()},
 register(){const n=document.getElementById('nm').value.trim();if(!n){document.getElementById('nm').focus();return}P.name=n;P.av=draft.av;save();show('lobby','auction')},
 tab(v){tab=v;profileOpen=false;controlOpen=null;render()},toggleprofile(){profileOpen=!profileOpen;render()},togglecontrol(v){controlOpen=controlOpen===v?null:v;render()},rivals(v){setRivals(v)},rivalsstep(v){setRivals(P.rivals+ +v)},style(v){P.rivalStyle=v;P.hard=v!=='calm'&&v!=='cautious';save()},hard(v){P.hard=!!+v;P.rivalStyle=P.hard?'sharp':'calm';save();render()},
 play(){startMatch()},again(){startMatch()},lobby(){show('lobby','auction')},
 theme(v){if(P.themes.includes(v))P.theme=v;else if(P.gold>=THEMES[v].cost){P.gold-=THEMES[v].cost;P.themes.push(v);P.theme=v}save();render()},
 help(){openModal('help')},settings(){openModal('settings')},
 sfx(){P.sfx=!P.sfx;save();screen==='match'?openModal('settings'):render()},auto(){P.auto=!P.auto;save();screen==='match'?openModal('settings'):render()},timer(v){P.timer=+v;save();render()},
 editprof(){draft={name:P.name,av:P.av};show('profile')},
 reset(){if(confirm('Erase all progress?')){localStorage.removeItem(KEY);P=Object.assign({},DEF,{featured:wset(4),owned:{},hist:[],h2h:{},themes:['crimson'],league:{Alex:14,Zuri:11,Mwangi:9,Njeri:6}});show('title')}},
 pause(){if(G.state==='bidding')clearInterval(G.iv);G.paused=true;openModal('pause')},
 close(){if(G&&G.paused&&modal==='help'){openModal('pause');return}if(G&&G.paused){G.paused=false;closeModal();if(G.state==='bidding')runClock();else if(G.state==='result'&&P.auto)startAuto();return}closeModal()},
 quit(){stopTimers();G=null;show('lobby','auction')},
 inc(){const me=G.players[G.me];if(G.state==='bidding'&&!me.locked&&G.bid<me.coins){G.bid++;sfx.tap();bidUp()}},
 dec(){const me=G.players[G.me];if(G.state==='bidding'&&!me.locked&&G.bid>0){G.bid--;sfx.tap();bidUp()}},
 submit(){const me=G.players[G.me];if(G.state!=='bidding'||me.locked)return;me.bid=G.bid;me.locked=true;sfx.gavel();seatUp(G.me);renderPanel();if(G.players.every(p=>p.locked))at(()=>endBidding(false),500)},
 next(){if(G.state==='result')nextRound()}
};
function setRivals(v){P.rivals=Math.max(1,Math.min(3,+v));save();const range=document.getElementById('rival-range');if(range)range.value=P.rivals}
function bidUp(){const me=G.players[G.me];document.getElementById('bidv').textContent=G.bid;document.getElementById('leftv').textContent=me.coins-G.bid}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled||b.matches('input,select'))return;const f=ACT[b.dataset.a];if(f)f(b.dataset.v??b.value)});
document.addEventListener('change',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=ACT[b.dataset.a];if(f)f(b.value)});
document.addEventListener('input',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=ACT[b.dataset.a];if(f)f(b.value)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='nm')ACT.register()});
render();
