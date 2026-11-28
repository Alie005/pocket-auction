/* Procedural art: bidder avatars, crowd, 7-segment clock. Item art lives in assets/items/*.png */
const O='#3a2418';
const AV=[
 {nm:'Alex',skin:'#8b5a3a',hair:'#241610',top:'#4aa86a',dk:'#2f7a49',hs:'curl',hood:1},
 {nm:'Zuri',skin:'#7d4b30',hair:'#1d130e',top:'#f2b632',dk:'#c58a12',hs:'bun',hoop:1},
 {nm:'Mwangi',skin:'#6c422a',hair:'#1b110c',top:'#3b6fd9',dk:'#2548a0',hs:'short',hood:1,glass:1},
 {nm:'Njeri',skin:'#9a6742',hair:'#271710',top:'#9a5cd1',dk:'#6d3a9e',hs:'puff',hoop:1,band:'#e65aa8'}];
function avatarSVG(i){
 const a=AV[i%4],S=`stroke="${O}" stroke-width="2.5" stroke-linejoin="round"`;
 let back='',front='';
 if(a.hs==='bun') back=`<circle cx="50" cy="12" r="11" fill="${a.hair}" ${S}/><path d="M27 42Q18 62 25 84M73 42Q82 62 75 84" stroke="${a.hair}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
 if(a.hs==='puff') back=`<circle cx="28" cy="24" r="13" fill="${a.hair}" ${S}/><circle cx="72" cy="24" r="13" fill="${a.hair}" ${S}/><circle cx="50" cy="15" r="17" fill="${a.hair}" ${S}/>`;
 if(a.hs==='curl'){front=[30,38,46,54,62,70].map((x,k)=>`<circle cx="${x}" cy="${k%2?20:23}" r="7.5" fill="${a.hair}" ${S}/>`).join('')}
 front+=`<path d="M27 42C25 17 75 17 73 42C68 31 32 31 27 42Z" fill="${a.hair}" ${S}/>`;
 if(a.band) front+=`<path d="M27.5 35Q50 21 72.5 35" stroke="${a.band}" stroke-width="6" fill="none"/>`;
 const eye=x=>`<ellipse cx="${x}" cy="47" rx="5.5" ry="6.4" fill="#fff" stroke="${O}" stroke-width="1.6"/><circle cx="${x+.4}" cy="48" r="3.4" fill="#2a1812"/><circle cx="${x+1.6}" cy="46.4" r="1.2" fill="#fff"/>`;
 const brow=x=>`<path d="M${x-5} 38.5Q${x} 35 ${x+5} 38.5" stroke="${a.hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
 return `<svg viewBox="0 0 100 112" aria-hidden="true">${back}
 <path d="M6 112C6 86 26 76 50 76C74 76 94 86 94 112Z" fill="${a.top}" ${S}/>
 <path d="M32 79Q50 98 68 79" fill="none" stroke="${a.dk}" stroke-width="5" stroke-linecap="round"/>
 ${a.hood?`<path d="M44 90v14M56 90v14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`:''}
 <rect x="42" y="62" width="16" height="18" rx="6" fill="${a.skin}" ${S}/>
 <circle cx="28" cy="49" r="5" fill="${a.skin}" ${S}/><circle cx="72" cy="49" r="5" fill="${a.skin}" ${S}/>
 <ellipse cx="50" cy="45" rx="22" ry="24" fill="${a.skin}" ${S}/>
 ${front}${eye(41)}${eye(59)}${brow(41)}${brow(59)}
 <path d="M48 53Q50 55 52 53" stroke="${O}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
 <path d="M41 59Q50 68 59 59Z" fill="#fff" ${S.replace('2.5','2')}/>
 <circle cx="34" cy="56" r="4" fill="#f0806a" opacity=".35"/><circle cx="66" cy="56" r="4" fill="#f0806a" opacity=".35"/>
 ${a.glass?`<circle cx="41" cy="47" r="8.5" fill="#fff" fill-opacity=".15" stroke="${O}" stroke-width="2"/><circle cx="59" cy="47" r="8.5" fill="#fff" fill-opacity=".15" stroke="${O}" stroke-width="2"/><path d="M49.5 46h1" stroke="${O}" stroke-width="2"/>`:''}
 ${a.hoop?`<circle cx="27" cy="58" r="4.2" fill="none" stroke="#e8b02a" stroke-width="2"/><circle cx="73" cy="58" r="4.2" fill="none" stroke="#e8b02a" stroke-width="2"/>`:''}</svg>`}
function crowdSVG(){
 const cl=['#7b5a8a','#b5714f','#5f8f7a','#c28b52','#6a78a8','#a05f6a'],sk=['#e3b48a','#c8885f','#8d5a3b','#6b4129'],R=i=>{const x=Math.sin(i*91.7+3.1)*9973;return x-Math.floor(x)};
 let h='';
 for(let r=0;r<3;r++){const n=20-r*2,y=5+r*5;for(let i=0;i<n;i++){const k=i+r*40,x=2+i*(96/(n-1))+(r%2?1.4:0);
  h+=`<ellipse cx="${x}" cy="${y+3.6}" rx="3.4" ry="2.8" fill="${cl[Math.floor(R(k)*6)]}"/><circle cx="${x}" cy="${y}" r="2.5" fill="${sk[Math.floor(R(k+7)*4)]}"/>`}}
 return `<svg viewBox="0 0 100 18" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h}</svg>`}
const SEG={a:[2.6,0,6.8,2.4],f:[0,2.6,2.4,7],b:[9.4,2.6,2.4,7],g:[2.6,9.8,6.8,2.4],e:[0,12.4,2.4,7],c:[9.4,12.4,2.4,7],d:[2.6,19.8,6.8,2.4]};
const DIG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
function clockSVG(){
 let s='';[0,15,36,51].forEach((x,d)=>{s+=`<g transform="translate(${x} 0)">`+Object.keys(SEG).map(k=>`<rect class="sg" data-d="${d}" data-k="${k}" x="${SEG[k][0]}" y="${SEG[k][1]}" width="${SEG[k][2]}" height="${SEG[k][3]}" rx="1"/>`).join('')+'</g>'});
 return `<svg viewBox="0 0 66 22.2" aria-hidden="true">${s}<circle class="colon" cx="31.6" cy="7" r="1.5"/><circle class="colon" cx="31.6" cy="15.4" r="1.5"/></svg>`}
function setSegs(root,str){root.querySelectorAll('.sg').forEach(r=>r.classList.toggle('on',DIG[str[r.dataset.d]].includes(r.dataset.k)))}
