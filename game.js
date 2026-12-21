"use strict";
const ringRush=null;
const netVersion="445da4febc9d";
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d',{alpha:false}),W=1600,H=900,PI=Math.PI,TAU=2*PI;
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),rnd=(l,h)=>l+Math.random()*(h-l),mix=(a,b,t)=>a+(b-a)*t,ease=t=>1-(1-clamp(t))**3;
const blue='#51efff',red='#ff4937',gold='#ffcc75',white='#fff8df',ink='#060c16',colors=[blue,red],assets=[],keys=new Set();
let ac,noise,mute=false,volume;
function unlock(){
 if(mute||!window.AudioContext)return;
 if(!ac){
  ac=new AudioContext();volume=ac.createGain();volume.gain.value=.38;let comp=ac.createDynamicsCompressor();volume.connect(comp);comp.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=rnd(-1,1);
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{});
 startMusic();
}
function tone(f,end,t,v,w='sine',delay=0){
 if(replaying||!ac||mute)return;
 let s=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=w;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(end,s+t);
 g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+.005);g.gain.exponentialRampToValueAtTime(.0001,s+t);o.connect(g);g.connect(volume);o.start(s);o.stop(s+t+.01)
}
function hiss(f,end,t,v,delay=0){
 if(replaying||!ac||mute)return;
 let s=ac.currentTime+delay,o=ac.createBufferSource(),g=ac.createGain(),b=ac.createBiquadFilter();o.buffer=noise;b.type='bandpass';b.Q.value=.9;b.frequency.setValueAtTime(f,s);b.frequency.exponentialRampToValueAtTime(end,s+t);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+t*.13);g.gain.exponentialRampToValueAtTime(.0001,s+t);o.connect(b);b.connect(g);g.connect(volume);o.start(s,rnd(0,.18),t)
}
function sfx(k,power=1){
 if(replaying||!ac||mute)return;
 if(k==='cut'){hiss(500,6400,.23,.65);hiss(3200,140,.19,.8,.036);tone(390,64,.14,.24,'triangle')}
 if(k==='hit'){let f=rnd(105,155);tone(f*1.7,37,.22*power,.88);hiss(1700,80,.26,1.6);hiss(7400,2200,.13,.8);tone(1380,520,.09,.18,'sawtooth')}
 if(k==='guard'||k==='parry'){let p=k==='parry';hiss(6500,950,.21,1.1);tone(240,52,.22,.68);[1,1.49,2.23,3.87,4.95].forEach((n,i)=>{let f=n*(p?1050:735);tone(f,f*.989,(p?1.25:.57)/(1+i*.21),.33/(1+i*.4))});if(p){tone(1568,1568,1,.22,'sine',.084);tone(90,40,.56,.9)}}
 if(k==='break'){hiss(1400,170,.5,1.65);tone(145,35,.48,1.2,'triangle');for(let i=0;i<7;i++)tone(rnd(1550,4600),460,.18,.14,'sine',rnd(0,.14))}
 if(k==='dash'){hiss(3000,155,.29,1);tone(250,63,.16,.27)}
 if(k==='warn'){tone(590,740,.23,.25,'triangle');tone(1170,1480,.25,.15)}
 if(k==='ult'){tone(52,31,1.6,1.3);hiss(125,2800,.73,1.4);[220,330,440,660].forEach((f,i)=>tone(f,f*1.01,1.45,.36,'triangle',i*.065))}
 if(k==='ui'){tone(800,610,.13,.2);tone(1350,1350,.24,.12)}
 if(k==='end'){[196,294,392,587,784].forEach((f,i)=>tone(f*.997,f,1.9,.3,'triangle',i*.108))}
}
// Startup, recovery, reach, depth tolerance, advance, damage, guard damage, hitstun, push, cost.
const moves={};
for(let [id,cost,angle] of [['a',0,-.15],['b',0,-.82],['c',0,.89],['rush',25,-.08],['break',25,1.1],['flurry',25,.38],['end',50,-.24],['riposte',0,-.38],['ult',100,0]])moves[id]={id,cost,angle};
// Ring Rush, 48 kHz, LOOPSTART=0, LOOPEND=3456000. Times are in seconds after decoding.
const soundtrack={enabled:true,loading:false,source:null,bus:null,level:-1,error:false};
function mixMusic(){
 const m=soundtrack;
 if(m.media){m.media.volume=(!m.enabled||mute||document.hidden)?0:(overlay||state!=='play')?.12:.22;
  const stop=!m.enabled||mute||document.hidden;
  if(stop!==m.stop){m.stop=stop;if(stop)m.media.pause();else m.media.play().catch(()=>{})}
  return
 }
 if(!m.bus)return;
 const target=(!m.enabled||mute||document.hidden)?0:(overlay||state!=='play')?.31:.59;
 if(target===m.level)return;
 m.level=target;
 m.bus.gain.setTargetAtTime(target,ac.currentTime,target===0?.015:.105)
}
async function startMusic(){
 const m=soundtrack;
 if(!ac||mute||!m.enabled||m.error)return;
 if(ringRush===null){
  if(!m.media){
   let s=m.media=new Audio();s.loop=true;s.preload='auto';
   for(const [file,type] of [['RingRush.ogg','audio/ogg'],['RingRush-fallback.mp3','audio/mpeg']]){
    const el=document.createElement('source');el.src='assets/'+file;el.type=type;s.appendChild(el);
    if(type==='audio/mpeg')el.onerror=()=>m.error=true
   }
   mixMusic()
  }else if(m.media.paused&&!document.hidden)m.media.play().catch(()=>{});
  return
 }
 if(m.source||m.loading)return;
 m.loading=true;
 try{
  async function decode(track){
   const raw=atob(track),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return ac.decodeAudioData(bytes.buffer)
  }
  let audio;
  try{audio=await decode(ringRush)}catch{audio=await decode(ringRushFallback)}
  const s=ac.createBufferSource();
  s.buffer=audio;s.loop=true;s.loopStart=0;s.loopEnd=Math.min(3456000/48000,audio.duration);
  m.bus=ac.createGain();m.bus.gain.value=0;s.connect(m.bus);m.bus.connect(volume);
  mixMusic();s.start();m.source=s
 }catch(error){m.error=true;console.warn('Ring Rush 解码失败',error)}
 finally{m.loading=false}
}
function toggleMusic(){
 soundtrack.enabled=!soundtrack.enabled;
 if(soundtrack.enabled)unlock();
 mixMusic();
 if(state==='play'&&!overlay)hint(soundtrack.error?'音乐载入失败':!soundtrack.enabled?'背景音乐已关':mute?'音乐已开 · 需解除静音':'背景音乐已开',1.1)
}

const BOSS=9,SHAO=10,CAMPAIGN=4,unlockKey='madDogs.campaign.ai.v1';
const cardRows=[[0,1,2,3],[4,5,6,7],[8,SHAO,11,12],[BOSS]];
let run=null,aiUnlocked=false,savedUnlock=false,lockNotice=0;
try{savedUnlock=aiUnlocked=localStorage.getItem(unlockKey)==='cleared'}catch{}
const available=id=>Number.isInteger(id)&&!!roster[id]&&(id!==BOSS||aiUnlocked);
function rosterFlags(role,n){
 return {role,n,rice:role===11,leaf:role===12,mech:0,rage:0,blade:0,bladeT:0,shui:role===0,nian:role===1,dog:role===2,exe:role===3,bear:role===4,king:role===5,brush:role===6,adou:role===7,loaf:role===8,robot:role===BOSS,shao:role===SHAO,quartet:role>=6&&role<=9}
}
const BASE_HP=1500,WIN_HEAL=BASE_HP*.4;
const HP_STEP=4,ATK_STEP=2,EXPERT_AFTER=6;
function expertAI(){return mode===1||(mode===CAMPAIGN&&run?.stage>=EXPERT_AFTER)}
function boosts(s){return '气血 +'+s*HP_STEP+'%    攻击 +'+s*ATK_STEP+'%'}
function startCampaign(hero){
 if(!available(hero))return;
 const order=roster.map((_,id)=>id).filter(id=>id!==hero&&id!==BOSS);
 for(let i=order.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 order.push(BOSS);mode=CAMPAIGN;
 run={hero,order,stage:0,lives:3,hp:BASE_HP,total:0,best:0,done:false,settled:false};
 enterStage()
}
function enterStage(){
 let s=run.stage;arena=s%4;run.settled=false;run.healed=0;
 picks[0]=run.hero;picks[1]=run.order[s];reset();
 player.hp=player.lag=run.hp;
 enemy.hp=enemy.lag=enemy.maxHp=BASE_HP+BASE_HP/100*HP_STEP*s;
 enemy.power=1+ATK_STEP*s/100;
 wake();hint((enemy.robot?'终局':'第 '+(s+1)+' 关')+'  ·  '+roster[enemy.role]+(expertAI()?'  ·  高手':''),1.48)
}
function settleStage(){
 if(!run||run.settled)return;
 run.settled=true;run.total+=elapsed;run.best=Math.max(run.best,player.best);
 if(!win){run.lives--;run.hp=BASE_HP;run.done=!run.lives;return}
 run.hp=player.hp;
 if(run.stage===run.order.length-1){
  run.done=true;run.first=!aiUnlocked;aiUnlocked=true;
  try{localStorage.setItem(unlockKey,'cleared');savedUnlock=localStorage.getItem(unlockKey)==='cleared'}catch{savedUnlock=false}
  return
 }
 run.healed=Math.min(WIN_HEAL,player.maxHp-player.hp);run.hp+=run.healed
}
function campaignAction(k){
 if(!run||overlay==='guide')return false;
 if(k==='reset'||/^m[0-4]$/.test(k)){
  if(!overlay&&state==='play')hint('战役中不能重开本关，按 Esc 暂停',1.1);
  return true
 }
 if(state==='result'&&!overlay&&(k==='start'||k==='advance')){
  if(run.done){openSelect();draftMode=win?0:CAMPAIGN;if(win)draft[0]=BOSS;draft[1]=run.hero===BOSS?SHAO:run.hero}
  else {if(win)run.stage++;enterStage()}
  return true
 }
 return false
}
function route(x,y,cleared,total){
 let gap=Math.min(56,576/(total-1)),left=x-gap*(total-1)/2;
 line(left,y,left+gap*(total-1),y,'#594c45',2);
 if(cleared)line(left,y,left+gap*Math.min(cleared,total-1),y,gold,2);
 for(let i=0;i<total;i++){
  let a=left+gap*i,active=i===cleared,last=i===total-1;
  if(active)glow(a,y,27,'#ffac38',.55);
  diamond(a,y,last?12:active?10:7,i<cleared?gold:active?'#f99c37':'#101a28',last?'#ff7551':active?white:brass,1.6);
  if(active)diamond(a,y,4,white)
 }
}
function campaignHud(){
 c.save();c.translate(800,139);
 path('M-306 -21 H306 L282 20 H-282Z','#070e1ded','#987044',1.2);
 txt((enemy.robot?'终局 ':'第 '+(run.stage+1)+' 关 ')+' / '+run.order.length,-224,0,19,paper,'center','bold');
 for(let i=0;i<3;i++){
  c.save();c.translate(-137+31*i,0);c.scale(.63,.63);
  path('M0 19 C-43 -9 -13 -27 0 -12 C13 -27 43 -9 0 19Z',i<run.lives?'#ff563b':'#30222c',i<run.lives?'#ffc498':'#7e5152',2);c.restore()
 }
 txt(expertAI()?'高手':'切磋',-9,0,20,expertAI()?'#ff865d':paper);
 line(27,-10,27,10,bronze,1);
 txt(boosts(run.stage),151,0,17,'#ffd9b5','center','normal');
 c.restore()
}
function campaignMenu(y,result){
 const over=run.done,clear=over&&win,completed=run.stage+(result&&win?1:0);
 let title=!result?'战役暂停':clear?'战役通关':over?'挑战失败':win?'本关胜利':'惜  败';
 if(clear)glow(800,y+76,222,'#ff9319',.3,.4);
 trim(654,y+72,163,-1);trim(946,y+72,163);
 txt(title,800,y+72,56,clear?gold:paper);
 route(800,y+140,completed,run.order.length);
 txt('第 '+(run.stage+1)+' / '+run.order.length+' 关     '+roster[run.hero]+'   对   '+roster[enemy.role]+'     剩余 '+run.lives+' 条命',800,y+192,22,white,'center','bold');
 let a=!result?'当前气血  '+player.hp+' / '+BASE_HP:clear?(run.first?'解锁角色  ·  AI':'已击败最终对手  ·  AI'):over?'已通过 '+completed+' 关':win?'气血  '+player.hp+'   + '+run.healed+'   →   '+run.hp+' / '+BASE_HP:'失去一条命  ·  满血重试本关';
 let b=!result?'胜利回复 '+WIN_HEAL+' 点气血，重新选人将开启新对局':over?'总用时 '+Math.floor(run.total/60)+' 分 '+Math.floor(run.total%60)+' 秒     最高连击 '+run.best:win?'下一关  ·  '+roster[run.order[run.stage+1]]+(run.stage+1>=EXPERT_AFTER?'  ·  高手':'')+'      '+boosts(run.stage+1):'对手和关卡顺序保持不变';
 txt(a,800,y+249,31,win&&result?'#ffe098':'#ffb288','center','bold');
 txt(b,800,y+299,19,ivory,'center','normal');
 if(!result){button('choose',649,y+378,252,'重新选人  ·  C');button('back',951,y+378,252,'继续  ·  Esc',true)}
 else if(over)button('advance',800,y+378,390,(win?'使用 AI':'重新挑战')+'  ·  Enter',true);
 else{button('choose',649,y+378,228,'重新选人  ·  C');button('advance',951,y+378,290,(win?'下一关':'重试本关')+'  ·  Enter',true)}
 txt(clear?(savedUnlock?'AI 已解锁，可在本浏览器中选用':'浏览器未允许保存，AI 在本次打开期间可用'):over?(touch?'点击上方按钮返回选人界面':pad.active?'X  返回选人界面':'按 C 返回选人界面'):touch?'重新选人将开启新对局':pad.active?'方向键 选择    A 确认    Y 招式谱    LT 静音    RT 音乐':'H  招式谱     ·     B  音乐     ·     M  静音     ·     F  全屏',800,y+444,18,'#c9bbc0','center','normal')
}
function campaignPanel(){
 let x=1214;
 trim(x-134,486,167,-1);trim(x+134,486,167);
 txt('战 役 规 则',x,486,25,gold);
 const data=[['01','随机迎战','依次击败其他角色，最后挑战 AI'],['02','三条命','胜利回复 '+WIN_HEAL+' 点气血，落败满血重试'],['03','逐关强化','每关气血 +4%、攻击 +2%，第 7 关起为高手']];
 data.forEach(([no,title,desc],i)=>{
  let y=550+i*76;
  c.save();c.translate(x,y);path('M-326 -18 L-311 -33 H326 V18 L311 33 H-326Z',lingrad(-330,0,330,0,'#55302eee','#141b29ec','#11192a75'),'#8d6849',1.2);
  txt(no,-281,0,32,gold,'center','num');txt(title,-222,0,26,paper,'left');txt(desc,-100,0,18,'#ede4dc','left','normal');c.restore()
 })
}
function lockCard(x,y,on){
 c.save();c.translate(x,y);
 path('M-78 -23 L-65 -34 H78 V23 L65 34 H-78Z','#030815b8',on?gold:'#796e62',1.3);
 path('M-52 -1 V-8 A9 9 0 0 1 -34 -8 V-1',null,paper,4);
 path('M-58 -2 H-28 V18 H-58Z',brass);circle(-43,6,3,ink);line(-43,6,-43,12,ink,2);
 txt('AI',32,-12,24,paper,'center','num');txt('未解锁',32,12,16,'#fec677','center','bold');c.restore()
}

// Maps are indexed by role, independently of player/AI side.
const roster=['水哥','廿','木椽','EXE','猴头菇','龙珠王','封笔酱','阿斗','俄罗斯人','AI','少隆','肠粉','绿植'], picks=[SHAO,0], punchMoves={};
function wing(id,name,wind,rec,range,depth,step,dmg,crush,stun,push,frames,times=[0]){
 punchMoves[id]={...moves[id],name,wind,rec,range,depth,step,dmg,crush,stun,push,frames,times}
}
wing('a','日字冲拳',.067,.212,175,65,110,40,14,.214,16,[8,9]);
wing('b','拍手冲拳',.082,.213,177,64,93,46,19,.288,17,[10,11]);
wing('c','正蹬',.128,.306,220,74,103,76,33,.36,137,[13,14]);
wing('rush','进马',.121,.29,192,73,429,89,26,.32,37,[12,21]);
wing('break','沉桥',.15,.32,187,88,160,112,108,.46,62,[18,23]);
wing('flurry','连环拳',.085,.29,183,86,157,38,15,.226,37,[10,20,21,20,21],[0,.101,.2,.306]);
wing('end','追马',.12,.36,218,87,406,72,25,.35,117,[12,21,23,26],[0,.164,.365]);
wing('riposte','摊打',.059,.242,187,95,292,143,61,.44,82,[18,20]);
wing('ult','寸云',.54,.59,209,100,312,507,120,.69,489,[28,30]);

function qi(f,n,impact=false){
 if(n>0&&f.broken>0)return;
 if(n<0)f.regenAge=0;
 const before=f.qi;
 f.qi=clamp(before+n,0,100);
 if(f.qi<1e-8&&before>0&&n<0){f.qi=0;exhaust(f,impact)}
 if(f.qi===100)f.regenAge=0
}
function spirit(f,n){
 if(f.mech>0&&n>0)return;
 let old=f.sp;f.sp=clamp(old+n,0,100);
 if(old<100&&f.sp===100){f.charge=.78;if(mine(f)){tone(660,1320,.6,.18);tone(988,1976,.48,.12,'sine',.07)}}
}
function exhaust(f,impact=false,rageEnd=false){
 f.regenAge=0;f.broken=BREAK_TIME;f.glint=0;
 stopFighter(f,breakStun(f));
 f.mustRelease=!bot(f)&&!!(duel?f.input.bits&32:keys.has('k'));
 if(mine(f))hint(rageEnd?'狂暴结束 · 破防 3 秒':'杀气耗尽 · 破防 3 秒',1);
 if(!impact){sfx('break');effect('word',f.x,f.y-235,gold,.55,{txt:'破防'});burst(f.x,f.y-116,gold,15,.62)}
}
function swing(f){
 if(f.shao){hiss(490,2140,.165,.62);tone(296,92,.12,.19);return}
 if(f.quartet){quartetSwing(f);return}
 if(!f.shui&&!f.king){sfx('cut');return}
 hiss(1140,125,.132,.88);tone(310,88,.098,.24,'triangle')
}
function punchSound(heavy,ult){
 tone(heavy?188:217,39,ult?.55:.19,1.04,'triangle');hiss(1150,100,.15,1.45);
 tone(108,41,.24,.86);hiss(5100,810,.086,.8);
 if(ult){tone(64,29,1.32,1.23);hiss(240,1920,.6,1.18,.056);tone(147,34,.49,.67,'triangle',.092)}
}

// Durations below are in action seconds. UI and resource rates use real battle seconds.
const TEMPO=.8, SKILL_WIND=1.064, REGEN=7;
const GUARD_RATE=8, BREAK_TIME=3*TEMPO, REGEN_ACCEL=2, REGEN_MAX=21;
const SHOT_SCALE=.70;
// Per-cast cap. A light attack that already costs less stays light.
const guardLimit={rush:30,break:50,flurry:36,end:80};
function blockCost(f,m,i){
 const normal=m.crush>=100?100:Math.ceil(m.crush*(f.robot?.36:.52));
 if(!m.cost||m.id==='ult')return normal;
 const hits=m.times.length;
 const cap=Math.round(guardLimit[m.id]*(f.robot?.36/.52:1));
 const budget=m.cost===50?cap:Math.min(normal*hits,cap);
 return Math.floor(budget*(i+1)/hits)-Math.floor(budget*i/hits)
}
let missiles=[];
const nianMoves={},dogMoves={};
function setMove(role,id,name,wind,rec,range,depth,step,dmg,crush,stun,push,frames,times=[0],type=''){
 if(id!=='ult'&&['bottle','paper','water','gun','orb','laser','windKick'].includes(type)){
  const narrow=Math.round(depth*SHOT_SCALE);
  // The two opening kicks of the finisher are melee.
  if(type!=='windKick'||id!=='end')depth=narrow
 }
 role[id]={...moves[id],name,wind,rec,range,depth,step,dmg,crush,stun,push,frames,times,type}
}
setMove(nianMoves,'a','铲刺',.094,.23,226,73,95,44,17,.25,22,[8,9]);
setMove(nianMoves,'b','掀土',.112,.26,221,81,92,52,20,.296,35,[10,11]);
setMove(nianMoves,'c','拍地',.157,.354,235,95,108,80,34,.384,128,[13,14]);
setMove(nianMoves,'rush','飞瓶',.206,.326,880,56,0,89,31,.39,85,[20,22],[0],'bottle');
setMove(nianMoves,'break','砸场',.20,.4,236,93,138,124,105,.53,92,[24,26],[0],'chair');
setMove(nianMoves,'flurry','翻铲',.142,.33,243,86,175,71,22,.31,58,[8,10,11],[0,.211]);
setMove(nianMoves,'end','压台',.182,.45,249,97,396,217,88,.59,205,[25,26],[0],'chair');
setMove(nianMoves,'riposte','回铲',.07,.28,241,88,283,141,77,.48,113,[18,9]);
setMove(nianMoves,'ult','火之初',.565,.65,266,110,736,402,120,.78,435,[28,30],[0],'fire');
setMove(dogMoves,'a','点杖',.083,.243,218,69,90,42,18,.242,21,[8,9]);
setMove(dogMoves,'b','咬合',.103,.24,184,78,132,54,21,.286,25,[20,21],[0],'bite');
setMove(dogMoves,'c','砸杖',.143,.34,227,89,107,78,30,.361,114,[13,14]);
setMove(dogMoves,'rush','扑咬',.15,.32,192,76,295,99,27,.36,69,[20,21],[0],'bite');
setMove(dogMoves,'break','破门',.177,.35,223,93,165,117,110,.45,92,[24,25],[0],'poke');
setMove(dogMoves,'flurry','三叩',.123,.34,224,84,147,52,17,.24,72,[24,9,25,9],[0,.136,.28],'poke');
setMove(dogMoves,'end','追牙',.16,.399,205,80,392,110,39,.36,147,[20,21,22],[0,.227],'bite');
setMove(dogMoves,'riposte','反咬',.065,.259,194,90,301,151,65,.46,103,[18,21],[0],'bite');
setMove(dogMoves,'ult','河南作画之神',.62,.89,1480,109,0,393,120,.78,448,[28,30],[0],'wave');
for(let group of [punchMoves,nianMoves,dogMoves])for(let id of ['a','b','c'])group[id].dmg=Math.round(group[id].dmg*.75);
const moveFor=(f,id)=>f.rice?(f.mech>0?mechMoves:riceMoves)[id]:f.leaf?leafMoves[id]:[punchMoves,nianMoves,dogMoves,exeMoves,bearMoves,kingMoves,brushMoves,adouMoves,loafMoves,botMoves,shaoMoves][f.role][id];
function projectile(f,a){
 let m=a.m,wave=m.type==='wave';
 missiles.push({owner:f,action:a,x:f.x+f.dir*61,y:f.y,dir:f.dir,speed:wave?1610:1070,t:0,dist:0,wave,range:m.range});
 if(wave){hiss(145,960,.67,1.6);tone(115,33,.74,1,'triangle');shake=7}
 else {tone(1110,1560,.18,.18);hiss(2500,190,.21,.51)}
}
function fly(dt){
 for(let p of missiles){
  if(state!=='play')break;
  if(p.orb){stepOrb(p,dt);continue}
  if(p.vapor){stepVapor(p,dt);continue}
  if(p.paper){pageStep(p,dt);continue}
  if(p.water){waterStep(p,dt);continue}
  if(p.heart){heartStep(p,dt);continue}
  let f=p.owner,b=other(f),m=p.action.m;
  p.t+=dt;p.dist+=p.speed*dt;p.x+=p.dir*p.speed*dt;
  if(p.x<0||p.x>W||p.dist>p.range){p.dead=true;continue}
  if(Math.abs(p.x-b.x)<(p.wave?68:51)&&Math.abs(p.y-b.y)<=m.depth&&b.immune<=0){
   p.dead=true;resolve(f,p.action,0,p);
   if(p.wave){pulse(p.x,p.y-119,gold,.42,194,true);burst(p.x,p.y-120,gold,37,1.6)}
   else{burst(p.x,p.y-140,'#ffa941',22,.81);tone(1920,1230,.29,.31);hiss(6560,3500,.24,.92)}
   if(state!=='play')break
  }
 }
 missiles=missiles.filter(p=>!p.dead)
}

const bearMoves={},kingMoves={},ice='#79fff3',beamBlue='#52caff',royal='#ffb75d';
setMove(bearMoves,'a','掠风',.093,.24,199,73,108,31,18,.23,23,[8,9]);
setMove(bearMoves,'b','挑月',.109,.269,203,82,108,39,22,.30,32,[10,11]);
setMove(bearMoves,'c','凿冰',.155,.362,232,89,133,62,31,.372,127,[13,14]);
setMove(bearMoves,'rush','逐雪',.17,.305,222,79,328,99,30,.39,82,[20,21]);
setMove(bearMoves,'break','裂山',.205,.397,233,91,168,118,108,.46,89,[24,26]);
setMove(bearMoves,'flurry','三叠风',.13,.32,241,90,165,52,18,.29,73,[20,21,22,23],[0,.136,.281]);
setMove(bearMoves,'end','雪崩',.182,.42,243,104,445,106,42,.41,188,[24,21,26],[0,.24]);
setMove(bearMoves,'riposte','逆风',.066,.258,223,96,290,138,65,.43,97,[18,11]);
setMove(bearMoves,'ult','电光毒龙钻',.572,.48,252,91,722,42,21,.62,386,[28,29,30,29,30,29,30,14],[0,.084,.168,.252,.336,.42,.532],'drill');
bearMoves.ult.damageList=[42,42,42,42,42,42,158];

setMove(kingMoves,'a','王拳',.078,.21,183,72,108,29,15,.234,17,[8,9]);
setMove(kingMoves,'b','升龙',.105,.255,192,74,107,38,17,.295,28,[10,11]);
setMove(kingMoves,'c','破空',.142,.334,221,83,114,58,34,.35,122,[13,14]);
setMove(kingMoves,'rush','瞬步',.149,.328,205,84,510,93,30,.332,92,[20,21]);
setMove(kingMoves,'break','崩掌',.192,.36,215,89,163,115,106,.43,71,[24,25]);
setMove(kingMoves,'flurry','龙牙',.119,.312,224,87,141,51,19,.258,75,[20,21,22,23],[0,.131,.299]);
setMove(kingMoves,'end','天降',.174,.442,244,96,428,71,29,.39,172,[20,21,23,26],[0,.144,.396]);
setMove(kingMoves,'riposte','震掌',.062,.253,222,96,294,139,65,.43,97,[18,25]);
setMove(kingMoves,'ult','龟派气功',.68,.499,1530,76,0,52,24,.68,416,[28,30,30,30,30,30],[0,.108,.216,.324,.468],'beam');
kingMoves.ult.damageList=[52,52,52,52,186];

function chargeDuo(f,wind){
 let d=wind/TEMPO;
 tone(f.king?132:98,f.king?792:530,d,.43,'triangle');hiss(333,4050,d,.39);
 for(let j=0;j<4;j++)tone((f.king?330:196)*(1+j*.24),255+j*151,.185,.21,'sine',j*d*.208)
}
function duoContact(f,a,i,last){
 let m=a.m,ult=m.id==='ult',dir=f.dir;
 if(ult){
  if(!i){
   tone(132,40,.94,1.24,'triangle');hiss(f.king?250:2200,110,.95,1.32);
   pulse(f.x,f.y,f.king?beamBlue:ice,.49,268);
   shake=Math.max(5,shake)
  }
  tone(f.king?514:740+i*58,110,.115,.245,'triangle');
  if(last){hiss(2650,75,.32,.64);pulse(f.x+dir*143,f.y-119,white,.36,142,true)}
 }else if(f.bear){
  effect('sweep',f.x,f.y-126,ice,.207,{dir,angle:m.id==='b'?-1.04:i%2?.67:-.27,rev:m.id==='b'||i%2,wide:m.cost?1.16:.95})
 }else{
  let kick=[14,23,26].includes(m.frames[i+1]);
  effect('fist',f.x+dir*104,f.y-(kick?122:143),royal,.173,{dir,kick,ult:false});
  if(m.cost)burst(f.x+dir*149,f.y-125,royal,9,.49)
 }
}

function duoPose(f,a){
 const m=a.m,t=a.t-a.wind,z=clamp(a.t/a.wind),r=clamp((t-m.times.at(-1))/m.rec),age=t-(m.times[a.i-1]||0);
 let id=m.frames[a.i],step=0,lift=0,rot=0,sx=1,sy=1;
 if(m.type==='drill'){
  if(t<-.246){id=z<.2?12:28;step=-6*z}
  else if(t<.532){
   let phase=Math.floor((t+.25)/.054)%4;
   id=phase%2?30:29;
   let h=id===29?137:151;
   sy=phase>=2?-1:1;
   lift=77+clamp((t+.246)/.078)*(60+6*Math.sin(25*t))-sy*h*.5;
   step=6*Math.cos(30*t)
  }else{
   id=r<.41?14:r<.73?31:12;step=16*(1-r);lift=20*(1-clamp(r*3))
  }
 }else if(m.type==='beam'){
  id=t<0?(z<.33?28:29):r<.54?30:31;
  if(t>=0&&id===30){step=-5*Math.sin(59*t);rot=.012*Math.sin(42*t)}
 }else if(t<0){
  step=-5*z;rot=-.049*z;
  if(m.id==='c'){id=z<.32?12:13;lift=Math.sin(z*PI)*26}
  if(f.bear&&m.id==='break'){id=z<.42?24:z<.81?25:26;lift=Math.sin(z*PI)*43}
  if(m.id==='end'&&f.bear&&z>.58)id=20
 }else{
  let p=clamp(age/.139);sx+=.034*(1-p);step=12*(1-p);
  if(f.king&&(id===21||id===23||id===26)){lift=(id===23?64:id===26?38:22)*(1-clamp(r*2.2));rot=id===26?.13*p:.018}
  if(f.bear&&(m.id==='break'||m.id==='end'&&a.i===2)){
    id=r<.18?26:r<.74?27:12;
    rot=.24*clamp(r*7)*(1-clamp(r*3))
  }else if(f.bear&&m.id==='end'&&a.i===1&&age>.106){id=25;lift=39*Math.sin(PI*clamp((age-.106)/.134))}
  else if(r>.49)id=r>.79?16:m.id==='end'||m.id==='c'||m.id==='rush'?27:17
 }
 return {id,lift,step,rot,sx,sy}
}
// Blade endpoints in sprite coordinates, with the grip measured from the grounded origin.
const edgeMap=[
 [-41,105,31,139],[75,241,22,285],[-38,92,10,52],[14,22,80,28],
 [-101,159,-100,97],[-2,140,67,162],[-102,150,-114,92],[34,135,97,163],
 [-45,263,22,275],[145,163,208,197],[-7,21,65,23],[94,245,135,295],
 [-24,77,40,96],[-22,262,34,266],[183,143,231,167],[124,72,184,93],
 [-41,105,31,139],[24,186,78,218],[86,202,135,237],[24,71,91,95],
 [-86,124,-96,71],[166,104,224,128],[94,191,137,236],[103,229,121,279],
 [-20,218,40,223],[-22,264,34,268],[20,262,75,230],[-6,35,58,28],
 [104,110,164,141],[131,76,168,95],[137,84,168,106],[111,94,161,117]
];
function bladeWind(id){
 let [x,y,X,Y]=edgeMap[id],d=Math.hypot(X-x,Y-y);
 c.save();c.translate(x,-y);c.rotate(Math.atan2(y-Y,X-x));c.scale(d/70,1);
 for(let i=0;i<2;i++){
  let j=i?-1:1,t=(clock*1.74+i*.5)%1;
  c.save();c.translate(0,4*Math.sin(t*TAU));c.scale(1,j);
  c.globalAlpha=.55+.25*Math.cos(clock*4);
  path('M-26 10 Q31 40 90 1 Q48 32 -26 10',i?'#ff99d9':'#91eeff');
  c.restore();
  let u=(clock*1.42+i*.5)%1;
  star(6+66*u,(14*Math.sin(PI*u)+5)*j,Math.sin(PI*u)*22,'#fffaff')
 }
 c.restore()
}
function arcBolt(x,y,u,v,seed,color){
 c.beginPath();c.moveTo(x,y);
 for(let i=1;i<13;i++){
  let z=i/13,d=Math.cos(seed+i*31.72+Math.floor(clock*26)*7.1)*Math.sin(z*PI);
  c.lineTo(mix(x,u,z)+d*9,mix(y,v,z)+d*(i%2?19:6))
 }
 c.lineTo(u,v);c.lineWidth=2.6;c.strokeStyle=color;c.stroke();c.lineWidth=.95;c.strokeStyle='#fcfbff';c.stroke()
}
function gather(x,y,z,col){
 c.save();c.translate(x,y);
 let r=11+z*34+Math.sin(clock*27)*3;
 glow(0,0,r*3.3,col,.84);
 circle(0,0,r,col+'ac',white,1.8);
 c.globalCompositeOperation='lighter';
 for(let i=0;i<12;i++){
  let p=(clock*1.93+i*.347)%1,u=i*7.411+clock*.56;
  let a=(1-p)*126+r*.53;
  c.globalAlpha=Math.sin(p*PI);
  line(a*Math.cos(u),a*Math.sin(u),(a+24)*Math.cos(u),(a+24)*Math.sin(u),col,2.5);
  if(i%3===0)arcBolt(0,0,a*Math.cos(u),a*Math.sin(u),i,col)
 }
 c.globalAlpha=1;
 circle(0,0,r*.74,'#f0ffff');star(0,0,2.8*r,white);
 c.restore()
}
function duoSuper(f,a,s){
 const m=a.m,t=a.t-a.wind,z=clamp(a.t/a.wind),r=clamp((t-m.times.at(-1))/m.rec);
 c.save();c.translate(f.x,f.y);c.scale(f.dir,1);
 if(f.king){
  if(t<0)gather((z<.33?8:-64)*s,(z<.33?-164:-147)*s,z,beamBlue);
  else if(r<.54){
   const q=clamp(1-r/.54),len=(f.dir>0?W-f.x:f.x)+180;
   c.translate(142*s,-186*s);
   c.scale(1,(.95+.075*Math.sin(t*73))*Math.sqrt(q));
   c.fillStyle=lingrad(0,-114,0,114,'#327eff00','#004dff8c','#00ddff','#ffffff','#00dfff','#206eff95','#396dff00');
   c.fillRect(0,-114,len,228);
   c.fillStyle=lingrad(0,-46,0,46,'#36a9ff','#a1ffff','#f6ffff','#ffffff','#ecffff','#7bf6ff','#1b87ff');
   c.fillRect(0,-46,len,92);
   for(let j=0;j<13;j++){
    let u=(t*2.36+j*.377)%1,x=u*len,y=(j%2?1:-1)*(31+28*Math.cos(j*41+t*16));
    line(x,y,x+132,y-3,j%3?white:beamBlue,2+j%5);
    if(j%3===1)circle(x,0,12,null,'#acfaff',3,58+7*Math.sin(t*15+j))
   }
   for(let i=0;i<6;i++){
    let x=(t*840+i*290)%1550,y=(i%2?1:-1)*54;
    arcBolt(x,y,x+230,y*1.16,i,'#6cdfff')
   }
   gather(0,0,1,beamBlue);glow(0,0,181,beamBlue,.6)
  }
 }else if(t<-.246)gather(153*s,-131*s,z,ice);
 else if(r<.45){
  let power=clamp((t+.246)*12)*(1-clamp(r/.45));
  c.translate(0,-132*s);c.scale(s,s);c.globalAlpha=power;
  glow(95,0,227,'#3797fa',.55,.62);
  for(let i=0;i<7;i++){
   let u=clock*19+i*TAU/7,y=Math.cos(u)*106;
   c.globalAlpha=power*(.54+.4*Math.sin(u));
   c.beginPath();c.moveTo(-252,y*.42);c.bezierCurveTo(-95,y*1.62,42,y*1.29,221,0);
   c.bezierCurveTo(132,y*.28,-74,y*.96,-252,y*.42);
   c.fillStyle=lingrad(-239,0,202,0,'#1155ff00',i%2?'#47eaff':'#ff85e6','#fffffb');c.fill()
  }
  c.globalAlpha=power;
  for(let j=0;j<5;j++){
   let u=(clock*3.9+j*.2)%1,x=-118+320*u;
   c.beginPath();c.ellipse(x,0,23*(1-u)+4,102*(1-u)+11,-.25,clock*22+j,clock*22+j+4.9);
   c.lineWidth=2+u*3;c.strokeStyle=j%2?ice:'#ffb2ed';c.stroke();
   if(j%2)arcBolt(-119,(j-2)*76,215,0,j,ice)
  }
   star(210,0,74,white);glow(210,0,61,ice,.51)
 }
 c.restore()
}

const brushMoves={},adouMoves={},adouClose={},loafMoves={},botMoves={},SEAL_S=6;
function chosenMove(f,id){return f.adou&&adouClose[id]&&Math.abs(other(f).x-f.x)<=235?adouClose[id]:moveFor(f,id)}
function quartetColor(f){return ['#ff695b','#ffac51','#ffce7b','#46faff'][f.role-6]}
setMove(brushMoves,'a','点墨',.095,.24,244,75,99,31,16,.25,20,[8,9]);
setMove(brushMoves,'b','挑锋',.118,.26,244,84,105,40,19,.304,26,[10,11]);
setMove(brushMoves,'c','落款',.159,.35,248,91,118,61,31,.39,114,[13,14]);
setMove(brushMoves,'rush','起稿',.191,.32,990,95,0,87,32,.37,76,[20,21],[0],'paper');
setMove(brushMoves,'break','100张',.218,.436,1060,95,0,119,105,.48,88,[20,23],[0],'paper');
setMove(brushMoves,'flurry','200张',.166,.35,1060,95,0,76,25,.34,56,[20,21,22],[0,.198],'paper');
setMove(brushMoves,'end','300张',.194,.43,1120,100,0,73,34,.36,141,[24,25,26,27],[0,.18,.36],'paper');
setMove(brushMoves,'riposte','回锋',.067,.27,267,94,293,138,68,.45,116,[18,9]);
setMove(brushMoves,'ult','封笔啦',.69,.57,1700,900,0,184,110,.54,124,[28,30],[0],'seal');
brushMoves.ult.global=true;
setMove(adouMoves,'a','点射',.118,.25,1030,53,0,23,13,.211,19,[8,9],[0],'gun');
setMove(adouMoves,'b','追射',.129,.264,1050,53,0,31,16,.26,23,[10,11],[0],'gun');
setMove(adouMoves,'c','跪姿重射',.166,.38,1120,68,0,49,26,.34,99,[13,14],[0],'gun');
setMove(adouClose,'a','直拳',.076,.213,205,72,95,32,16,.24,15,[20,21],[0],'cqc');
setMove(adouClose,'b','顶肘',.099,.24,197,71,119,41,22,.29,21,[24,22],[0],'cqc');
setMove(adouClose,'c','横踢',.135,.34,220,88,124,65,30,.4,116,[26,23],[0],'cqc');
setMove(adouMoves,'rush','突入',.158,.32,199,81,556,99,34,.39,60,[24,21],[0],'cqc');
setMove(adouMoves,'break','义肢破门',.204,.4,207,87,195,123,112,.47,92,[20,22],[0],'cqc');
setMove(adouMoves,'flurry','贴身短打',.14,.36,215,86,208,52,24,.31,68,[24,21,22,26],[0,.14,.294],'cqc');
setMove(adouMoves,'end','压制终结',.168,.424,251,90,542,76,38,.414,192,[24,25,26,23],[0,.167,.342],'cqc');
setMove(adouMoves,'riposte','截击',.066,.27,226,84,307,139,64,.44,103,[18,22],[0],'cqc');
setMove(adouMoves,'ult','伟人之力',.879,.613,1700,121,0,425,124,.81,365,[28,30],[0],'marble');
setMove(loafMoves,'a','硬皮直刺',.108,.249,316,78,75,35,19,.26,23,[8,9]);
setMove(loafMoves,'b','扬麦',.121,.288,292,87,92,42,25,.31,35,[10,11]);
setMove(loafMoves,'c','当头棒喝',.173,.38,292,99,128,67,37,.41,144,[13,14]);
setMove(loafMoves,'rush','长棍突进',.181,.33,312,85,438,102,38,.402,92,[20,21]);
setMove(loafMoves,'break','敲壳',.217,.408,289,96,152,127,118,.51,102,[22,23]);
setMove(loafMoves,'flurry','回旋麦浪',.155,.34,298,94,201,79,27,.34,77,[24,25,26],[0,.205]);
setMove(loafMoves,'end','三餐管饱',.19,.46,312,110,481,78,37,.434,195,[20,21,23,27],[0,.18,.385]);
setMove(loafMoves,'riposte','反手一棍',.077,.27,303,93,295,142,83,.46,121,[18,9]);
setMove(loafMoves,'ult','列巴雪崩',.612,.65,366,135,579,411,120,.78,417,[28,30],[0],'avalanche');
setMove(botMoves,'a','脉冲',.071,.202,219,80,124,37,21,.26,17,[8,9]);
setMove(botMoves,'b','升频',.091,.227,221,86,131,46,25,.32,28,[10,11]);
setMove(botMoves,'c','过载',.121,.33,255,92,138,72,37,.321,131,[13,14]);
setMove(botMoves,'rush','闪进',.139,.28,239,90,580,111,40,.416,92,[20,21]);
setMove(botMoves,'break','解构',.177,.34,235,97,230,132,112,.55,99,[20,22]);
setMove(botMoves,'flurry','超频连打',.126,.31,233,93,214,57,23,.33,77,[20,21,22,23],[0,.119,.25]);
setMove(botMoves,'end','强制关机',.16,.39,271,110,515,85,39,.41,196,[24,23,25,27],[0,.149,.327]);
setMove(botMoves,'riposte','反编译',.058,.25,262,102,405,159,82,.51,122,[18,23]);
setMove(botMoves,'ult','信息洪流',.62,.52,1700,900,0,49,23,.62,300,[28,30,30,30,30,30,30],[0,.14,.28,.42,.56,.72],'data');
Object.assign(botMoves.ult,{global:true,damageList:[49,49,49,49,49,187]});
function feedbackLock(f,b,perfect){
 stopFighter(f,Math.max(f.stun,(perfect?1.65:1.2)*TEMPO));f.jam=f.stun;f.immune=f.dodge=0;
 if(duel)f.input.cmd=null;else if(!f.n)command=null;
 effect('short',b.x,b.y-138,'#54f7ff',.316,{to:f.x,ty:f.y-127});
 tone(1360,77,.39,.33,'sawtooth');hiss(6100,950,.23,.37)
}
function launchPages(f,a,i){
 let b=other(f),x=f.x+f.dir*133,y=f.y;
 missiles.push({paper:true,owner:f,action:a,i,dir:f.dir,x,y,ox:x,oy:y,tx:f.x+clamp(b.x-f.x,-a.m.range,a.m.range),ty:b.y,t:0,life:.224+Math.abs(b.x-x)*.000083});
 effect('ink',x,y-177,'#ff6646',.32,{dir:f.dir});hiss(3300,650,.25,.68)
}
function pageStep(p,dt){
 let b=other(p.owner),u=clamp((p.t+=dt)/p.life);
 p.x=p.ox+(p.tx-p.ox)*u;p.y=p.oy+(p.ty-p.oy)*u;
 if(u>=1){
  p.dead=true;effect('scraps',p.x,p.y-114,'#fff1c7',.42);pulse(p.x,p.y-29,'#ff7547',.28,159);
  if(Math.hypot((b.x-p.x)/155,(b.y-p.y)/p.action.m.depth)<=1)resolve(p.owner,p.action,p.i,p)
 }
}
function quartetSwing(f){
 if(f.move.m.type==='gun')return;
 if(f.robot)tone(214,1250,.092,.175,'triangle');
 hiss(f.loaf?290:620,f.brush?2400:1450,.158,.53)
}
function quartetCharge(f,wind){
 pulse(f.x,f.y,quartetColor(f),.48,191);
 if(f.robot){for(let j=0;j<9;j++)tone(340+j*108,390+j*122,.086,.14,'square',j*.065)}
 else if(f.brush)tone(1470,862,.65,.27);
 else tone(126,38,wind,.82,'triangle')
}
function quartetContact(f,a,i,last){
 let m=a.m,k=m.type,b=other(f),col=quartetColor(f),dir=f.dir;
 if(k==='gun'){
  let crouch=m.id==='c',s=.927*(.91+(f.y-645)*.00096),x=f.x+dir*s*(crouch?134:m.id==='a'?117:139),y=f.y-s*(crouch?181:245);
  effect('trace',x,y,col,.14,{dir,to:f.x+dir*m.range});burst(x,y,col,8,.57);tone(202,37,.154,.62,'triangle');hiss(5600,168,.163,1.4)
 }else if(k==='marble'||k==='avalanche'){
  let x=f.loaf?f.x+dir*155:a.targetX,y=f.loaf?f.y:a.targetY;
  effect(f.loaf?'crumb':'rubble',x,y-19,col,.66);pulse(x,y,col,.54,336);burst(x,y-12,col,42,1.5);tone(112,22,.59,1);hiss(920,73,.46,1.6);shake=15
 }else if(k==='seal'){effect('ink',b.x,b.y-137,col,.53,{dir});tone(745,80,.42,.55,'triangle')}
 else if(k==='data'){effect('column',b.x,b.y,col,last?.41:.21,{wide:last});tone(last?640:970+i*120,99,.18,.31,'triangle')}
 else if(f.robot||f.adou){
  let kick=m.id==='c'||m.frames[i+1]>=23;effect('fist',f.x+dir*104,f.y-(kick?118:164),col,.156,{dir,kick,ult:false});
  if(f.robot)effect('short',f.x+dir*45,f.y-145,col,.136,{to:f.x+dir*215,ty:f.y-128})
 }else{
  effect('sweep',f.x,f.y-121,col,.252,{dir,angle:i%2?-.88:m.angle,wide:f.loaf?1.46:1.21,rev:i%2||m.id==='b'});
  if(f.loaf)effect('crumb',f.x+dir*204,f.y-103,col,.32);else effect('ink',f.x+dir*152,f.y-126,col,.213,{dir})
 }
}

function quartetList(f){
 let descriptions=[
 ['挥笔绘出一叠稿纸，抛向对手所在的位置。','厚纸砸落，格挡消耗最多 50 杀气。','连绘两笔，分两次追击。','腾空泼墨，三叠画稿依次砸下。','全屏造成 184 伤害，封印杀气技和绝技 6 秒。'],
 ['滑步突入，用红色义手出拳。','义手肘击，大量削减格挡杀气。','直拳接肘击，最后提膝。','追身掌击、顶膝，再横踢击飞。','举起大理石巨像，向地面标记处砸落。'],
 ['用长棍大列巴向前突刺。','硬皮重击，大量削减格挡杀气。','回身连扫两次。','突刺接横扫，最后一击将敌人击飞。','跃向前方，双手抡起大列巴砸击。'],
 ['高速突进，放出电弧重拳。','蓄力肘击，瓦解敌人防御。','直拳、肘击、侧踢高速衔接。','追击浮空踢，向下砸落终结。','全屏降下六轮信息流，最后一击将对手击飞。']
 ][f.role-6];
 return [...paths,'ult'].map((id,i)=>{let m=moveFor(f,id);return [['L','J → L','JJ → L','JJJ → L','U'][i],m.name+(i<4?'   '+m.cost:''),descriptions[i]]})
}
function quartetGlyph(f,i){
 if(i===1)return;
 if(f.brush)return [i===0?'M-23 24L-26 19L2 -8L8 -2Z M5 -11Q6 -22 26 -24Q19 -16 20 -10Q17 0 10 -5Z':'M-20 -22H12L22 -11V22H-20Z M-13 -13V-9H6V-13Z M-13 -4V0H14V-4Z M-13 6V10H4V6Z'];
 if(f.robot)return [i===3?'M-24 -17H-17V8H-24Z M-10 -25H-4V20H-10Z M4 -12H10V26H4Z M17 -23H24V16H17Z':'M3 -25L-22 4H-4L-9 26L22 -7H5L13 -25Z'];
 if(f.adou)return [i===0?'M-25 -14H27V-3H7L1 7H-8L-13 21H-25L-18 -3H-25Z':'M-18 -11L-8 -21H11L21 -8L15 5L9 11V17H19V23H-20V17H-9V11L-17 4Z'];
 return ['M-24 8L-11 -5L-5 5L-7 -9L2 -18L10 -8L6 -21Q25 -33 26 -11L-9 23Q-28 30 -24 8Z']
}
function quartetPose(f,a){
 let m=a.m,t=a.t-a.wind,z=clamp(a.t/a.wind),end=m.times.at(-1),r=clamp((t-end)/m.rec),age=t-(m.times[a.i-1]||0);
 let id=m.frames[a.i],step=0,lift=0,rot=0,sx=1,sy=1;
 if(m.id==='ult'){
  if(f.brush)id=t<0?(z<.33?28:29):r<.63?30:31;
  if(f.adou)id=t<0?(z<.29?28:z<.61?29:30):r<.7?31:12;
  if(f.loaf){id=t<0?(z<.24?28:29):r<.62?30:31;lift=110*Math.sin(PI*clamp((z-.24)/.76))}
  if(f.robot){id=t<0?(z<.45?28:29):r<.47?30:31;lift=(25+5*Math.sin(a.t*13))*z*(1-r)}
  if(t<0)rot=-.018*Math.sin(20*z);
 }else if(t<0){
  step=-7*z;rot=-.044*z;
  if((f.brush||f.loaf)&&m.id==='c'){id=z<.24?12:13;lift=38*Math.sin(PI*z)}
  if(m.type==='paper'&&m.id==='end')lift=z*57;
 }else{
  let v=1-clamp(age/.177);
  step=12*v;sx+=.032*v;
  if(m.type==='gun'){step=-9*v;rot=-.067*v}
  if(m.type==='paper'&&m.id==='end')lift=58*clamp(1-t/.36)+45*Math.sin(PI*clamp(t/.36));
  if(f.robot&&m.id==='end'){lift=72*Math.sin(PI*clamp(t/.327));if(t>.23&&t<.327)id=26}
  if(f.loaf&&m.id==='flurry')lift=44*Math.sin(PI*clamp(t/.29));
  if(r>.74){step*=1-r;id=f.adou&&m.type==='cqc'?27:16}
 }
 return {id,step,lift,rot,sx,sy}
}
function sealSign(x,y,r,percent){
 c.save();c.translate(x,y);c.rotate(-.12);glow(0,0,r*2,'#fa2115',.54);
 circle(0,0,r,'#820f16f5','#ff5d38',r*.055);circle(0,0,r*.88,null,'#ffa86a',r*.031);
 c.strokeStyle='#fff1bf';c.lineWidth=r*.085;c.beginPath();c.arc(0,0,r*1.06,-PI/2,TAU*percent-PI/2);c.stroke();
 txt('封',0,-.02*r,r*1.44,'#fff5cb','center','brush',false);c.restore()
}
function onePage(x,y,r,s){
 c.save();c.translate(x,y);c.scale(s,s);c.rotate(r);path('M-34 -44H21L34 -31V44H-34Z','#fff4d9','#b77750',2);
 path('M21 -44V-31H34Z','#ffc780');line(-24,-34,-24,33,'#f09272',1.5);
 path('M-16 26 Q-10 4 4 -13 L2 -6 L16 -27 Q9 -5 -4 14 L-1 5Z','#2d202c');
 c.fillStyle='#d13325';c.fillRect(10,19,14,14);txt('稿',17,26,12,'#fff4cb','center','brush',false);c.restore()
}
function drawPages(m){
 let u=clamp(m.t/m.life),y=m.y-215+u*117-Math.sin(PI*u)*203;
 c.save();c.translate(m.x,y);c.scale(m.dir,1);
 glow(0,0,108,'#ff9d55',.74);
 let layers=m.action.m.id==='rush'?4:9;
 for(let j=layers;j>=0;j--)onePage(-j*(5+2*Math.sin(7*u)),j*4*Math.cos(5*u+j*.5),u*2.4-.65-j*.12,1-j*.047);
 c.restore();circle(m.tx,m.ty,155,null,'#ffab76a9',2,m.action.m.depth)
}
function quartetStage(f,a){
 const k=a.m.type,z=clamp(a.t/a.wind),t=a.t-a.wind,fade=clamp((a.finish-a.t)/.38);
 c.save();c.globalAlpha*=fade;
 if(k==='marble'){
  let x=a.targetX,y=a.targetY;
  circle(x,y,222,'#f840191f','#ff8f5a',3,121);circle(x,y,222*z,null,'#ffebbb',3,121*z);
  for(let j=-1;j<=1;j+=2)line(x+237*j,y,x+199*j,y,'#ffede3',4)
 }else if(k==='seal'){
  c.globalAlpha*=z;glow(800,412,725,'#d22617',.34);
  for(let i=0;i<35;i++)onePage((i*181+124*a.t)%1810-110,(i*273+530*a.t)%1170-147,i*11+a.t*3,.53+i%4*.19);
  c.globalAlpha*=.59;sealSign(800,440,103+205*z,1);
 }else if(k==='data'){
  c.globalAlpha*=Math.min(z*1.7,1);c.fillStyle='#001c30c2';c.fillRect(0,0,W,H);
  c.font='bold 19px monospace';c.textAlign='center';
  for(let i=0;i<61;i++){
   let x=i*27,y=((i*271+a.t*(690+96*(i%7)))%1420);
   for(let j=0;j<23;j++){c.fillStyle=j===0?'#eaffff':j<4?'#49fefa':j<11?'#1dc8e6ac':'#30b9fc57';c.fillText((i*131+j*17+Math.floor(11*a.t))%13>5?'1':'0',x,y-j*22)}
   if(i%5===0)line(x,0,x,H,'#29ffff47',1)
  }
  for(let i=0;i<14;i++){let y=443+(i/14)**2*494;line(0,y,W,y,'#69ffff54',1)}
  if(t>0)glow(other(f).x,360,224,'#00ecec',.4,3)
 }else if(k==='avalanche'){
  for(let i=0;i<39;i++){let x=(i*557)%1690,y=(i*229+a.t*970)%1070;line(x,y,x+74*f.dir,y-148,'#ffe29a85',3)}
 }
 c.restore()
}
function quartetOver(f){
 if(!f.hp)return;
 const a=f.move,s=scaleF(f);
 if(a?.m.type==='paper'&&a.i<a.m.times.length){
  let until=a.wind+a.m.times[a.i]-a.t,v=clamp(1-until/.18);
  let x=f.x+f.dir*133,y=f.y-215;
  c.save();c.translate(x,y);c.scale(f.dir,1);c.globalAlpha=v;
  glow(0,0,100,'#ffbd74',.68);
  c.save();c.beginPath();c.rect(-52,-54,104,108*v);c.clip();onePage(0,0,-.15,1);c.restore();
  let edge=-54+108*v;line(-46,edge,46,edge,'#ffde92',3);star(42*Math.sin(v*9),edge,65,white);
  c.restore()
 }
 if(a?.m.type==='marble'){
  let z=clamp(a.t/a.wind),t=a.t-a.wind,u=clamp((z-.61)/.39),raise=clamp((z-.12)/.185),d=f.dir;
  let X=f.x+d*s*(100-65*raise),Y=f.y-s*(51+234*raise);
  let x=X+(a.targetX-X)*u,y=Y+(a.targetY-Y)*u*u-86*Math.sin(u*PI);
  let w=(176+110*raise)*s;
  c.save();c.globalAlpha*=clamp(z*9)*clamp(1-t/.183);c.translate(x,y);c.scale(d,1);c.rotate(-.12+.37*u);
  glow(0,-w*.45,w*.83,'#f9c364',.43);c.drawImage(assets.at(-2),-w*.5,-w,w,w);c.restore()
 }
 if(f.robot&&f.block){
  c.save();c.translate(f.x+f.dir*83,f.y-131*s);c.scale(f.dir*s,s);
  path('M0 -126L46 -76V76L0 126L-36 65V-65Z','#00deff31','#7bffff',3);
  for(let i=-3;i<4;i++)line(-32,i*23,39,i*23,'#60fffa92',1.6);
  if(f.glint)arcBolt(0,-120,3,120,13,'#b5ffff');c.restore()
 }
 if(f.jam>0){
  for(let i=0;i<3;i++)arcBolt(f.x-44+i*39,f.y-217+i*22,f.x+58-i*47,f.y-11,i+5,'#68faff');
  txt('麻 痹',f.x,f.y-277*s,30,'#90ffff')
 }
 if(f.seal>0)sealSign(f.x,f.y-s*(atlas[f.role*2][0][3]+38)+Math.sin(clock*6)*4,36,f.seal/(TEMPO*SEAL_S))
}
const quartetFx=new Set(['stamp','ink','trace','crumb','rubble','scraps','column','short']);
function drawQuartetFx(e,p,q){
 let k=e.k,col=e.color;
 c.globalAlpha*=clamp(q*2);
 if(k==='stamp')sealSign(0,0,93+77*q,1);
 if(k==='short')arcBolt(0,0,e.to-e.x,e.ty-e.y,9,col);
 if(k==='trace'){
  c.scale(e.dir,1);let len=Math.abs(e.to-e.x);
  line(0,0,len,0,'#ff81365c',13*q);line(0,0,len,0,'#fff6bc',3*q);glow(0,0,116,'#ff762a',q);star(0,0,212*q,'#ffefb2')
 }
 if(k==='ink'){
  c.scale(e.dir,1);c.rotate(-1.2+p*2);
  for(let i=0;i<3;i++){c.rotate(.21);path('M-146 42Q67 -122 126 12Q52 -47 -87 28L-34 0Z',i===0?'#1c1121':i===1?'#ce3222':'#ffcb87')}
 }
 if(k==='column'){
  let w=e.wide?165:69;glow(0,-360,w*1.55,col,q*.65,5);
  for(let i=0;i<14;i++){let x=Math.sin(i*83)*w;line(x,0,x,-840,i%3?'#6dfbff8b':'#e2ffff',q*(i%4+2));if(i%5===0)arcBolt(x,-636,-x,0,i,col)}
  star(0,-82,(e.wide?462:184)*q,white)
 }
 if(['crumb','rubble','scraps'].includes(k)){
  let big=k==='rubble',count=big?28:14;
  for(let i=0;i<count;i++){
   let x=Math.sin(i*53)*p*(big?342:184),y=p*p*365-p*(big?420:300)*(1+Math.cos(29*i)*.52);
   if(k==='scraps'){onePage(x,y,i+p*8,q*.64);continue}
   let r=(big?21:6)*(.64+(i%5)*.21)*q;
   c.save();c.translate(x,y);c.rotate(i+p*8);c.scale(r,r);
   path('M-1 0L-.4 -1L.9 -.46L.68 .96L-.51 .73Z',big?'#dcd8d3':'#ffdf87');path('M-1 0L.54 .24L.9 -.46L.68 .96L-.51 .73Z',big?'#736e78':'#b75420');c.restore()
  }
 }
}

// EXE. Use grounded logical coordinates for flight and the projected height only for rendering.
const exeMoves={}, HEART={life:6,speed:92,reach:139,depth:80,period:.5,tick:10,stagger:.25,staggerCD:1.5,blast:350,blastDepth:175},pink='#ff5791';
setMove(exeMoves,'a','试水',.092,.244,747,117,0,16,8,.115,11,[8,9],[0],'water');
setMove(exeMoves,'b','连霰',.107,.251,760,125,0,19,10,.134,16,[10,11],[0],'water');
setMove(exeMoves,'c','涌泉',.143,.353,812,145,0,25,14,.195,32,[13,14],[0],'water');
setMove(exeMoves,'rush','踏浪',.16,.34,214,87,527,104,34,.35,109,[20,22],[0],'kick');
setMove(exeMoves,'break','落潮',.213,.4,216,91,387,123,106,.46,78,[24,26],[0],'kick');
setMove(exeMoves,'flurry','双飞',.149,.34,230,92,491,76,23,.28,90,[20,22,26],[0,.228],'kick');
setMove(exeMoves,'end','回澜',.179,.448,232,101,601,72,25,.32,158,[20,22,25,26],[0,.186,.398],'kick');
setMove(exeMoves,'riposte','弹浪',.072,.264,219,97,310,136,55,.38,114,[18,22],[0],'kick');
setMove(exeMoves,'ult','可爱意思',.57,.55,860,80,0,285,72,.56,289,[28,30],[0],'heart');
function emitEXE(f,a){
 const m=a.m,h=m.type==='heart';
 let p={owner:f,action:a,dir:f.dir,t:0,dist:0,heart:h,water:!h,x:f.x+f.dir*(h?123:106),y:f.y,
  next:0,range:m.range,warn:false};
 if(h){
  p.x=clamp(p.x,108,W-108);pulse(p.x,p.y-115,pink,.48,142,true);
  [523,659,784,1047].forEach((hz,i)=>tone(hz,hz*1.01,.61,.24,'sine',.068*i))
 }else{
  const s=scaleF(f),[tip,height]={a:[130,236],b:[110,153],c:[188,197]}[m.id];
  p.muzzle=height*s;p.tip=tip*s;
  p.spread=(m.id==='c'?.148:.119)*SHOT_SCALE;
  hiss(3300,854,.188,.82);tone(673,180,.173,.37,'triangle');
  burst(f.x+p.dir*p.tip,p.y-p.muzzle,blue,9,.38);
 }
 missiles.push(p)
}
function pelletY(p,i){return p.y+i*(4*SHOT_SCALE+p.spread*p.dist*.5)}
function waterStep(p,dt){
 let b=other(p.owner);
 p.t+=dt;p.dist+=dt*1710;p.x+=dt*1710*p.dir;
 if(p.dist+106>=p.range||p.x<0||p.x>W){p.dead=true;return}
 if(Math.abs(p.x-b.x)>48||b.immune>0)return;
 let count=0;for(let i=-2;i<=2;i++)if(Math.abs(pelletY(p,i)-b.y)<44*SHOT_SCALE)count++;
 if(!count)return;
 p.dead=true;p.damage=Math.round(p.action.m.dmg*1.30*(.45+count*.11));
 resolve(p.owner,p.action,0,p);
 burst(p.x,b.y-124,'#53dfff',15,.52);
 hiss(2300,1100,.16,.67)
}
function heartStep(p,dt){
 const f=p.owner,b=other(f);
 p.t=Math.min(HEART.life,p.t+dt/TEMPO);
 p.x=clamp(p.x+p.dir*dt*HEART.speed/TEMPO,108,W-108);
 let dx=b.x-p.x,dy=b.y-p.y;
 if(p.t>=HEART.life-1e-6){
  p.dead=true;
  effect('lovePop',p.x,p.y-123,pink,.74,{dir:p.dir});pulse(p.x,p.y,pink,.57,HEART.blast);pulse(p.x,p.y-115,'#ffbbdd',.46,241,true);
  burst(p.x,p.y-118,pink,53,1.58);
  shock(.055,9,pink,.125);tone(164,35,.59,1.08);hiss(1300,105,.56,1.35);
  [1047,784,659,523].forEach((hz,i)=>tone(hz,hz*.96,.72,.22,'sine',.04*i));
  if(Math.hypot(dx/HEART.blast,dy/HEART.blastDepth)<=1&&b.immune<=0){
   p.dir=Math.sign(dx)||p.dir;
   resolve(f,p.action,0,p)
  }
  return
 }
 if(!p.warn&&p.t>=HEART.life-1){
  p.warn=true;for(let i=0;i<3;i++)tone(776+i*134,859+i*134,.213,.18,'sine',i*.28)
 }
 if(p.t+1e-6<p.next||Math.hypot(dx/HEART.reach,dy/HEART.depth)>1||b.immune>0)return;
 p.next=p.t+HEART.period;
 if(b.block){
  qi(b,-3);b.glint=.118;
  if(b.qi>0){if(b.robot)feedbackLock(f,b,b.perfect>0);tone(882,710,.19,.25);burst(b.x+b.dir*62,b.y-118,gold,8,.4);return}
 }
 // All overlapping hearts share the target's stagger cooldown, measured on the battle clock.
 if(!ultArmor(b)&&elapsed+1e-6>=b.heartStunUntil){
  b.heartStunUntil=elapsed+HEART.staggerCD;
  stopFighter(b,Math.max(b.stun,breakStun(b),HEART.stagger*TEMPO));
  b.dodge=0;b.running=false;b.flash=Math.max(b.flash,.106);
  pulse(b.x,b.y-120,'#ffb6d9',.25,91,true);
  burst(b.x,b.y-121,pink,14,.76);tone(245,73,.17,.45,'triangle')
 }
 let damage=mode===3?0:Math.round(HEART.tick*f.power);
 b.hp=Math.max(0,b.hp-damage);b.flash=Math.max(b.flash,.048);
 spirit(b,1);f.combo++;f.comboT=1.04;f.best=Math.max(f.best,f.combo);
 effect('dmg',b.x+27*p.dir,b.y-185,'#ff9ac2',.39,{txt:String(damage),heavy:false});
 burst(b.x,b.y-113,pink,7,.42);tone(660,988,.18,.14);
 if(!b.hp)finishHit(f,b)
}

function exePose(f,a){
 const m=a.m,t=a.t-a.wind,z=clamp(a.t/a.wind),r=clamp((t-m.times.at(-1))/m.rec);
 let id=m.frames[a.i],lift=0,step=0,rot=0,sx=1,sy=1;
 if(m.type==='water'){
  if(t<0){if(m.id==='c'&&z<.46)id=12;step=-4*z}
  else{
   step=-10*Math.sin(PI*clamp(r*2));rot=-.045*(1-r);
   if(r>.61)id=m.id==='c'?13:10;
   if(r>.87)id=16
  }
 }else if(m.type==='heart'){
  id=t<0?(z<.34?28:29):r<.52?30:31;
  lift=10*Math.sin(PI*a.t/a.finish);step=t<0?-5*z:18*(1-r);
 }else{
  const down=id===26,age=t-(m.times[a.i-1]||0);
  if(t<0){
   if(z>.44)id=21;
   lift=57*clamp((z-.42)/.58);rot=-.075*Math.sin(z*PI)
  }else{
   lift=(down?79:70)*(1-clamp((r-.1)/.51)**2);
   if(r>.64)id=27;else if(r>.37||a.i<m.times.length&&age>.105)id=23;
   step=20*(1-clamp(age/.17));sx+=.054*(1-clamp(age/.14));rot=(down?.055:-.045)*(1-r)
  }
 }
 return {id,lift,step,rot,sx,sy}
}
const heartShape=new Path2D('M0 113 C-24 87 -137 27 -137 -42 C-137 -112 -51 -141 0 -78 C51 -141 137 -112 137 -42 C137 27 24 87 0 113 Z');
function rubyHeart(x,y,s,a=1){
 c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha*=a;
 c.fillStyle=lingrad(0,-112,0,113,'#ffd0e0','#ff4374','#f3003d','#be003c','#ff7095');c.fill(heartShape);
 c.strokeStyle='#fff1e9';c.lineWidth=s<.2?9:4;c.stroke(heartShape);
 if(s>.19){
  c.save();c.scale(.914,.908);c.strokeStyle='#ffbddc';c.lineWidth=2.1;c.stroke(heartShape);c.restore();
  path('M-116 -39 C-114 -95 -62 -111 -29 -78 Q-67 -86 -86 -47 Q-116 -5 -116 -39','#fff5f3df');
  path('M12 90 Q108 7 116 -29 Q122 20 12 90','#ff91bc');
  circle(-102,-10,5,white);star(79,-80,48,white)
 }c.restore()
}
function drawHeart(m){
 let t=m.t,x=m.x,y=m.y-133+Math.sin(t*3.5)*8,q=clamp(t-5),beat=Math.sin(t*5+q*q*17);
 let s=(.969+.039*beat+q*.088)*(.21+.79*ease(clamp(t/.25)));
 c.save();
 if(m.warn){
  let w=HEART.blast,h=HEART.blastDepth;
  circle(x,m.y,w,'#fa184132','#ff456a',3,h);
  circle(x,m.y,w*(1-q),null,'#fff1db',3,h*(1-q));
  for(let i=0;i<20;i++){let u=i*TAU/20;line(x+Math.cos(u)*w,m.y+h*Math.sin(u),x+Math.cos(u)*(w-12),m.y+(h-6)*Math.sin(u),white,2)}
 }
 glow(x,m.y,192,pink,.46,.28);circle(x,m.y,136,null,'#ffa8c986',2,34);
 glow(x,y,240+15*beat,'#ff1964',.76);
 for(let j=0;j<12;j++){
  let u=(j*.347+t*.76)%1,dy=Math.sin(j*172)*88;
  rubyHeart(x-m.dir*(91+u*137),y+dy-48*u,.037+.046*Math.sin(j*3.32)**2,1-u)
 }
 rubyHeart(x,y,s,.92);
 c.translate(x,y);c.rotate(-.31*m.dir);
 for(let j=0;j<2;j++){
  let u=t*1.9+j*PI;
  c.beginPath();c.ellipse(0,0,173*s,56*s,0,u-1.94,u);
  c.strokeStyle= j?'#ffdb90':'#fff1fa';c.lineWidth=2.2;c.stroke();
  let X=Math.cos(u)*173*s,Y=Math.sin(u)*56*s;
  glow(X,Y,27,pink,.77);star(X,Y,35,white);c.save();c.translate(X,Y);c.rotate(PI/2);star(0,0,24,white);c.restore()
 }
 c.restore()
}
function drawWater(m){
 for(let i=-2;i<=2;i++){
  let u=clamp(m.dist/154),x=m.x+m.dir*(m.tip-106)*(1-u),y=pelletY(m,i)-mix(m.muzzle,132,u)+i*4*u;
  c.save();c.translate(x,y);c.scale(m.dir,1);c.rotate(i*m.spread*.5);
  let len=Math.min(Math.max(24,m.dist+106-m.tip+12),112+18*Math.cos(i*9));
  c.scale(len/110,1);
  glow(-22,0,53,'#46d9ff',.57,.38);
  path('M-110 0 L-13 -5 Q12 -8 8 3 Q5 10 -10 6Z',lingrad(-110,0,10,0,'#008bff00','#14bfff','#aeffff'));
  path('M-72 0 Q1 -10 6 -1 L0 1 Z',white);
  circle(-37,8,2.5,'#baf9ff');circle(-60,-7,2.2,null,white,1);
  c.restore()
 }
}
function exeEffect(e,p,q){
 if(e.k==='kick'){
  c.scale(e.dir,e.down?-1:1);c.globalAlpha=q*q;
  c.rotate(-.57+p*1.36);c.globalCompositeOperation='lighter';
  path('M-113 -101 Q137 -94 100 55 Q90 -58 -113 -101',lingrad(-116,0,107,0,'#1c43ff00','#00b9ff','#bbffff'));
  path('M-130 -81 Q77 -83 98 58 Q64 -62 -130 -81',white);star(85,-24,55,white)
 }else{
  glow(0,0,HEART.blast*1.3,pink,q);c.globalAlpha=q;
  let wave=.55+.45*ease(p*2.6);
  circle(0,123,HEART.blast*wave,'#ff477e23','#ffcfdf',q*5,HEART.blastDepth*wave);
  rubyHeart(0,0,1.05+p*.91,q*.36);
  for(let j=0;j<23;j++){
   let u=j*TAU/23,r=(HEART.blast*.54+Math.sin(j*13.32)*85)*ease(p)+84;
   let x=r*Math.cos(u),y=r*Math.sin(u)*.77-36*p;
   c.save();c.translate(x,y);c.rotate(p*Math.sin(j)*1.6);
   rubyHeart(0,0,(.055+.089*Math.sin(j*7)**2)*(.55+q));star(10,-9,27,white);c.restore()
  }
 }
}

function propPose(f,a){
 let m=a.m,k=m.type,t=a.t-a.wind,z=a.t/a.wind,r=(t-m.times.at(-1))/m.rec;
 let id=m.frames[a.i],step=0,lift=0,rot=0,sx=1,sy=1;
 if(t<0){
  if(k==='chair'){id=z<.42?24:25;if(m.id==='end')lift=Math.sin(z*PI)*55}
  else if(k==='bottle')id=z<.44?20:21;
  else if(k==='wave'||k==='fire')id=z<(k==='wave'?.48:.61)?28:29;
  else if(k==='bite')id=z<.27?12:20;
  else if(m.id==='c'){id=z<.28?12:13;lift=Math.sin(z*PI)*29}
  else if(z<.28)id=17;
  step=-7*z;rot=-.065*z;
 }else{
  let p=clamp((t-m.times[a.i-1])/.146);step=(1-p)*17;sx=1+(1-p)*.058;
  if(k==='bottle')id=r<.47?22:23;
  else if(k==='chair')id=r<.59?26:27;
  else if(k==='wave'||k==='fire')id=r<.61?30:31;
  else if(k==='bite'){
   id=a.i===1&&t<.129?21:r<.55?22:23;step+=22*(1-clamp(r));rot=.085
  }else if(r>.52)id=f.dog?(r>.78?27:26):(m.id==='c'?12:17);
  else if(k==='poke'&&p>.65&&r<0)id=24;
 }
 return {id,step,lift,rot,sx,sy}
}
function weaponContact(f,a,i,heavy){
 let k=a.m.type,dir=f.dir,x=f.x+dir*135,y=f.y-125;
 if(k==='bite'){
  effect('jaws',x,f.y-167,'#ffe992',.255,{dir});tone(240,78,.16,.51,'sawtooth');hiss(950,260,.21,.91);
 }else if(k==='chair'||a.m.id==='c'){
  effect('smash',x,f.y-50,'#ffc469',.31,{dir});pulse(x,f.y,gold,.34,136);tone(118,37,.27,.75,'triangle');
 }else if(k==='fire'){
  for(let i=0;i<4;i++)effect('blaze',x-dir*i*97,y+(i%2)*21,'#ff4a15',.52-i*.047,{dir});
  hiss(527,98,.7,1.5);tone(126,30,.7,.95);
 }else if(f.dog||a.m.id==='a'||a.m.id==='riposte'){
  effect('fist',x-dir*45,y-12,f.dog?'#ffcf74':'#8fe9ff',.186,{dir});
  if(f.dog)tone(337,151,.136,.4,'triangle')
 }else effect('sweep',f.x,y,colors[f.n],.245,{dir,angle:i?-.82:.4,wide:1,rev:i>0})
}
function fireRibbon(e,p,q){
 c.scale(e.dir,1);c.translate(72*p,-47*p);c.globalAlpha*=q*.9;
 let g=lingrad(-260,0,105,0,'#ab050000','#eb250590','#ff8d0a','#ffee84');
 for(let i=0;i<7;i++){
  c.save();c.translate(0,(i-3)*20);c.rotate(.24*Math.sin(i*17+p*8));
  c.scale(.73+.25*Math.cos(i*13+p*4),q*.9+.12);
  path('M104 -20 Q-15 -55 -87 -20 Q-154 3 -287 -65 Q-180 -1 -119 -3 Q-195 12 -247 3 Q-134 36 4 14 Q96 12 104 -20Z',g);c.restore()
 }
 c.globalCompositeOperation='lighter';glow(7,0,161,'#fb5413',.64,.8);
 path('M84 -11 Q-7 -40 -99 0 L-161 -10 Q-49 33 84 -11','#ffc847');
 for(let j=0;j<16;j++){let x=-((j*111)%363),y=Math.sin(74*j)*99-p*53;line(x,y,x+38*q,y-9,'#ff9a1c',2.4)}
}
function extraEffect(e,p,q){
 if(e.k==='blaze'){fireRibbon(e,p,q);return}
 c.scale(e.dir,1);c.globalAlpha*=q;c.globalCompositeOperation='lighter';
 if(e.k==='jaws'){
  for(let d of [-1,1]){
   c.save();c.scale(1,d);c.translate(0,-Math.max(0,36-142*p));c.rotate(-.14);
   path('M-91 -80 Q-12 -46 57 -69 Q31 -39 12 -14 L10 -41 L-10 -14 L-16 -40 L-41 -13 L-42 -46Z',lingrad(0,-69,0,0,'#ff781933','#fff6c1'));
   c.restore()
  }
 }else if(e.k==='smash'){
  c.translate(0,38);c.scale(.81+ease(p)*.57,1);
  for(let i=0;i<9;i++){
   c.save();c.rotate((i-4)*.32);c.scale(1,.65+Math.abs(Math.sin(i*63))*.65);
   path('M0 -4 L-7 -43 L0 -187 L6 -67Z',lingrad(0,0,0,-170,'#fff7c5','#ffa43000'));c.restore()
  }
 }
}
function dogSpirit(f,a){
 let t=a.t-a.wind,k=clamp(a.t/a.wind),out=clamp(1-t/.91),emerge=ease(k*1.25);
 let x=clamp(f.x-141*f.dir,280,1320)+f.dir*(t>0?ease(t*3)*89:0);
 let h=563*mix(.68,1,emerge);c.save();
 c.translate(x,f.y+41+108*(1-emerge));c.scale(f.dir,1);c.globalAlpha=clamp(emerge*out*.83);
 glow(0,-319,366,'#ffaa24',.22);
 c.drawImage(assets.at(-1),-h*.5,-h,h,h);
 c.restore()
}
function drawMissile(o){
 c.save();c.translate(o.x,o.y);c.scale(o.dir,1);
 if(!o.wave){
  circle(0,0,20,'#0707116e',null,1,6);
  c.translate(0,-146-48*Math.sin(o.dist/o.range*PI));
  glow(0,0,68,'#ffa111',.39);
  for(let i=-1;i<=1;i++)line(-94,14*i,-9,9*i,lingrad(-94,0,0,0,'#ff943000','#fff9d7'),2);
  c.rotate(o.t*14+.79);
  path('M-6 -34 H6 L6 -19 Q6 -13 13 -7 V27 Q11 30 7 30 H-9 Q-13 29 -13 24 V-7 Q-6 -15 -6 -19Z',lingrad(-13,0,13,0,'#451808','#c7630f','#421508'),'#ffda82',1.7);
  path('M-13 -3 H13 V18 H-13Z','#fce7ac','#301508');circle(0,7,7,'#b22816',gold);
  line(-8,-34,8,-34,gold,4);line(-9,-5,-9,21,'#fff3bc',2);
 }else{
  c.translate(0,-133);c.globalCompositeOperation='lighter';let s=clamp(o.t*7,.48,1);
  c.scale(s,s);glow(-60,0,208,'#ff9e14',.41,.99);
  for(let j=0;j<3;j++){
   c.save();c.translate(-74*j,0);c.scale(1,1-j*.11);c.globalAlpha=1-.23*j;
   path('M-193 -202 Q171 -33 -123 147 Q49 -9 -193 -202Z',lingrad(-185,0,11,0,'#ff8f0000','#ffb022','#fffbd6'));
   c.restore()
  }
  for(let i=0;i<18;i++){
   let y=(i*79)%227-113;let d=(i*167+o.t*526)%339;
   line(-d-104,y,-d,y+8,'#ffe09b99',i%3+1)
  }
  star(-14,0,119,white)
 }
 c.restore()
}

const shaoMoves={},peach='#ff8196',jadeWind='#b8ff64';
setMove(shaoMoves,'a','正蹬',.088,.224,220,79,103,31,17,.247,19,[8,9]);
setMove(shaoMoves,'b','回旋踢',.113,.256,235,86,113,40,21,.30,27,[10,11]);
setMove(shaoMoves,'c','斧落',.155,.355,232,91,123,63,32,.373,122,[13,14]);
setMove(shaoMoves,'rush','脚气',.182,.352,960,67,0,93,32,.38,87,[20,21],[0],'windKick');
setMove(shaoMoves,'break','裂石踵',.203,.401,236,93,205,122,110,.476,118,[22,23]);
setMove(shaoMoves,'flurry','旋风腿',.151,.327,246,88,221,52,22,.31,78,[20,24,25,26],[0,.148,.312]);
setMove(shaoMoves,'end','脚气连环',.181,.427,958,95,458,66,35,.398,202,[20,25,26,21],[0,.166,.372],'windKick');
shaoMoves.end.damageList=[64,68,94];
setMove(shaoMoves,'riposte','截腿',.066,.253,235,94,288,140,73,.44,99,[20,11]);
setMove(shaoMoves,'ult','桃符助我！',.816,.73,1700,124,0,418,120,.8,321,[28,30],[0],'stomp');
const shaoGuide=[['L','脚气   25','伸腿向前放出一团脚气，沿直线飞行。'],['J → L','裂石踵   25','高抬腿后劈下，最多削减 50 杀气。'],['JJ → L','旋风腿   25','低扫起手，腾空回旋后双脚飞踢。'],['JJJ → L','脚气连环   50','追身连踢两次，伸腿放出脚气收尾。'],['U','桃符助我！','召来天降巨足，踩向桃花阵标记的区域。']];
function shaoGlyph(i){
 return [i===3?'M-19 -21H19V23L0 16L-19 23Z M-3 -10L-13 -2L-5 2L-10 10L0 5L10 10L5 2L13 -2L3 -10L0 -17Z':i===2?'M-26 -12H7Q18 -14 12 -21Q27 -20 21 -9Q19 -5 12 -5H-26Z M-20 0H17Q30 0 23 13Q19 17 13 13Q21 6 11 6H-20Z M-23 10H0Q11 12 4 24L-3 22Q0 16 -6 16H-23Z':'M-25 8 L-4 -6 L12 -20 L18 -16 L16 -3 L27 3 L26 10 L10 9 L2 6 L-10 18 L-25 20 Z']
}
function shaoPose(f,a){
 let m=a.m,t=a.t-a.wind,z=clamp(a.t/a.wind),r=clamp((t-m.times.at(-1))/m.rec),age=t-(m.times[a.i-1]||0);
 let id=m.frames[a.i],step=0,lift=0,rot=0,sx=1,sy=1;
 if(m.type==='stomp'){id=z<.22?28:z<.87?29:r<.65?30:31;rot=-.024*Math.sin(z*PI)}
 else if(t<0){
  step=-5*z;rot=-.039*z;
  if(m.id==='break'||m.id==='c'){if(z<.3)id=12;lift=34*Math.sin(z*PI)}
  if(m.id==='end')lift=38*z
 }else{
  let v=1-clamp(age/.147);step=10*v;sx+=.036*v;
  if(m.id==='break')lift=32*v;
  if(m.id==='flurry'&&t>.088)lift=88*Math.sin(PI*clamp((t-.088)/.397));
  if(m.id==='end')lift=38*clamp(1-t/.38)+65*Math.sin(PI*clamp(t/.372));
  if(r>.57&&['break','flurry','c'].includes(m.id))id=27;
  if(r>.8)id=16
 }
 return {id,step,lift,rot,sx,sy}
}
function kickContact(f,a,i){
 let id=a.m.frames[i+1],down=[14,23,24].includes(id);
 effect('kick',f.x+102*f.dir,f.y-(down?81:146),jadeWind,.196,{dir:f.dir,down});
 pulse(f.x+152*f.dir,f.y-(down?46:140),gold,.183,67,true)
}
function sendVapor(f,a,i){
 let x=f.x+f.dir*140;
 missiles.push({vapor:true,x,y:f.y,dir:f.dir,t:0,travel:0,owner:f,action:a,i});
 burst(x,f.y-143,jadeWind,12,.71);tone(215,64,.308,.47,'triangle');hiss(420,1800,.31,.67)
}
function stepVapor(p,dt){
 let b=other(p.owner),m=p.action.m,dx=dt*1260;
 p.t+=dt;p.travel+=dx;p.x+=p.dir*dx;
 if(Math.abs(b.x-p.x)<83&&Math.abs(b.y-p.y)<=(m.id==="end"?Math.round(m.depth*SHOT_SCALE):m.depth)&&b.immune<=0){
  p.dead=true;resolve(p.owner,p.action,p.i,p);pulse(p.x,p.y-121,jadeWind,.41,137,true);burst(p.x,p.y-132,jadeWind,27,1.21)
 }else if(p.x<0||p.x>W||p.travel>m.range-140)p.dead=true
}
function drawVapor(p){
 c.save();c.translate(p.x,p.y-139);c.scale(p.dir,1);
 glow(0,0,150,'#99ff31',.56,.74);
 for(let j=12;j>=0;j--){
  let x=-j*17,y=Math.sin(j*.66+p.t*17)*26,r=43-j*2;
  c.globalAlpha=(1-j/14)*.85;circle(x,y,r,lingrad(x,y-r,x,y+r,'#eaff83','#86d438','#20704b'),'#e7ff986b',1.5);
  circle(x+5,y-12,r*.27,'#ffffb466')
 }
 c.globalAlpha=1;
 path('M-155 -44 Q46 -126 66 -5 Q61 75 -121 51 Q65 59 47 -19 Q33 -85 -155 -44','#eaffae');
 for(let i=0;i<4;i++){let x=-68+i*29,y=-66+9*Math.sin(p.t*15+i);c.beginPath();c.moveTo(x,y+32);c.bezierCurveTo(x+23,y+8,x-15,y+8,x+2,y-23);c.strokeStyle='#efff90';c.lineWidth=4;c.stroke()}
 c.restore()
}
function peachChime(){
 for(let j=0;j<5;j++){let hz=[440,554,660,880,1108][j];tone(hz,hz*.99,.52,.22,'sine',j*.091)}
 hiss(226,2460,.9,.6)
}
function stompImpact(x,y){
 burst(x,y-26,peach,62,1.85);pulse(x,y,peach,.63,474);pulse(x,y,gold,.49,323);effect('rubble',x,y-11,peach,.78);
 tone(123,19,.83,1.2);hiss(980,53,.62,1.58);shake=19
}
function peachField(f,a){
 let z=clamp(a.t/a.wind),x=a.targetX,y=a.targetY;
 c.save();c.globalAlpha=clamp((a.finish-a.t)*3.1);
 glow(x,y-57,403,peach,.42,1.7);
 for(let i=0;i<47;i++){
  let d=(i*371+382*a.t)%988;
  c.save();c.translate((151*i+82*Math.sin(a.t*3+i))%1660,d-42);c.rotate(i+a.t*3);
  c.scale(.53+i%4*.21,1);path('M0 -8 Q-21 -17 0 16 Q21 -17 0 -8',i%2?'#ff94ab':'#ffd7c7');c.restore()
 }
 c.translate(x,y);circle(0,0,258,'#ed35364f',gold,3,124);c.scale(1,124/258);
 circle(0,0,245,null,'#ffa889',2);circle(0,0,258*z,null,'#fff6e3',6);
 c.rotate(a.t*.81);
 for(let i=0;i<10;i++){c.rotate(PI/5);path('M0 0 Q-112 -143 -14 -207 L0 -184 L14 -207 Q112 -143 0 0','#ff749433','#ffb592',2);diamond(0,225,7,white)}
 c.restore()
}
function peachFoot(f,a){
 let t=a.t-a.wind,z=clamp(a.t/a.wind),p=clamp((z-.6)/.4),r=clamp((t-.255)/.43);
 if(p===0)return;
 let w=555,x=a.targetX,y=(a.targetY+47)*(p*p)-50-557*r*r;
 c.save();c.translate(x,y);c.scale(f.dir,1);c.globalAlpha=1-r;
 for(let j=0;j<13;j++)line(-249+41*j,-952,-249+41*j,-68-(j*73%240),'#ffab927b',j%3+1);
 glow(-21,-154,357,'#ff654f',.39,1.32);
 let im=assets.at(-3);
 c.drawImage(im,0,11,im.width,34,-w/2,-1120,w,589);
 c.drawImage(im,-w/2,-w*.967,w,w);
 if(t>=0){glow(0,-14,399,'#ffd678',.9,.18);star(0,-11,502*clamp(1-t/.38),white)}
 c.restore()
}

// Frame 00–15: stance, defense, locomotion, basics. 16–31: counters, skills and super.
const riceMoves={},mechMoves={},leafMoves={};
function close12(t,armor){
 const a=armor;
 setMove(t,'a',a?'重装直拳':'寸突',a?.11:.071,.205,a?301:160,a?90:62,86,a?47:33,16,.248,15,[8,9]);
 setMove(t,'b',a?'铁腕':'短勾',a?.126:.092,.231,a?324:169,a?93:66,98,a?56:39,22,.29,18,[10,11]);
 setMove(t,'c',a?'破城蹬':'弹踢',.145,.32,a?355:194,a?100:74,109,a?92:65,38,.37,126,[13,14]);
 setMove(t,'riposte',a?'反冲拳':'回身拳',.073,.23,a?325:190,93,224,a?176:133,62,.43,84,[18,9]);
 setMove(t,'ult','魔导机装',.571,.4,0,0,0,0,0,0,0,[28,30],[0],'morph')
}
close12(riceMoves,false);close12(mechMoves,true);
setMove(riceMoves,'rush','贴身肘',.139,.285,164,70,160,96,33,.38,46,[20,21]);
setMove(riceMoves,'break','升龙拳',.17,.34,181,81,133,128,109,.47,85,[22,23]);
setMove(riceMoves,'flurry','旋踢',.14,.332,192,80,158,53,24,.34,89,[12,24,25,26],[0,.126,.259]);
setMove(riceMoves,'end','流星连打',.138,.38,198,86,263,74,28,.36,167,[20,21,23,26],[0,.162,.33]);
setMove(mechMoves,'rush','光轨炮',.205,.315,1590,79,0,133,39,.364,99,[20,21],[0],'laser');
setMove(mechMoves,'break','穿甲炮',.24,.36,1590,89,0,154,108,.453,123,[22,23],[0],'laser');
setMove(mechMoves,'flurry','三连射',.183,.32,1590,92,0,62,24,.31,97,[20,21,24,26],[0,.171,.345],'laser');
setMove(mechMoves,'end','歼星光束',.261,.472,1590,109,0,71,33,.435,185,[22,23,23,23,23],[0,.116,.232,.348],'laser');
for(const [i,id] of ['a','b','c'].entries())setMove(leafMoves,id,['芽光','流萤','星种'][i],.12+i*.025,.252+i*.04,1190,64+i*6,0,29+i*10,14+i*4,.238+i*.032,15+i*13,[[8,9],[10,11],[13,14]][i],[0],'orb');
setMove(leafMoves,'rush','新月斩',.144,.25,301,81,108,83,26,.31,18,[20,21],[0],'saber');
setMove(leafMoves,'break','落月斩',.165,.31,324,87,125,101,102,.39,29,[22,23],[0],'saber');
setMove(leafMoves,'flurry','赤焰狂放',.203,.343,341,90,101,116,38,.43,114,[24,26],[0],'fury');
setMove(leafMoves,'end','赤焰狂放',.198,.376,341,90,130,67,32,.354,142,[20,24,25,26],[0,.151,.312],'fury');
setMove(leafMoves,'riposte','镜返',.075,.253,312,99,180,136,62,.4,89,[18,21],[0],'saber');
setMove(leafMoves,'ult','雷云列阵',.66,.437,1600,119,0,139,53,.443,139,[28,30,30,30,30,30,30],[0,.187,.374,.561,.748,.935],'storm');
function nextSkill(f){
 if(f.leaf&&f.rage>0)return f.bladeT>0&&f.blade===1?'break':'rush';
 return paths[f.chain||(f.leaf&&f.bladeT>0?f.blade:0)]}
function skillCost(f,m){return f.leaf&&f.rage>0&&m.type==='saber'?0:m.cost}
function abilityTick(f,seconds){
 if(f.mech>0){
  f.sp=0;f.mech=Math.max(0,f.mech-seconds);
  if(f.mech<1e-7){
   f.mech=0;
   if(f.move)cancel(f);
   pulse(f.x,f.y-152,'#88edff',.35,218,true);burst(f.x,f.y-154,'#6bdfff',24,.88);
   tone(704,138,.44,.28)
  }
 }
 if(f.rage>0&&(f.rage-=seconds)<1e-7){f.rage=0;exhaust(f,false,true)}
 if(f.bladeT>0){f.bladeT=Math.max(0,f.bladeT-seconds);if(!f.bladeT)f.blade=0}
}
function contact12(f,a,i){
 const m=a.m,d=f.dir;
 if(m.type==='morph'){
  f.mech=25;f.sp=f.charge=0;
  pulse(f.x,f.y,'#55dcff',.5,394);pulse(f.x,f.y-172,'#9df7ff',.51,274,true);burst(f.x,f.y-169,'#81eeff',43,1.6);
  effect('assemble',f.x,f.y,'#86edff',.52);shock(.077,11,'#81eeff',.153);
  tone(88,462,.54,.44,'triangle');hiss(4200,135,.58,1.23);return true
 }
 if(m.type==='orb'){
  missiles.push({owner:f,action:a,orb:true,x:f.x+d*112,y:f.y,t:0,dir:d,travel:0,r:23+6*f.chain});
  tone(523+f.chain*81,1060,.32,.21);return true
 }
 if(m.type==='laser'){
  const s=scaleF(f),[mx,my]=({21:[147,184],23:[139,166],24:[130,147],26:[166,177]})[m.frames[i+1]];
  effect('cannon',f.x+d*(mx*s-10),f.y-my*s,'#42e5ff',m.id==='end'?.31:.226,{dir:d,wide:m.id==='end'?1.5:1});
  tone(1320,92,.26,.34,'triangle');hiss(5310,296,.245,1);shake=Math.max(shake,4)
 }else if(f.rice){
  let kick=[14,24,25,26].includes(m.frames[i+1]);
  if(f.mech&&['a','b','c'].includes(m.id)){
   const level='abc'.indexOf(m.id)+1;
   effect('armorDrive',f.x+d*88,f.y-[0,199,210,138][level],'#37deff',level===3?.26:.19,{dir:d,level,reach:m.range-88});
   hiss(3400,97,.19,.64);tone(195,56,.15,.33,'sawtooth')
  }
  effect('fist',f.x+d*(f.mech?185:95),f.y-(kick?117:151)*(f.mech?1.4:1),'#93e6ff',.163,{dir:d,kick,ult:false})
 }else if(m.type==='saber'||m.type==='fury'){
  if(m.type==='saber'&&m.cost){f.blade=m.id==='rush'?1:2;f.bladeT=1.28}
  if(m.type==='fury'&&!i&&f.rage<=0){
   f.rage=10;f.blade=f.bladeT=0;
   effect('word',f.x,f.y-254,'#ff7364',.76,{txt:'狂暴'});burst(f.x,f.y-114,'#ff332a',35,1.41);pulse(f.x,f.y,'#ff4633',.39,318);
   tone(190,788,.46,.34,'triangle')
  }
  effect('lightBlade',f.x+d*39,f.y-121,f.rage?'#ff4738':'#62ffbb',.239,{dir:d,flip:m.id==='break'||i===1});
  tone(825,105,.2,.23,'triangle')
 }
 return false
}
function stepOrb(p,dt){
 let b=other(p.owner),m=p.action.m,step=dt*437;
 p.x+=step*p.dir;p.travel+=step;p.t+=dt;
 if(Math.abs(p.x-b.x)<p.r+38&&Math.abs(p.y-b.y)<=m.depth&&b.immune<=0){
  p.dead=true;resolve(p.owner,p.action,0,p);pulse(p.x,p.y-140,'#7dffc3',.245,106,true);
 }else if(p.travel>m.range-112||p.x<0||p.x>W)p.dead=true
}
function stormX(a,i){
 const length=Math.min(1280,a.facing>0?1510-a.start:a.start-90);
 return a.start+a.facing*(Math.min(146,length*.45)+i*(length-Math.min(146,length*.45))/5)
}
function lightning(f,a,i){
 const x=stormX(a,i),y=a.ys;
 effect('thunder',x,y,'#89acff',.344,{seed:i});burst(x,y-12,'#adcaff',26,1.17);pulse(x,y,'#c9ceff',.32,208);
 hiss(8120,78,.482,1.05);tone(137,30,.406,.67,'triangle');shake=Math.max(5,shake);
 return x
}
function pose12(f,a){
 const m=a.m,t=a.t-a.wind,z=clamp(a.t/a.wind),age=t-(m.times[a.i-1]||0),r=clamp((t-m.times.at(-1))/m.rec);
 let id=m.frames[a.i],step=0,lift=0,rot=0,sx=1,sy=1;
 if(m.id==='ult'){id=z<.42?28:z<1?29:r<.62?30:31;lift=f.leaf?24*Math.sin(Math.PI*a.t/a.finish):0}
 else if(t<0){if(z<.21)id=16;step=-7*z;rot=-.045*z}
 else{
  let snap=1-clamp(age/.124);step=11*snap;sx+=.033*snap;
  if(f.rice&&!f.mech&&['flurry','end'].includes(m.id))lift=52*Math.sin(PI*clamp((t-.093)/.431));
  if(m.type==='laser')step=-13*snap;
  if(r>.54&&['c','end','flurry'].includes(m.id))id=27;
  if(r>.81)id=16
 }
 return {id,step,lift,rot,sx,sy}
}
function guide12(f){
 if(f.leaf)return [['L','新月斩   25','法杖化作光剑。连按三次杀气键可依次出三段。'],['J → L','落月斩   25','向下纵斩削减格挡杀气。狂暴时免费循环前两段，不续时。'],['JJ → L','赤焰狂放   25','狂暴 10 秒禁普攻，自然结束破防 3 秒。'],['JJJ → L','赤焰狂放   50','狂暴攻击不可弹反，格挡仍受 30% 伤害。'],['U','雷云列阵','六道雷击。退狂暴时回满杀气，免破防。']];
 return [['L','贴身肘   25','常态短打突进，机甲模式改为远距光轨炮。'],['J → L','升龙拳   25','上勾拳削减格挡杀气，机甲改为穿甲炮。'],['JJ → L','旋踢   25','连扫三次，机甲模式改为三连射。'],['JJJ → L','流星连打   50','拳脚追击，机甲模式改为四段歼星光束。'],['U','魔导机装','变身巨型机甲 25 秒，期间无法获得绝技值。']]
}

const locations=['秋庭武馆','残楼落日','新宿霓虹','夜雨苇原'];
let arena=0,preferred=0;
try{preferred=arena=Number(localStorage.getItem('madDogs.arena'))&3}catch{}
function choosingNow(){return overlay==='choose'||overlay==='guide'&&previous==='choose'}
function sceneId(){return choosingNow()?(draftMode===4?0:preferred):arena}
function backdrop(){
 const id=sceneId();return assets[id?atlas.length+id:0]
}
function changeArena(dir){
 if((overlay==='choose'?draftMode===4:run)||overlay==='guide')return;
 preferred=(preferred+4+dir)%4;
 try{localStorage.setItem('madDogs.arena',preferred)}catch{}
 if(!run)arena=preferred;
 if(!overlay&&state==='play')hint(locations[arena],1);
 sfx('ui')
}
function stageButton(x,y,s,locked){
 c.save();c.translate(x,y);c.scale(s,s);
 const lit=!locked&&hitbox('stage',x-s*164,y-s*34,s*328,s*68);
 path('M-163 0L-140 -29H140L163 0L140 29H-140Z','#06101cec',lit?white:brass,2);
 if(!locked){
  path('M-142 0L-129 -9V9Z M142 0L129 -9V9Z',gold);
  buttons[buttons.length-1].half=x
 }
 txt(locked?'四景轮换':(touch?'':pad.active?'R3  ':'G  ')+locations[sceneId()],0,0,touch?30:26,lit?white:paper,'center','bold');c.restore()
}
function weather(id,front){
 c.save();
 if(id===1){
  if(!front){glow(559,259,306,'#ffa241',.38+.04*Math.sin(clock*1.6));glow(559,259,568,'#ff9717',.28,.098)}
  for(let i=0;i<(front?15:65);i++){
   let p=(i*.1761+clock*.071)%1;
   c.globalAlpha=Math.sin(PI*p)*.72;
   circle((i*377+clock*41+35*Math.sin(i+clock))%1620,792-p*660,front?2.8:1.3,'#ffdf99')
  }
 }else if(id===2&&!front){
  for(let [x,y,col] of [[96,216,'#ff304f'],[708,122,'#fd249e'],[877,267,'#39acff'],[1361,131,'#ff4fac'],[1530,160,'#18d4ff']]){
   let v=.25+.13*Math.sin(clock*2.2+x);
   glow(x,y,132,col,v);glow(x,609,93,col,v*.5,2)
  }
  for(let i=0;i<32;i++){
   let x=(i*303+clock*14)%1640-23,y=525+((i*87)%242)+3*Math.cos(i+clock*3);
   line(x,y,x+26,y,i%2?'#ff83de45':'#a8ffff43',1.7)
  }
 }else if(id===3){
  if(!front){glow(1206,106,291,'#82c9ff',.22);glow(1304,280,26,'#ff2f1e',.53+.28*Math.sin(clock*3))}
  c.strokeStyle=front?'#b8e0ff50':'#a9ddff42';c.lineWidth=front?1.65:.8;c.beginPath();
  for(let i=0;i<(front?66:170);i++){
   let u=(i*.618+clock*(front?1.64:1.17))%1,x=(i*887)%1850-215*u,y=u*975-48;
   c.moveTo(x,y);c.lineTo(x-7,y+(front?36:22))
  }c.stroke();
  if(!front)for(let i=0;i<43;i++){
   let v=(clock*1.7+i*.3713)%1;
   c.globalAlpha=.48*(1-v);circle(i*433%1590,522+i*107%369,21*v,null,'#c9eaff',1.3,5*v)
  }
 }
 c.restore()
}

const paths=['rush','break','flurry','end'];
let duel=null,replaying=false;
const localHero=()=>fighters[duel?.side||0], bot=f=>f.n&&!duel, mine=f=>!duel?.watching&&f===localHero();
let axisX=0,axisY=0;
let player,enemy,fighters,mode=0,state,overlay='',clock=0,elapsed=0,freeze=0,slow=0,zoom=0,shake=0,flash=0,flashColor,fin=0,win=false,command=null,notice='',noticeT=0,fx=[],dust=[],ghosts=[],lastInput=0;
const modes=['切磋','高手','练招','练守','战役','联机'];
function fighter(n){
 return {...rosterFlags(picks[n],n),seal:0,jam:0,power:1,maxHp:BASE_HP,x:n?1090:510,y:645,dir:n?-1:1,hp:BASE_HP,lag:BASE_HP,qi:(mode===2||mode===3)?100:75,sp:mode===2?100:0,mustRelease:false,regenAge:0,skillLink:0,blockAge:0,pressure:0,move:null,walk:0,running:false,block:false,lock:0,perfect:0,parryCD:0,counter:0,stun:0,broken:0,dodge:0,cd:0,vx:0,vy:0,flash:0,glint:0,combo:0,comboT:0,best:0,chain:0,chainT:0,think:.6,plan:0,defend:0,agro:0,hitcount:0,immune:0,charge:0,cool:0,warning:0,wet:0,heartStunUntil:0}
}
function reset(){
 player=fighter(0);enemy=fighter(1);fighters=[player,enemy];state='ready';overlay='';elapsed=freeze=slow=zoom=shake=flash=fin=noticeT=0;fx=[];missiles=[];ghosts=[];dust=[];command=null;keys.clear()
}
const other=f=>fighters[1-f.n],dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.6);
function hint(msg,t=.85){notice=msg;noticeT=t}
function wake(){if(state==='ready'){state='play';enemy.think=.51;sfx('ui')}}
function queue(key){wake();if(state==='play'){command={key,left:key==='j'?.225:.26};lastInput=clock}}
function face(f){if(Math.abs(other(f).x-f.x)>5)f.dir=Math.sign(other(f).x-f.x)}
function guard(f){
 if(f.qi<=0||f.mustRelease||f.broken>0)return;
 f.regenAge=0;
 if(!f.block){f.blockAge=0;
  face(f);f.block=true;
  if(f.parryCD<=0){f.perfect=bot(f)?.115:.165;f.parryCD=bot(f)?2.15:.41}
 }
}
function release(f){f.block=false;f.perfect=0}
function breakStun(f){return Math.max(0,f.broken-BREAK_TIME/2-1e-9)}
function attack(f,id){
 let b=other(f),m=chosenMove(f,id),ult=id==='ult';
 const basicAttack=['a','b','c'].includes(id);
 if(f.broken>0?breakStun(f)>0||!basicAttack:f.leaf&&f.rage>0&&basicAttack)return false;
 if(f.seal>0&&(m.cost||ult)){if(mine(f))hint('封笔中 · 杀气技与绝技禁用',.65);return false}
 if(ult&&f.mech>0)return false;
 if(ult?f.sp<100:f.qi<skillCost(f,m)){if(mine(f)){hint(ult?'绝技尚未蓄满':'杀气不足 · 需要 '+m.cost);tone(172,96,.2,.23)}return false}
 // Evaluate the previous move before spending or clearing its chain.
 const linkWind=!ult&&m.cost?(f.chain?.10:f.skillLink>0?.14:0):0;
 if(f.leaf&&ult&&f.rage>0){f.rage=0;qi(f,100);effect('word',f.x,f.y-235,gold,.55,{txt:'杀气回满'})}
 f.skillLink=0;
 face(f);release(f);if(ult)spirit(f,-100);else qi(f,-skillCost(f,m));if(f.leaf)f.blade=f.bladeT=0;f.counter=0;f.running=false;f.vx=f.vy=0;f.defend=0;
 let wind=m.wind+(bot(f)?(id==='ult'?.29:id==='riposte'?.17:f.agro>0?.108:id==='break'?.28:.286):0)
 if(!ult&&m.cost)wind=wind*SKILL_WIND+(linkWind+(m.cost===50?.15:0))*TEMPO;
 f.move={m,facing:f.dir,t:0,wind,targetX:b.x,targetY:b.y,i:0,start:f.x,ys:f.y,dx:0,dy:0,did:false,stop:false,swung:false,trail:0,finish:wind+m.times.at(-1)+m.rec};
 f.chainT=f.chain=0;
 if(bot(f)){f.warning=wind;if(!f.agro||m.cost)sfx('warn')}
 if(!ult&&(m.cost||id==='riposte')){effect('title',f.x,f.y-302,f.n?red:blue,.66,{txt:m.name});pulse(f.x,f.y,colors[f.n],.38,133)}
 if(id==='ult'){sfx('ult');if(f.shao)peachChime();if(f.quartet)quartetCharge(f,wind);if(f.king||f.bear)chargeDuo(f,wind);zoom=.09;slow=.09}
 return true
}
function cancel(f){f.move=null;f.warning=0;f.agro=0}
function evade(f,x,y){
 if(f.wet>0)return;
 let r=Math.hypot(x,y);if(!r){x=-f.dir;r=1}
 f.sx=x/r;f.sy=y/r*.62;f.dodge=.218;f.cd=.68;f.immune=.191;f.vx=f.vy=0;f.running=false;release(f);cancel(f);f.blade=f.bladeT=f.chain=0;f.chainT=0;sfx('dash');pulse(f.x,f.y,colors[f.n],.26,94)
}
const windowKeys=keys;
function control(dt,f=player,keys=windowKeys,ax=axisX,ay=axisY){
 let x=Number(keys.has('d'))-Number(keys.has('a')),y=Number(keys.has('s'))-Number(keys.has('w'));
 if(!x&&!y){x=ax;y=ay}
 if(breakStun(f)>0||f.stun>0||f.dodge>0||f.lock>0)return;
 let act=f.move,k=command?.key;if(k===' '&&f.wet>0){command=null;k=null}const guarding=!f.broken&&keys.has('k');if(f.broken&&k&&k!=='j'){command=null;k=null}if(k==='j'&&guarding&&!f.counter&&clock-lastInput>.12)k='k';
 if(f.seal>0&&(k==='l'||k==='u')){command=null;if(mine(f))hint('封笔中 · 杀气技与绝技禁用',.72);tone(185,85,.17,.19);k=null}
 if(!k&&keys.has('j')&&!guarding)k='j';
 if(k==='j'&&!f.broken&&f.leaf&&f.rage>0&&!f.counter){
  if(command&&mine(f))hint('狂暴中 · 普攻禁用',.63);
  command=null;k=null
 }
 if(act){
  let tail=act.t-act.wind-act.m.times.at(-1);
  if(tail<0||act.m.id==='ult')return;
  let link=f.chain>0||f.leaf&&f.bladeT>0;
  if(k===' '&&f.cd<=0&&tail>.045){evade(f,x,y);command=null;return}
  if((k==='k'||guarding)&&tail>(act.did?.062:.13)&&!['j','l','u'].includes(k)){cancel(f)}
  else if(link&&((k==='l'&&f.qi>=skillCost(f,moveFor(f,nextSkill(f)))&&tail>.035)||(k==='j'&&f.chain<3&&tail>.088)||(k==='u'&&act.did&&f.sp===100&&tail>.04))){cancel(f)}
  else return
 }
 face(f);
 if(k===' '&&f.cd<=0){evade(f,x,y);command=null;return}
 if(k==='j'||k==='l'||k==='u'){
  let id=k==='u'?'ult':k==='l'?nextSkill(f):f.counter>0?'riposte':f.chain===1?'b':f.chain===2?'c':'a';
  command=null;if(attack(f,id))return;
 }
 if(k==='k'||guarding){guard(f);if(k==='k'){command=null;if(f.block)f.lock=.165;else if(mine(f))hint('杀气不足')}}else release(f);
 let r=Math.hypot(x,y);if(r>0){
  let speed=(f.block?145:f.robot?586:495)*dt/Math.max(1,r);f.x+=x*speed;f.y+=y*speed*.66;f.running=!f.block;f.walk+=dt*12
 }
}
function brain(dt){
 let f=enemy,b=player,hard=expertAI(),open=f.seal<=0;
 if(f.move||f.stun>0||f.dodge>0||f.lock>0||mode===2)return;
 let dx=Math.abs(f.x-b.x),dy=b.y-f.y;face(f);
 if(f.broken>0){
  if(breakStun(f)>0)return;
  const reach=f.adou?760:f.exe?570:f.leaf?620:f.loaf?315:208;
  if(dx<reach&&Math.abs(dy)<36){attack(f,f.chain===1?'b':f.chain===2?'c':'a');return}
  const v=dt*(hard?414:326),ax=f.dir*Math.max(0,dx-reach*.8),ay=dy*1.8,d=Math.hypot(ax,ay)||1;
  f.x+=ax/d*v;f.y+=ay/d*v*.62;f.running=true;f.walk+=dt*10;return
 }
 if(f.counter>0&&mode!==3){attack(f,'riposte');return}
 if(open&&mode!==3&&f.sp>=100&&!f.think&&(f.rice||f.leaf&&Math.abs(dy)<116||f.brush||f.robot||f.adou||f.shao||f.loaf&&dx<769&&Math.abs(dy)<88)){attack(f,'ult');return}
 if(open&&mode!==3&&f.sp>=100&&(f.dog||f.king||f.bear&&dx<850)&&dx>244&&Math.abs(dy)<(f.king?60:88)&&!f.think){attack(f,'ult');return}
 if(f.wet>0)f.escape=false;
 if(f.escape){
  f.escape=false;f.defend=0;f.plan=1;
  let behind=(b.x-f.x)*f.dir<223&&b.x>345&&b.x<1255;
  evade(f,behind?f.dir:-f.dir,(f.y>635?-1:1)*.46);return
 }
 if(f.defend>0&&f.qi>8){guard(f);return}
 release(f);
 if(f.think>0)return;
 if(f.leaf&&f.rage>0){
  if(open&&Math.abs(dy)<70&&dx<=365){
   attack(f,f.blade===1?'break':'rush')
  }else if(!open&&dx<265)guard(f);
  else{
   const v=dt*(hard?414:326),x=f.dir*Math.max(0,dx-245),y=dy*1.8,d=Math.hypot(x,y)||1;
   f.x+=x/d*v;f.y+=y/d*v*.62;f.running=true;f.walk+=dt*10
  }
  return
 }
 if(mode!==3&&Math.abs(dy)<70){
  if(f.mech&&open&&f.qi>=25&&dx>302&&Math.abs(dy)<55){attack(f,Math.random()<.5?'rush':'flurry');return}
  if(f.leaf){
   if(f.bladeT&&open&&dx<407&&f.qi>=skillCost(f,moveFor(f,nextSkill(f)))){attack(f,nextSkill(f));return}
   if(dx>373&&dx<1110&&Math.abs(dy)<45){attack(f,f.chain===1?'b':f.chain===2?'c':'a');return}
   if(open&&dx<=373&&(f.rage||f.qi>=25)&&Math.random()<.71){attack(f,f.rage&&Math.random()<.5?'break':'rush');return}
  }
 }
 if(f.agro>0&&dx<(f.adou?921:f.exe?690:f.loaf?340:306)&&Math.abs(dy)<85){
  let id=f.chain===1?'b':'c';if(open&&f.chain===2&&f.qi>=25&&(!f.adou||dx<405)&&Math.random()<.46)id='flurry';
  attack(f,id);return
 }
 f.agro=0;
 if(!f.plan){f.plan=Math.random()<.31&&mode!==3?2:1}
 if(mode!==3&&f.shao&&open&&dx>340&&dx<819&&Math.abs(dy)<61&&f.qi>=25&&f.plan===1){attack(f,'rush');return}
 if(mode!==3&&f.adou&&dx>250&&dx<920&&Math.abs(dy)<42){attack(f,'a');return}
 if(mode!==3&&f.brush&&open&&dx>310&&dx<903&&f.qi>=25&&f.plan===1){attack(f,'rush');return}
 if(f.exe&&dx>244&&dx<685&&Math.abs(dy)<58&&mode!==3){
  attack(f,!open?'a':f.sp===100?'ult':f.qi>=25&&dx<596&&Math.random()<.32?'rush':'a');return
 }
 if(Math.abs(dy)>40||dx>(f.loaf?316:f.rice?(f.mech?314:216):244)){
  if(!f.leaf&&(!f.rice||f.mech)&&open&&dx<(f.nian?847:555)&&Math.abs(dy)<60&&(f.sp===100||f.qi>=25)&&mode!==3&&dx>338&&f.plan===1){f.plan=0;attack(f,f.sp===100?'ult':'rush');return}
  let v=dt*(hard?414:326)*(f.robot?1.18:1),ax=f.dir*Math.max(0,dx-184),ay=dy*1.8,d=Math.hypot(ax,ay)||1;
  f.x+=ax/d*v;f.y+=ay/d*v*.62;f.running=true;f.walk+=dt*10;return
 }
 if(f.plan===2&&f.qi>16){f.defend=rnd(.36,.72);f.plan=1;if(!hard)f.parryCD=.9;guard(f);return}
 f.plan=0;
 if(mode===3){attack(f,'a');return}
 if(f.qi>14&&b.move&&b.move.t<b.move.wind&&Math.random()<(hard?.59:.25)){f.defend=.43;guard(f);return}
 let id=!open?'a':f.sp===100?'ult':f.qi>=25&&((b.block&&Math.random()<.67)||Math.random()<.24)?'break':'a';attack(f,id)
}
function push(f,x){f.vx=x*10}
function shock(t,k,col,light){freeze=Math.max(freeze,t);shake=Math.max(shake,k);zoom=Math.max(zoom,k*.0036);flashColor=col;flash=Math.max(flash,light)}
// Damage still applies. Only the startup before the first active frame resists hit reactions.
function ultArmor(f){const a=f.move;return f.hp>0&&a?.m.id==='ult'&&a.i===0&&a.t<a.wind}
function stopFighter(f,t){cancel(f);release(f);f.stun=Math.max(t,f.jam||0,breakStun(f));f.skillLink=0;f.blade=f.bladeT=f.counter=f.chain=f.chainT=f.lock=f.defend=0}
function resolve(f,a,i,shot=null){
 let basic=['a','b','c'].indexOf(a.m.id)+1;
 // Advance the input sequence on the active frame, even on a miss. Late projectiles never rewind it.
 if(!shot&&a.m.cost&&a.m.id!=='ult')f.skillLink=1.15*TEMPO;
 if(!shot&&basic){f.chain=basic;f.chainT=.655}
 if(!shot&&(f.rice||f.leaf)&&contact12(f,a,i))return;
 if(!shot&&a.m.type==='paper'){launchPages(f,a,i);return}
 if(!shot&&['water','heart'].includes(a.m.type)){emitEXE(f,a);return}
 if(!shot&&['wave','bottle'].includes(a.m.type)){projectile(f,a);return}
 let b=other(f),m=a.m,last=i===m.times.length-1,ult=m.id==='ult',heavy=m.id==='c'&&m.type!=='water'||m.dmg>=75||ult&&last,dir=shot?shot.dir:f.dir,dx=(b.x-f.x)*dir,dy=b.y-(shot?shot.y:f.y);
 let angle=i%2?-.82:m.angle;if(ult)angle=last?1:[-.18,-1,.25,.87,-.37,-.89,.12][i];
 let col=f.leaf?(ult?'#92baff':f.rage?'#ff4d32':'#6cffa7'):f.rice?'#7cdfff':f.shao?(ult?'#ff8493':'#bcff6b'):f.quartet?quartetColor(f):f.bear?ice:f.king?(ult?beamBlue:royal):f.exe?(ult?pink:'#68eaff'):ult?gold:colors[f.n],x=f.x+f.dir*clamp(dx*.59,70,148),y=f.y-(f.shui?(m.id==='c'?105:164):110)+dy*.5;
 if(shot){x=shot.heart?b.x-dir*36:shot.x;y=(shot.heart||shot.water?b.y:shot.y)-134}
 else if(m.type==='storm'){
  x=lightning(f,a,i);y=a.ys-114;dx=0;dy=b.y-a.ys;dir=a.facing;
  if((b.x-a.start)*dir<0||Math.abs(b.x-x)>235||Math.abs(dy)>m.depth||a.bolts>=3)return
 }
 else if(f.rice||f.leaf){if(m.type==='laser'){x=b.x-dir*38;y=b.y-141}}
 else if(f.shao){
  if(m.type==='windKick'&&last){sendVapor(f,a,i);return}
  if(m.type==='stomp'){
   x=a.targetX;y=a.targetY-62;dy=b.y-a.targetY;dx=0;stompImpact(x,a.targetY);
   if(Math.hypot((b.x-x)/258,dy/124)>1)return;
   dir=Math.sign(b.x-x)||dir
  }else kickContact(f,a,i)
 }
 else if(f.quartet){
  quartetContact(f,a,i,last);
  if(m.global||m.type==='gun'){x=b.x-dir*37;y=b.y-126}
  if(m.type==='marble'){dx=0;dy=b.y-a.targetY;x=a.targetX;y=a.targetY-116;if(Math.hypot((b.x-x)/222,dy/121)>1)return;dir=Math.sign(b.x-x)||dir}
 }
 else if(f.bear||f.king){
  duoContact(f,a,i,last);
  if(ult&&f.king){x=b.x-f.dir*35;y=b.y-122}
 }
 else if(f.exe){
  effect('kick',f.x+f.dir*85,f.y-119,'#58deff',.29,{dir,down:m.id==='break'||last&&i>0});
  hiss(620,3400,.15,.88)
 }
 else if(f.nian||f.dog){weaponContact(f,a,i,heavy)}
 else if(f.shui){
  let kick=m.id==='c'||(m.id==='end'&&last);
  effect('fist',f.x+f.dir*96,f.y-(kick?126:165),ult?'#ffcc59':col,ult?.32:.137,{dir:f.dir,kick,ult});
 }else effect('sweep',f.x,f.y-113,col,heavy?.285:.208,{dir:f.dir,angle,wide:heavy?1.22:1,rev:(i%2===1||m.id==='b')});
 if(!b.hp||(!shot&&!m.global&&(dx< -45||dx>m.range||Math.abs(dy)>m.depth))||b.immune>0)return;
 a.did=true;if(m.type==='storm')a.bolts=(a.bolts||0)+1;

 if(bot(b)){b.pressure=basic?(b.pressure||0)+1:0}

 const raging=f.leaf&&f.rage>0;
 let dmg=shot?.damage??m.damageList?.[i]??m.dmg;
 if(m.cost===50)dmg=Math.round(dmg*1.5);
 if(bot(f))dmg=Math.round(dmg*(mode===1?1.1:.92)*f.power);
 if(mode===3)dmg=0;
 if(!raging&&b.block&&b.perfect>0&&!(b.reading>0&&m.id==='break')){
  if(b.robot)feedbackLock(f,b,true);
  if(!b.robot&&(!shot||f.move===a)){stopFighter(f,.57);push(f,-dir*82)}f.combo=0;b.counter=.66;b.perfect=0;b.lock=0;b.glint=.32;
  qi(f,-12);qi(b,25);spirit(b,20);sfx('parry');shock(.104,12,gold,.32);slow=.23;
  burst(x,y,gold,47,1.3);effect('ray',x,y,gold,.34,{angle:-.92*f.dir,last:false});pulse(x,y,gold,.42,195,true);effect('word',x,y-137,gold,.72,{txt:!mine(b)?'被弹反':'精准格挡'});if(duel&&b.input.cmd?.key==='k')b.input.cmd=null;if(mine(b)){hint('按 '+moveLabel('J')+' 反击 · '+moveFor(b,'riposte').name,.66);if(command?.key==='k')command=null}
  return
 }
 if(b.block){
  qi(b,-blockCost(b,m,i),true);
  if(b.qi>0){
   if(raging&&dmg>0){
    const chip=Math.max(1,Math.round(dmg*.30));
    b.hp=Math.max(0,b.hp-chip);
    effect('dmg',b.x+dir*42,b.y-207,'#ff9666',.52,{txt:String(chip),heavy:false});
    if(!b.hp){finishHit(f,b);return}
   }
   if(b.robot)feedbackLock(f,b,false);
   b.lock=.105;b.glint=.165;push(b,dir*(heavy?53:21));if(!shot)push(f,-dir*21);f.combo=0;
   spirit(b,5);if(basic)qi(f,3);if(!ult)spirit(f,2);sfx('guard');shock(.055,5,gold,.096);burst(x,y,gold,22,.86);pulse(x,y,gold,.23,77,true);
   effect('word',x,y-135,gold,.46,{txt:!mine(b)?'被格挡':'格挡'});if(b.n&&(mode<2||mode===CAMPAIGN)){
    b.defend=Math.max(b.defend,.285);b.plan=1;
    if(basic&&(b.parryCD<=.62||b.pressure>=6)&&(expertAI()||Math.random()<.8)){b.perfect=.26;b.parryCD=1.6;b.reading=.26}
   }
   return
  }
  sfx('break');shock(.109,15,gold,.27);burst(x,y,gold,36,1.4);effect('word',x,y-154,gold,.68,{txt:'破防'})
 }
 if(m.type==='water'&&basic)b.wet=2*TEMPO;
 if(f.mech&&basic){
  const finish=basic===3;
  effect('armorImpact',b.x-dir*23,b.y-(finish?124:150),'#63f6ff',finish?.36:.24,{dir,level:basic});
  burst(b.x,b.y-125,'#ffb658',finish?34:15,finish?1.6:.92);
  tone(finish?127:165,32,finish?.32:.18,.5,'triangle');
  shake=Math.max(shake,finish?15:7)
 }
 if(m.type==='seal'){b.seal=SEAL_S*TEMPO;effect('stamp',b.x,b.y-129,'#fa4a3a',.66);if(mine(b))hint('封笔 · 仅可使用普攻、格挡和闪避',1.3)}
 b.hp=Math.max(0,b.hp-dmg);b.flash=ult&&!last&&(f.bear||f.king||f.robot)?.071:.115;b.hitcount++;f.comboT=1.04;f.combo++;f.best=Math.max(f.best,f.combo);b.combo=0;
 if(!m.cost)qi(f,basic?10:16);if(!ult)spirit(f,clamp(Math.round(dmg*.14),5,16));spirit(b,clamp(Math.round(dmg*.085),3,25));
 let stun=Math.max(breakStun(b),ult&&!last?.34:m.stun);
 const armored=ultArmor(b);
 if(armored)pulse(b.x,b.y-130,gold,.22,138,true);
 else{
  stopFighter(b,stun);push(b,dir*(last?m.push:13));b.vy=ult&&(f.king||f.bear||m.global||f.adou||f.shao)?0:dy*1.14;
 }
 if(b.n&&(mode<2||mode===CAMPAIGN)){b.think=0;b.plan=1;if(b.hitcount>=(expertAI()?2:3)&&last&&b.broken<=0){b.hitcount=0;b.defend=stun+.46;b.escape=b.cd<=0&&Math.random()<.17;b.parryCD=expertAI()||b.pressure>=5||Math.random()<.72?0:stun+.48}}
 if(bot(f)&&basic<3&&basic&&mode!==3&&(!shot||a===f.move))f.agro=1;
 if(!ult||!f.shui)burst(b.x-f.dir*28,b.y-(f.shui||m.type==='bite'?154:107),col,heavy?34:19,heavy?1.35:ult&&(f.bear||f.king)?.58:.97);
 if(ult&&f.shui){
  if(!armored)b.launch=.66;effect('cloud',b.x,b.y-148,gold,.62,{dir:f.dir});
  burst(b.x,b.y-145,'#ffb331',56,1.22);
  pulse(b.x,b.y-132,white,.48,255,true);
  pulse(b.x,b.y,gold,.55,386);
 }else if(ult&&!last&&(f.king||f.bear||f.robot||f.leaf)){pulse(b.x,b.y-123,col,.16,64,true)}else if(ult&&!f.shui){if(!armored)b.launch=.66;pulse(b.x,b.y,gold,.46,307);if(f.nian){effect('blaze',b.x,b.y-116,'#ff5615',.61,{dir});burst(b.x,b.y-104,'#ff7710',54,1.4)}hiss(920,70,.64,1.8);tone(104,29,.8,1.16)}else if(ult)effect('ray',b.x,b.y-123,last?white:col,last?.45:.19,{angle:angle*f.dir,last});
 effect('dmg',b.x+f.dir*(b.hitcount%3*44+23),b.y-207-(b.hitcount%2)*19,f.n?'#ff8264':heavy?gold:white,.59,{txt:String(dmg),heavy});
 if(m.type==='water'){
   tone(412,192,.116,.24);shock(.018,2.4,blue,.034)
 }else{
  if(f.rice||f.shao||m.type==='cqc'||f.shui||f.king&&!ult||f.exe&&!ult)punchSound(heavy,ult);else sfx('hit',heavy?1.55:1);
  shock(heavy?.084:.047,heavy?11:5,col,heavy?.16:.075)
 }
 if(heavy){pulse(b.x,b.y-117,col,.37,121,true);if(ult&&last){slow=f.shui?.31:.21;shock(f.shui?.151:.133,20,white,.28)}}
 if(b.hp<=0)finishHit(f,b)
}
function finishHit(f,b){
  if((mode===2||mode===3)){b.hp=b.lag=b.maxHp;hint('气血已重置')}
  else{state='finish';win=!f.n;fin=1.52;slow=.53;shock(.16,17,gold,.43);sfx('end');if(!duel)keys.clear()}
}
function progress(f,dt){
 let a=f.move,m=a.m,b=other(f);a.t+=dt;let t=a.t-a.wind;
 let lunge=m.type==='kick'||m.id==='rush'||m.id==='end'||m.id==='ult',dur=m.type==='drill'?.246:m.type==='fire'?.229:m.type==='kick'?Math.min(a.wind,.182):lunge?.132:.084;
 if((m.type==='marble'||m.type==='stomp')&&a.t/a.wind<.61){a.targetX=b.x;a.targetY=b.y}
 if(t>=-dur&&!a.swung){
  a.swung=true;if(!f.exe&&m.type!=='beam')swing(f);a.start=f.x;a.ys=f.y;

  a.dx=f.dir*clamp((b.x-f.x)*f.dir-(m.type==='bite'?117:f.shui?133:151),m.type==='fire'?90:0,m.step);a.dy=(m.type==='windKick'&&m.id==='rush')||['orb','storm','laser','morph','bottle','wave','water','heart','beam','drill','gun','paper','stomp','seal','marble','data'].includes(m.type)?0:clamp(b.y-f.y,-(lunge?44:22),lunge?44:22)
 }
 if(t>=-dur&&t<.022){
  let p=clamp((t+dur)/dur);
  if(m.id==='end'&&!a.i&&b.stun>0)a.dx=f.dir*clamp((b.x-a.start)*f.dir-(f.shui?133:151),0,m.step);
  f.x=a.start+a.dx*p*p;f.y=a.ys+a.dy*p*p;
  if((Math.abs(a.dx)>102||m.type==='fire')&&a.trail<=0){ghost(f);if(m.type==='fire')effect('blaze',f.x,f.y-100,'#ff490a',.336,{dir:f.dir});a.trail=.018}a.trail-=dt
 }
 if(a.i<m.times.length&&t>=m.times[a.i]){
  if(a.i){if(!f.exe&&m.type!=='beam')swing(f);if(a.did&&!['laser','storm','beam','drill'].includes(m.type))face(f);
    if(m.type==='drill'&&a.did){ghost(f);f.x+=f.dir*clamp((b.x-f.x)*f.dir-149,0,21)}
  }
  resolve(f,a,a.i++);if(f.move!==a)return
 }
 if(bot(f)&&f.agro&&t>.114&&a.i===m.times.length&&a.did&&f.chain&&f.chain<3&&(b.stun>0||f.exe||f.adou)){f.move=null;f.think=0;return}
 if(a.t>=a.finish){
  f.move=null;
  if(bot(f)){
   f.think=mode===3?.88:rnd(.27,.53)*(expertAI()?.57:1);
   f.agro=0;if((mode<2||mode===CAMPAIGN)&&Math.random()<.64){f.defend=f.think+.12;if(!expertAI())f.parryCD=1.15}
  }
 }
}
const timers=['wet','skillLink','seal','jam','launch','reading','lock','stun','broken','cd','immune','parryCD','perfect','counter','flash','glint','comboT','chainT','think','defend','charge','warning'];
function updateF(f,dt){
 f.running=false;
 const wasBroken=f.broken>0;
 for(let k of timers)if(f[k]>0)f[k]=f[k]<=dt+1e-9?0:f[k]-dt;
 if(f.launch>0&&f.launch<=.12&&f.launch+dt>.12){pulse(f.x,f.y,gold,.27,143);hiss(430,65,.25,.56);tone(100,42,.18,.4)}
 if(f.comboT<=0)f.combo=0;if(!f.chainT)f.chain=0;if(f.n&&player.comboT===0&&f.pressure&&dist(player,f)>410)f.pressure=0;
 const held=duel?!!(f.input.bits&32):f.n?f.block:keys.has('k');
 if(!held){
  f.mustRelease=false;
  if(!wasBroken&&f.qi<100){
   const seconds=dt/TEMPO;
   qi(f,seconds*Math.min(REGEN_MAX,REGEN+REGEN_ACCEL*f.regenAge));
   if(f.qi<100)f.regenAge+=seconds
  }
 }else f.regenAge=0;
 if(f.block){
  f.blockAge+=dt;
  if(held)qi(f,-GUARD_RATE*dt/TEMPO)
 }
   f.lag=Math.max(f.hp,f.lag-(f.lag-f.hp)*dt*3-10*dt);
 f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=drag(dt,10);f.vy*=drag(dt,11);
 if(f.dodge>0){
  let prev=f.dodge;f.dodge=Math.max(0,f.dodge-dt);let d=294*((prev/.218)**2-(f.dodge/.218)**2);
  if(Math.floor(prev*49)!==Math.floor(f.dodge*49))ghost(f);
  f.x+=d*f.sx;f.y+=d*f.sy
 }
}
function drag(dt,k){const d=Math.exp(-dt*k);return duel?Math.round(d*1e12)/1e12:d}
function bounds(f){f.x=clamp(f.x,114,1486);f.y=clamp(f.y,523,753)}
function tick(dt){
 clock+=dt*TEMPO;
 if(overlay||state==='result')return;
 if(freeze>0){freeze-=dt;return}
 let real=dt;dt*=TEMPO;
 if(slow>0){slow-=dt;dt*=.44}
 shake*=Math.exp(-dt*17);zoom*=Math.exp(-dt*8);flash=Math.max(0,flash-dt*1.65);noticeT-=dt;
 for(let e of [...fx,...dust,...ghosts])e.t+=dt;
 fx=fx.filter(e=>e.t<e.life);ghosts=ghosts.filter(e=>e.t<e.life);dust=dust.filter(e=>e.t<e.life);
 if(state==='finish'){fin-=real;let loser=win?enemy:player;
  loser.x+=loser.vx*dt;loser.vx*=drag(dt,7);bounds(loser);
  let winner=other(loser);if(winner.move&&fin<.85)cancel(winner);
  if(fin<=0){state='result';settleStage()}return
 }
 if(state!=='play')return;
 elapsed+=dt/TEMPO;
 for(let f of fighters){abilityTick(f,dt/TEMPO);updateF(f,dt)}
 if(mode===2&&!player.mech&&!player.block&&!player.move&&!player.broken)player.sp=100
 if(duel)dualControl(dt);else{control(dt);brain(dt)}
 for(let f of (duel&&duel.frame%2?[enemy,player]:fighters))if(f.move&&state==='play')progress(f,dt);
 if(state==='play'&&missiles.length)fly(dt);
 if(duel)for(const f of fighters){const p=f.input;if(p.cmd&&(p.cmd.left-=dt)<=0)p.cmd=null}
 if(command&&(command.left-=dt)<=0)command=null;
 let dx=enemy.x-player.x,dy=Math.abs(enemy.y-player.y);
 if(dy<65&&Math.abs(dx)<129&&!player.dodge&&!enemy.dodge){let shove=(129-Math.abs(dx))*.5*(Math.sign(dx)||1);player.x-=shove;enemy.x+=shove}
 for(let f of fighters)bounds(f)
}
reset()

function lingrad(x,y,u,v,...stops){let g=c.createLinearGradient(x,y,u,v);stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));return g}
function line(x,y,u,v,color,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function path(d,fill,stroke,w=1){let p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}}
function circle(x,y,r,fill,stroke,w=1,ry=r){
 c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function txt(str,x,y,size,col=white,align='center',font='brush',shadow=true){
 c.save();c.textAlign=align;c.textBaseline='middle';c.font=(font==='brush'?size+'px Brush,KaiTi,serif':font==='num'?'italic bold '+size+'px Georgia,serif':(font==='bold'?'bold ':'')+size+'px "Microsoft YaHei",sans-serif');
 if(shadow){c.shadowColor='#02050c';c.shadowBlur=5;c.shadowOffsetY=2}
 c.fillStyle=col;c.fillText(str,x,y);c.restore()
}
function glow(x,y,r,col,a=1,sy=1){
 c.save();c.translate(x,y);c.scale(1,sy);c.globalAlpha*=a;c.globalCompositeOperation='lighter';let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
}
function star(x,y,r,col){
 c.save();c.translate(x,y);c.scale(r,r*.36);path('M-1 0 Q-.04 -.022 0 -.48 Q.035 -.025 1 0 Q.036 .023 0 .48 Q-.034 .025 -1 0',col);c.restore()
}
function effect(k,x,y,color,life,p={}){if(k==='word')fx=fx.filter(e=>e.k!=='word');if(k==='title')fx=fx.filter(e=>e.k!=='title'||e.color!==color);fx.push({k,x,y,color,life,t:0,...p})}
function pulse(x,y,col,t,r,vertical=false){effect('ring',x,y,col,t,{r,vertical})}
function burst(x,y,col,N,mul){
 for(let i=0;i<N;i++){let a=rnd(0,TAU),s=rnd(90,1100)*mul;
  dust.push({x,y,col:i%3?col:white,t:0,life:rnd(.16,.56),vx:Math.cos(a)*s,vy:Math.sin(a)*s-77,w:rnd(1.1,4.1),drag:rnd(2.1,5)})
 }
 effect('star',x,y,col,.245,{size:mul})
}
function pose(f){
 let a=f.move,step=0,lift=0,rot=0,id=0,sx=1,sy=1;
 if(!f.hp){id=fin>1.14?2:3;rot=fin>1.14?-.19:0}
 else if(f.stun>0&&!f.move){id=f.broken?3:f.flash>0?2:f.stun>.094?19:12;rot=-f.flash*.6;step=-f.flash*60}
 else if(f.dodge){id=f.dodge<.05?(f.shui?24:f.nian?12:27):15;sy=.93;rot=-.06}
 else if(a&&(f.rice||f.leaf))return pose12(f,a);
 else if(a&&f.shao)return shaoPose(f,a);
 else if(a&&f.quartet)return quartetPose(f,a);
 else if(a&&(f.bear||f.king))return duoPose(f,a);
 else if(a&&f.exe)return exePose(f,a);
 else if(a&&(f.nian||f.dog))return propPose(f,a);
 else if(a){
  let t=a.t-a.wind,m=a.m,tail=t-m.times.at(-1);
  id=m.frames[a.i];if(t<0){
   let z=clamp(a.t/a.wind);rot=-.061*z;step=-6*z;
   if(f.shui){
    if(m.id==='ult')id=z<.28?24:z<.69?28:29;
    else if(m.id==='break')id=z<.45?18:22;
    else if(m.id==='rush')id=z<.63?12:24;
    else if(m.id==='c')id=z<.36?12:13;
    else if(m.id==='end')id=z<.45?12:8;
    else if(z<.26)id=17
   }else{
    if(m.id==='ult')id=z<.26?24:z<.73?28:20;
    else if(m.id==='c'||m.id==='break'){id=z<.24?24:z<.55?13:25;lift=Math.sin(z*PI)*41}
    else if(m.id==='b')id=z<.5?10:22;
    else if(m.id==='a')id=z<.55?20:8;
    else if(m.id==='riposte')id=18;
    else if(z<.5)id=24
   }
  }else{
   let hitT=t-m.times[a.i-1],p=clamp(hitT/.15),r=tail/m.rec;
   sx=1+.055*(1-p);sy=1-.027*(1-p);step=(f.shui?23:16)*(1-p);
   if(f.shui){
    if(m.id==='ult'){id=r<.34?30:r<.73?31:16;step=16*Math.sin(PI*clamp(r))}
    else if(m.id==='end'&&a.i===2&&hitT>.09)id=25;
    else if(m.id==='flurry'&&a.i<m.times.length&&hitT>.069)id=8;
    else if(r>.43)id=(m.id==='c'||m.id==='end')?(r<.69?25:27):r<.72?10:16;
   }else{
    if(m.id==='ult'&&a.i>0)id=[15,23,29,10,21,11,25,26][a.i-1];
    if(id===11||id===23)lift=23*Math.sin(p*PI);
    if(id===25)lift=58*Math.sin(clamp(hitT/.24)*PI);
    if(m.id==='c'||m.id==='break'||m.id==='ult'){
      if(r>=0)id=r<.18?26:r<.4?10:r<.72?27:31
    }else if(r>.29)id=r>.78?31:r>.53?22:m.id==='b'?23:m.id==='rush'?30:21;
   }
   
  }
 }
 else if(f.block){id=f.exe?(f.blockAge<.06?17:18):f.counter>.35?18:f.blockAge<.05?17:1;rot=-f.glint*.23}
 else if(f.running){id=4+Math.floor(f.walk)%4;lift=5+5*Math.cos(f.walk*PI)}
 else{let p=Math.sin(clock*3.5+f.n);id=p>.38?16:0;sy=1+.012*p;rot=.014*p;step=1.6*p}
 if(f.launch>0&&f.hp>0){
   let p=clamp(1-f.launch/.66);
   if(p<.82){let arc=Math.sin(PI*p/.82);id=2;lift=76*arc;rot=-.59*arc;step=-10*arc}
   else {id=3;sy=.91+.09*(p-.82)/.18}
  }
 return {id,step,lift,rot,sx,sy}
}
function scaleF(f){return (.91+(f.y-645)*.00096)*[.94,.934,1.005,.863,1.136,.966,.927,.927,1.02,1.037,.953,.94,1.01][f.role]*(f.mech>0?1.55:1)}
function ghost(f){ghosts.push({x:f.x,y:f.y,dir:f.dir,n:f.n,role:f.role,mech:f.mech,shui:f.shui,pose:pose(f),t:0,life:.18})}
// Keep only the active frame's silhouette instead of duplicating all 22 decoded sheets.
let mask,maskFrame=null;
function buildMasks(){
 mask=document.createElement('canvas');
 mask.width=Math.max(...atlas.flat().map(p=>p[2]));
 mask.height=Math.max(...atlas.flat().map(p=>p[3]))
}
let maskTint;
function flashFrame(sheet,frame,tint='#fff4e6'){
 if(maskFrame!==frame||maskTint!==tint){maskTint=tint;
  const [x,y,w,h]=frame,g=mask.getContext('2d');
  g.globalCompositeOperation='source-over';g.clearRect(0,0,mask.width,mask.height);
  g.drawImage(assets[1+sheet],x,y,w,h,0,0,w,h);
  g.globalCompositeOperation='source-in';g.fillStyle=tint;g.fillRect(0,0,w,h);
  maskFrame=frame
 }
 return mask
}
function sprite(f,p,trace=false){
 let sheet=(f.mech>0?26:f.role*2)+(p.id>>4);let [x,y,w,h,o]=atlas[sheet][p.id%16],s=scaleF(f)*(sheet===1?1.018:sheet===3&&p.id===30?1.04:1);
 c.save();c.translate(f.x,f.y);c.scale(s*f.dir,s);c.translate(p.step,-p.lift);c.rotate(p.rot);c.scale(p.sx,p.sy);
 if(trace){c.globalAlpha=.235*(1-f.t/f.life);c.globalCompositeOperation='lighter'}
 let args=[x,y,w,h,-o,-h,w,h];
 if(f.rage>0&&!trace){c.shadowColor='#ff1406';c.shadowBlur=22;c.drawImage(assets[1+sheet],...args);c.shadowBlur=0}
 c.drawImage(assets[1+sheet],...args);
 if(!trace&&f.move?.m.cost===50&&f.move.t<f.move.wind){
  const beat=.5+.5*Math.cos(TAU*2*f.move.t/f.move.wind);
  c.save();c.globalAlpha=.2+.54*beat;c.shadowColor='#ff0816';c.shadowBlur=14+22*beat;
  c.drawImage(flashFrame(sheet,atlas[sheet][p.id%16],'#ff182d'),0,0,w,h,-o,-h,w,h);c.restore()
 }
 if(f.bear&&!trace)bladeWind(p.id);
 if(!trace&&f.flash>0){c.globalAlpha=.84*clamp(f.flash/.11);c.drawImage(flashFrame(sheet,atlas[sheet][p.id%16]),0,0,w,h,-o,-h,w,h)}
 c.restore()
}
function ground(f){
 let s=scaleF(f),col=colors[f.n];c.save();c.translate(f.x,f.y-4);c.scale(s,s);
 let g=c.createRadialGradient(0,0,10,0,0,172);g.addColorStop(0,'#01040ceb');g.addColorStop(.54,'#0305149f');g.addColorStop(1,'#07061700');c.scale(1,.225);circle(0,0,172,g);c.scale(1,1/.225);
 if(f.hp){
  glow(0,0,160,col,.19,.23);circle(0,0,119,null,col+'82',1.25,26);
  for(let j=0;j<2;j++){
   c.beginPath();let a=clock*1.95+j*PI;c.ellipse(0,0,120,26,0,a,a+1.2);c.strokeStyle=col;c.lineWidth=2;c.stroke()
  }
  if(f.sp===100||f.charge>0){glow(0,-101,180,col,.19);for(let j=0;j<14;j++){
   let t=(clock*1.22+j*.217)%1;let x=Math.sin(j*8.18+t)*98;
   c.globalAlpha=Math.sin(t*PI);line(x,0-t*205,x+3,-18-t*205,col,1.7)
  }}
 }
 c.restore()
}
function fighterArt(f){
 let p=pose(f),s=scaleF(f),col=colors[f.n],a=f.move;
 if(a&&a.t<a.wind){
  let z=a.t/a.wind,k=a.m.cost>0;
  glow(f.x,f.y-116,218,col,z*(k?.38:.18));
  if(bot(f)){
   let x=f.x+f.dir*82,y=f.y-245*s;
   c.save();c.translate(x,y);c.rotate(PI/4);c.fillStyle='#300709dc';c.fillRect(-19,-19,38,38);c.strokeStyle=k?gold:red;c.lineWidth=2;c.strokeRect(-19,-19,38,38);c.restore();
   txt(({orb:'球',laser:'炮',storm:'雷',morph:'变',saber:'斩',fury:'怒',stomp:'踏',windKick:'气',marble:'砸',paper:'纸',seal:'封',data:'流',gun:'枪',avalanche:'棍'})[a.m.type]|| (a.m.type==='drill'?'钻':a.m.type==='beam'?'波':a.m.type==='heart'?'心':a.m.type==='water'?'水':a.m.type==='bottle'?'投':a.m.type==='wave'?'浪':a.m.id==='break'?'破':k?'杀':'!'),x,y,29,k?gold:'#ffefdb');
   let len=a.m.range+a.m.step;
   c.save();c.beginPath();c.arc(x,y,34,-PI/2,-PI/2+TAU*z);c.lineWidth=4;c.strokeStyle=z>.77?'#fff8c9':k?gold:'#ff5439';c.stroke();c.restore();
   if(!a.m.global&&a.m.type!=='marble'&&a.m.type!=='stomp'){c.save();c.translate(f.x,f.y);c.scale(f.dir,1);c.fillStyle=lingrad(0,0,len,0,'#ff3c2508','#ff2c2450');c.fillRect(0,-15,len,30);line(0,16,len,16,'#ff705679',1);line(0,15,len*z,15,'#ff936f',2);c.restore()}
  }
 }
 aura12(f,p,s);
 sprite(f,p);
 if(!f.hp)return;
 if(player.role===enemy.role){
  c.save();c.translate(f.x,f.y+27);glow(0,0,44,col,.63,.5);
  path('M-17 6 L0 -7 L17 6 L0 1Z',col,ink,1.6);c.restore()
 }
 if(f.block&&f.leaf)circleGuard(f,s);
 else if(f.block){
  c.save();c.translate(f.x,f.y);c.scale(f.dir*s,s);if(f.exe){c.translate(22,3);c.scale(.89,.87)}let on=f.perfect>0;
  let color=on?white:gold;
  glow(80,-121,67,gold,.21+f.glint*.89,1.48);
  c.beginPath();c.moveTo(63,-251);c.quadraticCurveTo(161,-140,79,-26);c.quadraticCurveTo(143,-135,63,-251);c.fillStyle=color;c.fill();
  if(on||f.glint)star(104,-148,42+f.glint*109,white);
  c.restore()
 }
 if(a&&(f.bear||f.king)&&a.m.id==='ult')duoSuper(f,a,s);
 else if(a&&a.t<a.wind){
  let z=a.t/a.wind;let x=f.x+f.dir*(f.shui?46:p.id===8?-48:17)*s,y=f.y-(f.shui?176:p.id===8?227:p.id===13?242:91)*s;
  if(f.nian||f.dog){let id=a.m.type;x=f.x+f.dir*s*(id==='chair'?12:id==='bottle'?-74:id==='wave'?6:55);y=f.y-s*(id==='chair'?253:id==='bottle'?224:id==='wave'?260:146)}
  if(f.exe){let heart=a.m.type==='heart',water=a.m.type==='water';x=f.x+f.dir*s*(heart?51:water?85:63);y=f.y-s*(heart?186:water?168:77);if(heart)rubyHeart(x,y,z*.26,.76)}
  glow(x,y,50+42*z,a.m.id==='ult'?(f.exe?pink:f.nian?'#ff631a':gold):col,.5+.33*z);star(x,y,z*103,white)
 }
 if(f.wet>0&&f.hp){
  const x=f.x,y=f.y-36,t=f.wet/TEMPO;
  c.fillStyle='#031a31ea';c.fillRect(x-72,y-16,144,32);
  txt('湿润 禁闪 '+(Math.ceil(t*10)/10).toFixed(1),x,y,20,'#90f4ff','center','bold');
  line(x-72,y+16,x-72+t*72,y+16,'#28ccff',3)
 }
 if(ultArmor(f)){
  const x=f.x,y=f.y-241,t=1-f.move.t/f.move.wind;
  c.fillStyle='#281904e8';c.fillRect(x-43,y-17,86,34);
  txt('霸体',x,y,24,'#ffe997','center','bold');
  line(x-43,y+18,x-43+86*t,y+18,gold,3)
 }
 if(f.broken){
  const x=f.x,y=f.y-234,t=clamp(f.broken/BREAK_TIME);
  c.fillStyle='#210e16e8';c.fillRect(x-68,y-18,136,39);
  txt((breakStun(f)?'破防 ':'禁回 ')+(Math.ceil(f.broken/TEMPO*10)/10).toFixed(1)+'s',x,y,24,'#ffd9b5','center','bold');
  line(x-68,y+21,x-68+t*136,y+21,breakStun(f)?'#ff6043':gold,4)
 }
}
function drawEffect(e){
 let p=e.t/e.life,q=1-p,col=e.color;
 c.save();c.translate(e.x,e.y);
 if(fx12(e,p,q)){}else if(quartetFx.has(e.k))drawQuartetFx(e,p,q);else if(e.k==='lovePop'||e.k==='kick')exeEffect(e,p,q);else if(['blaze','jaws','smash'].includes(e.k)){extraEffect(e,p,q)}else if(e.k==='ring'){
  c.globalCompositeOperation='lighter';c.globalAlpha=q*q*.89;let r=e.r*ease(p+.05);
  circle(0,0,r,null,col,q*4+.3,e.vertical?r:r*.245)
 }else if(e.k==='star'){
  c.globalCompositeOperation='lighter';c.globalAlpha=q*q;glow(0,0,132*e.size,col,.37);c.rotate(-.32);star(0,0,151*e.size,white);c.rotate(PI*.48);star(0,0,87*e.size,white)
  }else if(e.k==='ray'){
  c.rotate(e.angle);c.globalCompositeOperation='lighter';c.globalAlpha=q*q;
  let w=e.last?1170:620;c.scale(w/600,(e.last?1.5:1)*q);
  path('M-600 -14 L-45 -8 L625 3 L-170 5Z',lingrad(-600,0,600,0,col+'00',white,col+'00'));
  for(let j=-3;j<=3;j++)line(-410,j*14,490,j*6,col,1);
  glow(0,0,600,col,.28,.059)
  }else if(e.k==='fist'){
  c.scale(e.dir,1);c.globalAlpha=q*.86;c.globalCompositeOperation='lighter';
  if(e.kick)c.rotate(-.24);
  if(e.ult){c.scale(1.5,1.4);c.globalAlpha*=.5}
  let g=lingrad(-94,0,68,0,col+'00',col+'98',white);
  path('M-88 -18 L52 -9 L96 0 L43 8 L-81 17 L-12 0Z',g);
  for(let j=-2;j<=2;j++)line(-75+j*11,15*j,67,8*j,g,1.6);
  circle(51+44*p,0,11+18*p,null,white,q*3,25+42*p)
 }else if(e.k==='cloud'){
  c.scale(e.dir,1);c.globalAlpha=.68*q*q;c.globalCompositeOperation='lighter';
  let v=ease(p),g=lingrad(-130,0,779,0,'#fff2bb00','#ffe7a2','#f2fbff00');
  for(let j=-1;j<=1;j+=2){
   c.save();c.scale(1,j);c.translate(v*203,0);
   path('M-202 1 Q109 -31 553 -183 Q292 -55 54 -12 Q243 -40 734 -61 Q219 -5 -202 1',g);c.restore()
  }
  for(let j=0;j<4;j++){let r=48+v*(86+j*53);circle(v*100*j,0,r*.32,null,j%2?white:gold,5*q,r)}
  glow(0,0,264,gold,.22,.65)
 }else if(e.k==='sweep'){
  c.globalCompositeOperation='lighter';c.scale(e.dir*e.wide,e.wide);c.translate(84,0);c.rotate(e.angle);if(e.rev)c.scale(1,-1);
  c.translate(-47+p*48,0);c.rotate((p-.21)*.38);c.globalAlpha=Math.min(.86,q*1.35);
  let g=lingrad(-136,0,166,0,col+'00',col+'95',col);
  path('M-142 -72 C74 -135 294 -34 130 45 Q65 77 -85 82 Q172 53 153 -6 Q123 -81 -142 -72',g);
  path('M-141 -75 C130 -138 313 -8 104 57 Q50 80 -48 80 Q201 47 156 -21 Q98 -106 -141 -75',lingrad(-130,0,160,0,'#ffffff00',white,'#ffffff'));
  path('M-109 -88 C123 -132 259 -43 175 30 M-44 92 Q143 89 197 13',null,g,1.8);
  glow(144,0,133,col,.36,.33)
 }else if(e.k==='word'||e.k==='title'){
  let sz=e.k==='word'?44:33;c.globalAlpha=clamp(q*3);
  c.translate(0,-ease(p)*35);let sc=1+.22*(1-clamp(p*5));c.scale(sc,sc);
  c.fillStyle=lingrad(-124,0,124,0,'#00000000','#030712cb','#00000000');c.fillRect(-124,-22,248,47);
  txt(e.txt,0,0,sz,col)
 }else if(e.k==='dmg'){
  c.globalAlpha=clamp(q*3);c.translate(p*28,-81*ease(p)+28*p*p);txt(e.txt,0,0,(e.heavy?46:33)*(1+q**6*.5),col,'center','num')
 }
 c.restore()
}
function debris(){
 c.save();c.globalCompositeOperation='lighter';
 for(let e of dust){
  let t=e.t+.031,q=clamp(1-t/e.life),v=(1-Math.exp(-e.drag*t))/e.drag,x=e.x+v*e.vx,y=e.y+v*e.vy+t*t*460;
  c.globalAlpha=clamp(q*2);line(x,y,x-e.vx*q*q*.038,y-(e.vy*q+920*t)*.036*q,e.col,e.w*q+.4)
 }
 c.restore()
}
// Coordinates are in the 1600 x 900 stage space.
const maple=new Path2D('M-1 4 L-8 6 L-6 2 L-12 -3 L-5 -2 L-7 -8 L-2 -5 L1 -13 L4 -5 L9 -8 L7 -2 L13 -4 L6 3 L9 6 L1 4 L-1 12 L-2 12Z');
const ginkgo=new Path2D('M0 3 Q-6 1 -11 -5 Q-8 -10 -2 -10 L0 -6 L1 -10 Q8 -11 11 -6 Q8 0 1 3 L2 11 H1Z');
const leaves=Array.from({length:44},(_,i)=>[Math.random(),Math.random(),rnd(.48,.96),rnd(0,TAU),['#ffd469','#d9530b','#f79421','#c13b09','#efb732'][i%5]]);
function atmosphere(front){
 if(sceneId())return weather(sceneId(),front);
 c.save();
 if(!front){
  for(let x of [648,970])glow(x,258,78,'#ff701c',.24+.045*Math.sin(clock*2.6+x));
  for(let i=0;i<27;i++){
   const f=(clock*.115+i*.381)%1;
   c.globalAlpha=.59*Math.sin(f*PI);
   circle((i*127.4+clock*13+18*Math.sin(clock+i))%1610,168+(i*97)%316+119*f,1.65-i%3*.37,'#fff1a6')
  }
 }
 for(let i=0;i<leaves.length;i++){
  if((i%7===0)!==front)continue;
  let [a,b,z,k,color]=leaves[i],t=clock*(front?1.27:1);
  let x=(a*1880+62*z*t+51*Math.sin(t*1.12+k)+30*Math.sin(t*.64))%1880-123;
  let y=(b*1020+t*60*z+24*Math.sin(k+t*1.95))%1020-69;
  if(y>904||x>1625||x< -26)continue;
  c.save();c.translate(x,y);c.rotate(k+.93*t+Math.sin(k+t*2.2));
  c.scale(z*(front?1.21:.81),z*Math.cos(k+t*2.7));c.globalAlpha=front?.82:.76;
  c.fillStyle=color;c.fill(i%3?maple:ginkgo);
  if(front)line(0,4,1,-6,'#fff1ad87',1.1);
  c.restore()
 }
 c.restore()
}

function scene(){
 let u=fighters.find(f=>f.move?.m.id==='ult'),z=1+zoom+(u?.054:0),mx=(player.x+enemy.x)*.5;
 if(u?.role>=6)z=1+Math.min(z-1,Math.max(0,(Math.min(player.x,enemy.x,1600-player.x,1600-enemy.x)-116)/800));
 c.save();c.translate(800+rnd(-1,1)*shake,450+rnd(-.67,.67)*shake);c.scale(z,z);c.translate(-800-clamp(mx-800,-391,391)*(z-1),-450);
 c.drawImage(backdrop(),0,0,W,H);
 c.fillStyle=lingrad(0,225,0,900,'#22140704','#1d121218','#140e1938');c.fillRect(0,0,W,H);
 atmosphere(false);
 if(u){
  c.fillStyle='#010412ac';c.fillRect(0,0,W,H);
  let a=u.move;if(u.shao)peachField(u,a);if(u.quartet)quartetStage(u,a);if(u.dog)dogSpirit(u,a);glow(u.x,u.y-95,380,u.shao?'#ff6484':u.quartet?quartetColor(u):u.bear?ice:u.king?beamBlue:u.exe?pink:u.nian?'#ff3e0a':u.dog?gold:colors[u.n],.42);
  if(u.nian&&a.t<a.wind){
    let k=a.t/a.wind;
    for(let j=0;j<3;j++){let p=(k*1.9+j*.333)%1;c.save();c.translate(u.x-u.dir*j*21,u.y-21-138*p);c.scale(.72,.59);fireRibbon({dir:u.dir},p,k*(1-p));c.restore()}
  }
  if(a.t<a.wind){
   let q=a.t/a.wind;c.save();c.globalAlpha=Math.sin(PI*q);c.translate(u.dog?800+u.dir*177:u.adou?800+clamp((800-u.x)*.6,-310,310):800,u.dog?248:290);c.rotate(-.085);
   c.fillStyle=lingrad(-600,0,600,0,'#00000000','#010207f0','#00000000');c.fillRect(-600,-91,1200,182);
   line(-653,80,653,80,gold,1);txt(u.role>=4?a.m.name:u.exe?'可 爱 意 思':u.shui?'寸   云':u.dog?'河南作画之神':u.nian?'火 之 初':a.m.name,0,-9,u.dog||u.bear||u.shao?90:119,u.bear?'#acfff5':u.king?'#b4eaff':u.exe?'#ffb7d7':u.dog?paper:u.nian?'#ffb14e':white);c.restore()
  }
 }
 for(let f of fighters)if(f.move?.m.type==="storm")stormField(f);
 for(let f of fighters)ground(f);
 for(let m of missiles)if(m.heart)drawHeart(m);
 for(let e of ghosts)sprite(e,e.pose,true);
 for(let e of fx)if(e.k==='blaze')drawEffect(e);
 for(let f of [...fighters].sort((a,b)=>a.y-b.y||Number(!!a.move)-Number(!!b.move)))fighterArt(f);
 for(let f of fighters)if(f.move?.m.type==='stomp')peachFoot(f,f.move);
 for(let m of missiles)if(!m.heart){if(m.orb)drawOrb(m);else if(m.vapor)drawVapor(m);else if(m.paper)drawPages(m);else if(m.water)drawWater(m);else drawMissile(m)}for(let e of fx)if(e.k!=='blaze')drawEffect(e);debris();atmosphere(true);for(let f of fighters)quartetOver(f);
 if(flash>0){c.globalAlpha=flash;c.globalCompositeOperation='lighter';c.fillStyle=flashColor;c.fillRect(0,0,W,H)}
 c.restore()
}

const bronze='#ae8750',paper='#ffebbd',brass='#e4b975',ivory='#ffedcf';
let hover='',buttons=[],touch=false;
function hitbox(id,x,y,w,h){buttons.push({id,x,y,w,h});return hover===id}
function diamond(x,y,r,color,stroke,w=1){c.save();c.translate(x,y);c.rotate(PI/4);c.fillStyle=color;c.fillRect(-r,-r,2*r,2*r);if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.strokeRect(-r,-r,2*r,2*r)}c.restore()}
function trim(x,y,len,dir=1){
 c.save();c.translate(x,y);c.scale(dir,1);
 line(0,0,len,0,lingrad(0,0,len,0,brass,'#c9995600'),1.2);diamond(0,0,3,brass);diamond(10,0,1.5,paper);path('M14 0 L29 -3 L56 0 L29 2 Z',brass);c.restore()
}
function keycap(k,x,y,w=32,h=31,on=false){
 c.save();c.translate(x,y);
 c.beginPath();c.roundRect(-w/2,-h/2,w,h,5);c.fillStyle=on?paper:lingrad(0,-h/2,0,h/2,'#2c3035','#0a111a');c.fill();c.strokeStyle=on?white:'#dcc49c';c.lineWidth=1.6;c.stroke();
 txt(k,0,0,k.length>1?15:19,on?ink:ivory,'center','bold',false);c.restore()
}
function portrait(f){
 let n=f.n;
 c.save();c.translate(91,83);
 let col=colors[n];
 diamond(0,0,45,'#080e19',brass,1.5);
 diamond(0,0,48,'#00000000',bronze,1);
 circle(0,0,58,'#0b111a',brass,2);
 for(let a=0;a<8;a++){
  c.rotate(PI/4);path('M-16 -55 L0 -62 L16 -55 L0 -58Z',paper)
 }
 circle(0,0,53,lingrad(-34,-45,36,50,n?'#ce4e26':'#1e93b3','#162637','#09101b'),bronze,1.5);
 c.save();c.beginPath();c.arc(0,0,52,0,TAU);c.clip();
 glow(19,8,78,col,.42);
 let sheet=f.mech?26:f.role*2,im=assets[sheet+1],[x,y]=atlas[sheet][0];
 if(f.role>=4){let [dx,dy,w]=portraits[f.mech?13:f.role];c.drawImage(im,x+dx,y+dy,w,w,-55,-51,112,112)}
 else if(f.exe)c.drawImage(im,x+28,y,94,94,-55,-50,112,112);
 else if(f.nian)c.drawImage(im,x+76,y,105,105,-55,-52,112,112);
 else if(f.dog)c.drawImage(im,x+78,y-2,105,105,-54,-52,109,109);
 else if(f.shui)c.drawImage(im,x+47,y-2,97,97,-54,-54,110,110);
 c.restore();circle(0,0,52,null,paper,1.5);
 diamond(0,58,4,brass,white);c.restore()
}
function status(f){
 let n=f.n,x=n?1430:170,col=colors[n];
 c.save();if(n){c.translate(W,0);c.scale(-1,1)}
 let base=lingrad(0,58,0,96,paper,bronze,ivory);
 path('M98 56 L690 56 L666 87 L128 87Z','#090b10',base,2);
 path('M133 60 H681 L663 83 H133Z','#261a1b');
 path('M123 50 H580 L597 54 H689 L702 49 L674 85 L692 56 H134Z',bronze);
 c.save();c.beginPath();c.moveTo(120,60);c.lineTo(681,60);c.lineTo(663,83);c.lineTo(120,83);c.closePath();c.clip();
 let hp=538*f.hp/f.maxHp;
 c.fillStyle='#ffdc9a';c.fillRect(139,60,538*f.lag/f.maxHp,23);
 c.fillStyle=n?lingrad(0,60,0,83,'#ffb380','#f34025','#ac1720','#ff6240'):lingrad(0,60,0,83,'#b5fff9','#32e0de','#01849e','#37dbe4');c.fillRect(139,60,hp,23);
 for(let i=1;i<6;i++)line(141+538*i/6,60,135+538*i/6,83,'#03101c61',1.7);
 c.fillStyle='#ffffff63';c.fillRect(139,61,hp,2);c.restore();
 // One shared resource for guarding and skills. Four 25-point units.
 path('M138 91 H660 L639 126 H137Z','#060d19dd',bronze);
 for(let i=0;i<4;i++){
  c.save();c.translate(210+94*i,97);c.transform(1,0,-.42,1,0,0);
  c.fillStyle='#201a20';c.strokeStyle='#856547';c.lineWidth=1;
  c.fillRect(0,0,89,22);c.strokeRect(0,0,89,22);
  let a=clamp((f.qi-i*25)/25);
  c.fillStyle=lingrad(0,0,0,22,paper,'#ffb228','#ee620b','#ffca4e');c.fillRect(1,1,87*a,20);
  if(a>0){c.fillStyle='#fff3b4';c.fillRect(1,2,87*a,2)}
  if(a===1)glow(44,10,64,gold,.18,.4);
  if(a>0&&a<1)star(87*a,10,f.block?42:19+5*Math.sin(8*clock),white);
  c.restore()
 }
 path('M138 129 H634 L620 154 H134Z','#090d1deb','#947462');
 c.save();c.translate(205,135);c.transform(1,0,-.44,1,0,0);
 c.fillStyle='#252339';c.fillRect(0,0,363,13);
 c.fillStyle=lingrad(0,0,0,13,'#f5dcff','#b876fa','#7946ec','#e395ff');
 c.fillRect(0,0,363*f.sp/100,13);
 if(f.sp>=100){glow(179,6,186,'#a441ef',.47+.24*Math.sin(clock*6),.15);star(363,7,37,white)}
 c.restore();
 portrait(f);c.restore();
 let dir=n?-1:1,side=n?'right':'left';
 txt(roster[f.role],x,33,f.loaf?31:40,white,side,f.exe||f.robot?'num':'brush');
 if(duel){c.save();c.textAlign=side;c.textBaseline='middle';c.font='bold 21px Microsoft YaHei,sans-serif';c.fillStyle=selectInk[n];c.fillText((mine(f)?'我 · ':'')+room.name(n),x+dir*(f.role>=4?144:102),33,205);c.restore()}
 else txt(n?'敌 方':'我 方',x+dir*(f.role>=4?132:99),36,16,n?'#ffad93':'#99ebff',side,'bold');
 txt(Math.ceil(f.hp)+'  /  '+f.maxHp,n?951:649,36,21,'#f8ead3',n?'left':'right','num');
 txt('杀气',n?1426:174,108,20,f.qi<25?'#ff8266':paper,'center','bold');
 txt(Math.floor(f.qi),n?993:607,108,24,f.qi<25?'#ff836a':white,'center','num');
 txt('绝技',n?1426:174,142,18,'#efd5ff','center','bold');
 txt(f.sp===100?'满':String(f.sp),n?1008:592,142,20,f.sp===100?white:'#e7ccff','center',f.sp===100?'brush':'num');
 if(f.mech||f.rage)modeBadge(f);
 if(f.charge>0)glow(x+dir*202,141,163,'#cc82ff',f.charge,.13)
}
const glyphs=[
 ['M-23 21 L-9 3 L14 -20 L24 -24 L19 -13 L-4 8 Z M-15 -2 L1 13 L-3 15 L-18 1 Z M-16 11 L-12 15 L-23 26 L-27 23 Z','M-27 10 Q-20 -15 10 -24 Q-14 -10 -27 10 M1 21 Q21 9 25 -8 Q23 16 1 21'],
 ['M0 -25 L23 -14 Q22 15 0 27 Q-22 15 -23 -14Z M0 -19 L-17 -11 Q-16 11 0 21 Q16 11 17 -11Z','M0 -14 L11 -7 L0 16 L-11 -7Z'],
 ['M-29 12 Q-17 -14 15 -22 Q-4 -11 -15 9Z M-17 19 Q-5 -8 29 -17 Q5 -4 -4 16Z M-4 24 Q8 4 29 1 Q16 6 11 19Z','M-22 -8 L-7 -17 L-14 -9 Z M7 27 L27 11 L19 21 Z'],
 ['M0 -30 L6 -15 L0 18 L-6 -15 Z M-5 5 Q-11 -15 -26 -20 Q-15 -4 -16 4 L-4 15Z M5 5 Q11 -15 26 -20 Q15 -4 16 4 L4 15Z','M-29 -2 L0 21 L29 -2 L17 19 L0 28 L-17 19Z M-16 -22 L-8 -17 L-10 -10Z M16 -22 L8 -17 L10 -10Z']
];
function skill(i,x,y){
 let key=['j','k','l','u'][i],f=localHero(),label=[f.counter?moveFor(f,'riposte').name:f.rice?(f.mech?'重拳':'拳脚'):f.leaf?'光球':f.shao?'腿击':f.brush?'挥笔':f.adou?(chosenMove(f,'a').type==='gun'?'射击':'近身'):f.loaf?'棍击':f.robot?'脉冲':f.bear?'风刃':f.king?'王拳':f.exe?'散射':f.shui?'冲拳':f.nian?'铲击':f.dog?'棍咬':'连斩',f.rice&&!f.mech?'背防':f.leaf?'法阵':f.exe?'蹲防':'格挡',moveFor(f,nextSkill(f)).name,f.mech?'机甲中':(f.role>=4)?moveFor(f,'ult').name:f.exe?'可爱意思':f.shui?'寸云':f.nian?'火之初':f.dog?'河南作画之神':'绝技'][i],cost=[0,0,skillCost(f,moveFor(f,nextSkill(f))),100][i],meter=i===3?f.sp:f.qi,sealed=f.seal>0&&i>=2,ready=sealed||f.broken&&(i!==0||breakStun(f)>0)||i===0&&!f.broken&&f.rage&&!f.counter?false:i===1?f.qi>0&&!f.mustRelease:meter>=cost;
 let color=[blue,gold,'#71b1ff',f.exe?pink:'#cd82ff'][i],on=hitbox(key,x-64,y-54,128,126)||keys.has(key),hot=(i===0&&f.counter)||(i===2&&f.chain&&ready)||(i===3&&ready);
 c.save();c.translate(x,y);
 if(on||hot)glow(0,0,87,color,.55);
 circle(0,0,45,'#040a12',hot?white:bronze,1.5);
 circle(0,0,41,'#07111c',ready?paper:'#796a5c',2);
 c.save();c.beginPath();c.arc(0,0,39,0,TAU);c.clip();
 glow(0,25,65,color,ready?.54:.14);
 for(let j=0;j<14;j++){c.rotate(.45);line(0,-40,0,-36,brass,1)}
 c.restore();
 if(!ready&&cost){c.beginPath();c.arc(0,0,44,-PI/2,-PI/2+TAU*meter/cost);c.strokeStyle=color;c.lineWidth=3;c.stroke()}
 c.save();c.lineWidth=1.2;c.fillStyle=ready?white:'#afa59d';c.shadowBlur=on?18:10;c.shadowColor=color;c.scale(on?.92:1,on?.92:1);
 let icon=(f.rice||f.shui||f.king)&&i===0?['M-22 -7 L-18 -18 L-12 -19 L-10 -7 L-9 -21 L-2 -23 L0 -7 L1 -22 L8 -21 L9 -6 L11 -18 L18 -16 L21 1 L13 17 H-11 L-20 5 Z M-10 20 H12 V25 H-10 Z','M-27 0 L-18 -7 L-4 -4 L-6 3 L-17 5 L-15 12Z']:f.shui&&i===3?['M-28 9 Q-31 -5 -17 -7 Q-14 -25 1 -19 Q11 -18 12 -9 Q30 -10 26 5 L14 10 H-19 Q-25 10 -28 9Z M-20 2 H10 Q21 -6 11 -6 Q6 -5 10 -2 L0 -2 L-7 -10 L-14 -3Z','M-27 14 H18 L8 18 H-26Z M-16 22 H4 L-7 26Z']:glyphs[i];
 if(f.leaf&&i===3)icon=['M-2 -26L-22 3H-4L-10 28L23 -6H5L17 -26Z'];
 if(f.leaf&&!i)icon=['M0 -25A25 25 0 1 0 .1 -25 M0 -19A19 19 0 1 1 -.1 -19 M0 -15L5 -4L15 0L4 5L0 15L-5 4L-15 0L-5 -4Z'];
 if(f.shao&&i!==1)icon=shaoGlyph(i);
 if(f.quartet)icon=quartetGlyph(f,i)||icon;
 if(f.bear&&i===0)icon=['M-27 15 L-14 8 L-17 2 L-12 1 L-8 6 Q11 1 24 -19 Q23 5 -5 12 L-2 17 L-7 19 L-11 14 L-24 21 Z'];
 if(f.bear&&i===3)icon=['M-27 -20 Q-4 -16 27 0 L-26 20 L-19 13 L13 0 L-26 -13 L-19 -7 L5 0 L-19 8 L-13 0 Z M-21 -25 Q-5 -12 -7 17 Q-15 -19 -21 -25Z'];
 if(f.king&&i===3)icon=['M-28 -12 L10 -12 Q26 -12 27 0 Q26 13 10 13 L-28 10 L-9 5 L-25 0 L-7 -6 Z M2 0 A9 9 0 1 0 20 0 A9 9 0 1 0 2 0 M-19 -16 L7 -19 L12 -16Z M-19 16 L7 19 L12 16Z'];
 if(f.exe&&i===0)icon=['M-26 4 L13 -9 Q30 -8 24 4 Q21 12 10 10Z M-17 -7 L2 -21 Q11 -26 10 -18 Q8 -13 4 -13Z M-15 13 L5 16 Q14 19 7 24 Q4 25 -1 23Z'];
 if(f.exe&&i===2)icon=['M-25 8 L-14 -7 L-6 -4 L22 -18 Q28 -18 25 -12 L-2 7 L-15 5Z M-7 10 L6 5 L-6 22 L-23 19 L-9 16Z M-23 -8 L-9 -20 L-16 -8Z'];
 if(f.exe&&i===3)icon=['M0 23 C-52 -10 -12 -33 0 -14 C12 -33 52 -10 0 23Z M-19 -6 Q-16 -19 -6 -12 Q-13 -12 -19 -6'];
 if(f.nian&&i===0)icon=['M-24 11 L-8 26 L-4 16 L-12 8Z M-17 15 L-10 20 L-8 16 L-12 12 Z M-12 10 L5 -8 L9 -5 L-7 14 Z M-1 -10 L12 -24 L26 -25 L24 -10 L10 3Z'];
 if(f.nian&&i===2&&f.chain===0)icon=['M-15 -25 H-3 L-4 -22 L1 -9 Q15 -8 17 8 L22 20 L4 27 L-6 6 Q-9 0 -5 -6Z M-3 3 L11 -2 L15 8 L1 14Z'];
 if(f.nian&&i===3)icon=['M-7 25 Q-32 15 -15 -12 L-14 -2 Q1 -8 -4 -29 Q16 -20 10 -4 L18 -13 Q31 12 6 25 Q12 9 0 3 Q2 13 -7 25Z'];
 if(f.dog&&i===0)icon=['M-23 -16 L-8 -10 L-15 5 Z M-8 -10 L0 -8 L-4 0 Z M23 -16 L8 -10 L15 5 Z M8 -10 L0 -8 L4 0 Z M-20 2 L-9 16 L9 16 L20 2 L13 21 L-13 21Z'];
 if(f.dog&&i===3)icon=['M-23 -11 C-30 -23 -14 -21 -14 -7 C-15 0 -21 -1 -23 -11 M-12 -16 C-15 -33 -1 -31 -1 -17 C-1 -4 -10 -5 -12 -16 M12 -16 C15 -33 1 -31 1 -17 C1 -4 10 -5 12 -16 M23 -11 C30 -23 14 -21 14 -7 C15 0 21 -1 23 -11 M-18 9 Q0 -16 18 9 C31 30 5 18 0 19 C-9 19 -31 30 -18 9'];
 for(let d of icon)c.fill(new Path2D(d),'evenodd');c.restore();
 keycap(pad.active?['X','LB','Y','RB'][i]:key.toUpperCase(),36,26,pad.active?38:28,28,on);
 if(sealed)sealSign(0,0,32,1);
 if(i===0&&!f.broken&&f.rage&&!f.counter){label='禁普攻';line(-23,23,23,-23,'#ff6148',5)}
 txt(label,0,62,label.length>4?21:25,ready?white:'#ccbdac');
 if(cost||i===2){let s=!cost?'免费':cost===100?'100':String(cost);c.save();c.translate(0,-43);path('M-23 0 L-16 -10 H16 L23 0 L16 10 H-16 Z','#161114',bronze);txt(s,0,0,16,i===3?'#edc8ff':ready?gold:ivory,'center','num');c.restore()}
 c.restore()
}
function movePad(){
 if(pad.active){
  keycap('LS',90,832,54,38,!!(axisX||axisY));txt('移动',157,832,25,ivory);
  keycap('A',243,832,42,38,keys.has(' '));txt(localHero().wet?'禁闪':'闪避',312,832,25,ivory);
  txt('Start  暂停     ·     View  招式谱',220,784,20,paper,'center','normal');
  if(localHero().cd>0)line(225,862,225+111*(1-localHero().cd/.68),862,blue,3);
  return
 }
 for(let [k,x,y] of [['w',110,800],['a',70,840],['s',110,840],['d',150,840]]){
  let on=hitbox(k,x-20,y-20,40,40);keycap(k.toUpperCase(),x,y,34,34,keys.has(k)||on)
 }
 txt('移动',210,836,24,ivory);
 c.save();c.globalAlpha=localHero().cd>0?.64:1;
 let hover=hitbox(' ',266,808,157,58);
 keycap('SPACE',316,836,85,34,hover||keys.has(' '));txt(localHero().wet?'禁闪':'闪避',403,836,24,ivory);
 if(localHero().cd>0)line(275,860,275+82*(1-localHero().cd/.68),860,blue,3);c.restore()
}
function tool(id,x,y,svg,label){
 let on=hitbox(id,x-43,y-38,86,90);
 c.save();c.translate(x,y);circle(0,0,26,on?'#735637':'#070f1ad1',on?white:bronze,1.4);
 c.strokeStyle=paper;c.lineWidth=2.3;c.lineCap='round';c.lineJoin='round';c.stroke(new Path2D(svg));c.restore();
 txt(label,x,y+47,17,on?white:ivory,'center','normal')
}
function message(str,y){
 let w=str.length*17+82;
 c.save();c.translate(800,y);
 c.fillStyle=lingrad(-w,0,w,0,'#06081200','#030711df','#030711e8','#06081200');c.fillRect(-w,-27,w*2,54);
 for(let d of [-1,1]){diamond(d*(w-39),0,4,brass);line(d*(w-28),0,d*w,0,brass,1)}
 txt(str,0,0,26,paper);c.restore()
}
function timeText(){return [Math.floor(elapsed/60),Math.floor(elapsed%60)].map(v=>String(v).padStart(2,'0')).join(':')}
function hud(){
 c.fillStyle=lingrad(0,0,0,205,'#01040cf5','#020615b5','#03061700');c.fillRect(0,0,W,205);
 c.fillStyle=lingrad(0,705,0,900,'#00041300','#0106178a','#02050efc');c.fillRect(0,705,W,195);
 status(player);status(enemy);if(run)campaignHud();
 c.save();c.translate(800,0);
 path('M-149 -5 H149 L109 47 L70 90 L0 110 L-70 90 L-109 47Z',lingrad(0,0,0,110,'#08101be3','#070f1be6','#081221ef'),bronze,1.4);
 path('M-142 -5 L-66 86 L0 104 L66 86 L142 -5',null,'#eec79697');
 txt(timeText(),0,36,40,white,'center','num');
 let on=hitbox('mode',733,55,134,51);
 txt(duel?.watching?'观战':modes[mode],0,76,24,on?white:gold);for(let a of [-1,1]){diamond(a*40,76,2.5,brass)}
 c.restore();
 if(state==='play'||state==='finish'){
  for(let f of fighters)if(f.combo>=2){
   let x=f.n?1421:166,y=282;txt(f.combo,x,y,86+f.comboT**10*9,f.n?'#ff9a73':white,'center','num');txt('连 击',x,y+60,29,gold);trim(x+35,y+60,85);trim(x-35,y+60,85,-1)
  }
 }
 if(state==='ready'){
   button('choose',636,710,257,'选择角色  ·  C');
   button('start',964,710,257,'开战  ·  Enter',true)
  }
 else if(duel&&duel.frame<90)message('准备  ·  '+Math.ceil((90-duel.frame)/30),460);
 else if(duel?.stalled&&!duel.watching&&performance.now()-duel.waitStart>140)message('等待好友的输入…',460);
 else if(noticeT>0)message(notice,710);
 if(duel){
  txt((duel.watching?'延迟':duel.side?'2P':'1P')+'  '+(room.ping??'–')+' ms',800,135,21,paper,'center','bold');
  const hot=!duel.watching&&hitbox('shareWatch',684,152,232,49);
  txt(room.count()+' 人观战'+(duel.watching?'':'  ·  邀请'),800,174,20,hot?white:paper,'center','bold')
 }
 if(duel?.watching){
  if(!touch||!view.tall){barButton('music',155,826,192,soundtrack.enabled?'关闭音乐':'开启音乐');barButton('shareWatch',800,826,254,'邀请观战',true);barButton('pause',1445,826,208,'退出观战')}
  return
 }
 if(state!=='finish'&&!touch){
  for(let i=0;i<4;i++)skill(i,590+i*140,807);
  movePad();
  tool('music',1208,817,'M-6 10 V-10 L11 -14 V6 M-6 -5 L11 -9 M-6 9 A5 4 0 1 1 -16 9 A5 4 0 1 1 -6 9 M11 5 A5 4 0 1 1 1 5 A5 4 0 1 1 11 5'+(soundtrack.enabled&&!mute?'':' M-16 -16 L16 16'),soundtrack.error?'载入失败':soundtrack.enabled?'音乐':'音乐关');
  tool(duel?'netinfo':'guide',1310,817,'M0 -8 Q-5 -12 -14 -10 L-14 10 Q-6 8 0 12 Q7 8 14 10 L14 -10 Q5 -12 0 -8 V12',duel?'延迟':'招式谱');
  tool('mute',1412,817,'M-14 -5 H-8 L-1 -12 V12 L-8 5 H-14Z '+(mute?'M5 -6 L15 6 M5 6 L15 -6':'M5 -6 Q11 0 5 6 M10 -11 Q21 0 10 11'),mute?'静音':'声音');
  tool('pause',1514,817,'M-7 -10 H-4 V10 H-7Z M4 -10 H7 V10 H4Z',duel?'离开':'暂停')
 }
}
function button(id,x,y,w,label,hot=false){
 let on=hitbox(id,x-w/2,y-26,w,52)||hot;
 c.save();c.translate(x,y);c.scale(w/200,1);path('M-100 0 L-87 -24 H87 L100 0 L87 24 H-87Z',on?lingrad(0,-24,0,24,'#fff2c8','#d7a260'):'#101925',brass,1.4);c.restore();
 txt(deviceLabel(label),x,y,24,on?ink:paper,'center','brush',!on)
}
function menu(){
 buttons=[];c.fillStyle='#00050eb3';c.fillRect(0,0,W,H);
 let book=overlay==='guide',result=state==='result',h=book?740:494,y=450-h/2,w=book?956:764,x=800-w/2;
 c.fillStyle=lingrad(0,y,0,y+h,'#0d1c2afb','#060912fd');c.fillRect(x,y,w,h);c.strokeStyle=bronze;c.lineWidth=1.7;c.strokeRect(x,y,w,h);c.strokeStyle='#786343';c.strokeRect(x+7,y+7,w-14,h-14);
 for(let a of [x,x+w])for(let b of [y,y+h])diamond(a,b,6,brass,white);
 if(run&&!book){campaignMenu(y,result);return}
 trim(680,y+72,218,-1);trim(920,y+72,218);txt(book?'招 式 谱':result?(win?'胜  利':'惜  败'):'',800,y+72,53,paper);
 if(book){
  const player=previous==='choose'?previewRole(draft[0]):fighters[0],w=player.shui;
  const list=[['J · J · J',player.rice?'拳脚三式':player.leaf?'星光弹':player.shao?'赤足三式':player.brush?'运笔三式':player.adou?'枪械 / CQC':player.loaf?'列巴三式':player.robot?'脉冲连击':player.bear?'弯匕三式':player.king?'王拳连踢':player.exe?'散弹水枪':w?'冲拳正蹬':player.nian?'铲击三式':player.dog?'棍咬三式':'连斩',player.leaf?'连续释放缓慢前进的光球，第三颗最大。':player.rice?'常态为短距离拳脚，机甲普攻扩大范围。':player.adou?'远处持枪点射，靠近后自动切换为直拳、肘击和横踢。':player.exe?'水弹命中附加湿润，2 秒内无法闪避。':'按住可连打三段，挥空也能续招。命中回 10 杀气。'],['长按 K',player.leaf?'守护法阵':player.rice?'背身防御':player.exe?'抱头蹲防':'格挡',player.robot?'格挡使攻击者麻痹 1.2 秒，精准格挡延长至 1.65 秒。':'每秒消耗 8 杀气，耗尽后破防 3 秒并停止回复。'],['临击 K → J',moveFor(player,'riposte').name,'精准格挡回复 25 杀气，积攒 20 绝技。'],['空格 + 方向','闪避','无敌滑步，无方向时后撤。可穿过对手。'],
   ...(player.rice||player.leaf?guide12(player):player.shao?shaoGuide:player.quartet?quartetList(player):player.bear?[['L','逐雪   25','伏低身体，贴地向前突刺。'],['J → L','裂山   25','跳起挥匕下劈，格挡最多扣 50 杀气。'],['JJ → L','三叠风   25','连刺、横切、上挑，三击压制。'],['JJJ → L','雪崩   50','冲刺追身，接腾空下劈。'],['U','电光毒龙钻','沿直线旋身突进，六次连钻后以强力刺击收尾。']]:
   player.king?[['L','瞬步   25','长距离突进，打出一记飞拳。'],['J → L','崩掌   25','双掌重击，格挡最多扣 50 杀气。'],['JJ → L','龙牙   25','直拳、勾拳、飞踢连续命中。'],['JJJ → L','天降   50','追身拳脚连击，以高位劈踢砸落。'],['U','龟派气功','双掌聚气，沿直线发出贯穿全场的五段光束。']]:
   player.exe?[['L','踏浪   25','起跳向前飞踢，快速拉近距离。'],['J → L','落潮   25','水枪接下劈踢，格挡最多扣 50 杀气。'],['JJ → L','双飞   25','两次射击后，腾空连踢两脚。'],['JJJ → L','回澜   50','三轮散射后飞身追击，连踢三脚。'],['U','可爱意思','每半秒伤 10，硬直间隔 1.5 秒。6 秒后大范围爆炸。']]:
    player.nian?[['L','飞瓶   25','掷出啤酒瓶，攻击同一纵深的远处对手。'],['J → L','砸场   25','举椅重砸，格挡最多扣 50 杀气。'],['JJ → L','翻铲   25','贴身横扫，再用铁铲上挑。'],['JJJ → L','压台   50','追上被击退的对手，跃起砸椅。'],['U','火之初','沿前方直线冲刺，以火焰铲击轰飞对手。']]:
    player.dog?[['L','扑咬   25','压低身体，扑向前方咬住对手。'],['J → L','破门   25','双手送棍，格挡最多扣 50 杀气。'],['JJ → L','三叩   25','连续向前戳刺三次。'],['JJJ → L','追牙   50','追上被击退的敌人，连续撕咬两次。'],['U','河南作画之神','召唤狗神虚影，向前方释放强劲气浪。']]:
    [['L','进马   25','疾步贴近对手，直拳抢攻。'],['J → L','沉桥   25','近身重击，格挡最多扣 50 杀气。'],['JJ → L','连环拳   25','双拳交替，沿中线连续打出四拳。'],['JJJ → L','追马   50','追上正蹬击退的对手，以高踢收尾。'],['U','寸云','短距离进身，造成 507 伤害并击飞。']])];
  if(touch&&view.tall){phoneGuide(player,list);return}
  list.forEach(([a,b,d],i)=>{let Y=y+147+i*52;txt(moveLabel(a),390,Y,20,ivory,'left','bold');txt(b,558,Y,24,gold,'left');txt(d,763,Y,18,'#d8e3ed','left','normal');line(388,Y+26,1212,Y+26,'#90959034')});
  txt(player.exe?'红心每次硬直持续 0.25 秒　｜　爆炸伤害 285，可格挡或闪避':'红光终结技消耗 50 杀气，前摇额外增加 0.15 秒，全段格挡削减 80 杀气',800,y+625,18,'#f3cb89','center','normal');
  button('back',800,y+685,230,'返回  ·  H',true)
 }else{
  if(result)txt('用时  '+timeText()+'     ·     最高连击  '+player.best+'     ·     剩余气血  '+player.hp,800,y+149,22,white,'center','normal');
  else button('choose',800,y+157,346,'重新选人  ·  C')
  for(let i=0;i<4;i++)button('m'+i,548+i*168,y+218,151,modes[i],mode===i);
  txt(['标准对决，攻守交替','对手出招更紧凑，会主动弹反','对手站立不动，收招后自动补满绝技槽','对手反复进攻，你不会掉血'][mode],800,y+285,21,'#b9cddb','center','normal');
  if(!result){txt('已暂停',800,y+48,36,paper);stageButton(800,y+97,.75,false)}
  if(!result){button('back',680,y+368,212,'继续  ·  Esc',true);button('reset',920,y+368,212,'重开  ·  R')}
  else {button('choose',660,y+368,228,'重新选人  ·  C');button('reset',940,y+368,222,'再战  ·  R',true)}
  txt(touch?'点击模式会重开对局':pad.active?(result?'方向键 选择    A 确认    X 重新选人':'方向键 选择    A 确认    Y 招式谱    LT 静音    RT 音乐'):'切换角色或模式会重开对局      H 招式谱      B 音乐      M 静音      F 全屏',800,y+447,17,ivory,'center','normal')
 }
}

function gameTitle(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 trim(-210,0,293,-1);trim(210,0,293);
 c.fillStyle=lingrad(-269,0,269,0,'#11090a00','#1410108a','#141010a1','#1410108a','#11090a00');c.fillRect(-269,-58,538,116);
 c.save();c.translate(246,12);
 path('M-43 0L-33 -15H43L34 15H-43Z','#131723e8','#d5ad70',1.5);
 txt('1.2 版',0,0,20,paper,'center','bold');c.restore();
 c.save();c.rotate(-.025);
 path('M-186 38 Q-78 17 148 28 L106 31 L157 35 L53 34 L77 38 Q-19 31 -172 45 L-145 38 Z','#bf3017');
 path('M-172 47 Q-70 34 67 40 Q-65 31 -172 47 M-130 27 L-64 23 L-161 32Z','#f16931');
 c.transform(1,0,-.08,1,0,0);
 let paint=lingrad(0,-39,0,36,'#fffad7','#fff2c8','#ffdd8e','#c68539');
 c.font='88px Brush,KaiTi,serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 c.strokeStyle='#1d0d0a';c.lineWidth=4;c.shadowBlur=7;c.shadowColor='#160704';c.shadowOffsetY=4;
 c.strokeText('疯狗联盟',-10,0);c.shadowBlur=0;c.shadowOffsetY=0;c.fillStyle=paint;
 c.fillText('疯狗联盟',-10,0);c.restore();
 c.save();c.translate(178,13);c.rotate(.10);
 path('M-14 -16 L15 -15 L14 15 L-15 16Z','#b32617','#ffac69',1.3);
 for(let [i,j] of [[-9,-3],[-3,-8],[3,-8],[9,-3]])circle(i,j,2.45,paper,null,1,3.6);
 path('M-8 7 Q0 -8 8 7 Q10 13 0 10 Q-10 13 -8 7Z',paper);c.restore();
 c.restore()
}

const selectInk=['#55eaff','#ff8264'],techniques=['咏春拳','铁铲','棍术与撕咬','散弹水枪','幻彩弯匕','拳脚与气功','巨笔绘卷','枪械与 CQC','长棍大列巴','超频反制','赤足腿法','拳脚 / 机甲','法杖 / 雷电'];
const portraits=[[47,-2,97],[76,0,105],[78,-2,105],[28,0,94],[70,-1,115],[69,-2,116],[76,-2,100],[38,-1,91],[83,-1,97],[64,0,109],[53,0,104],[44,14,104],[60,0,100],[44,6,112]];
const selectModeText=['标准对决，攻守交替','对手出招更紧凑，会主动弹反','对手站立不动，收招后自动补满绝技槽','对手反复进攻，你不会掉血','选择出战角色，通关解锁 AI'];
let draft,fromMenu='',draftMode,pickedAt=[-1,-1];
function openSelect(){
 fromMenu=overlay;draft=picks.map((v,i)=>available(v)?v:i?0:SHAO);draftMode=mode;lockNotice=0;overlay='choose';
 keys.clear();command=null;pointers.clear();hover='';pickedAt=[-1,-1]
}
function previewRole(role,n=0){
 return rosterFlags(role,n)
}
function chooseAction(k){
 const solo=draftMode===CAMPAIGN;
 if(k==='start'){
  if(!available(draft[0])||(!solo&&!available(draft[1])))return;
  hover='';run=null;
  if(solo)startCampaign(draft[0]);
  else{arena=preferred;picks.splice(0,2,...draft);mode=draftMode;reset();wake()}
  return
 }
 if(k==='pause'||k==='back'){
  if(fromMenu||state==='result'||state==='ready')overlay=fromMenu
 }else if(k==='swap'){
  if(solo)return;draft.reverse();pickedAt=[clock,clock]
 }else if(/^slot[01]-\d+$/.test(k)||k==='ally'||k==='foe'){
  let n=k.startsWith('slot')?+k[4]:Number(k==='foe');
  if(solo&&n)return;
  let id=k.startsWith('slot')?Number(k.slice(6)):(draft[n]+1)%roster.length;
  if(!k.startsWith('slot')&&!available(id))id=(id+1)%roster.length;
  if(!available(id)){lockNotice=clock+2.35;tone(182,80,.19,.17);return}
  draft[n]=id;pickedAt[n]=clock;lockNotice=0
 }else if(/^m[0-4]$/.test(k)){draftMode=+k[1];lockNotice=0}
 else if(k==='guide'){previous='choose';overlay='guide'}
 else return;
 sfx('ui')
}
function selectKey(code){
 const index=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].indexOf(code);
 if(index<0)return;
 let n=Number(index>=4),i=draft[n],dir=index%4;
 if(n&&draftMode===CAMPAIGN)return 'ignore';
 let rows=cardRows.map(row=>row.filter(available)).filter(row=>row.length),r=rows.findIndex(row=>row.includes(i)),j=rows[r].indexOf(i);
 if(dir%2)j=(j+(dir===1?-1:1)+rows[r].length)%rows[r].length;
 else{r=(r+(dir===0?rows.length-1:1))%rows.length;j=Math.min(j,rows[r].length-1)}
 return 'slot'+n+'-'+rows[r][j]
}
function drawCard(n,role,x,y){
 const chosen=draft[n]===role,col=selectInk[n],on=hitbox('slot'+n+'-'+role,x-78,y-34,156,68);
 const stroke=chosen?col:on?paper:'#977c58';
 c.save();c.translate(x,y);c.scale(1,.79);if(on)c.translate(0,-3);
 let frame='M-78 -30 L-65 -43 H78 V30 L65 43 H-78Z';
 if(chosen){c.shadowColor=col;c.shadowBlur=17}
 path(frame,lingrad(-90,0,90,0,chosen?(n?'#87372c':'#116686'):'#25354a',on?'#374655':'#0b1423'),stroke,chosen?3:1.4);
 c.shadowBlur=0;c.save();c.clip(new Path2D(frame));
 c.beginPath();c.moveTo(-79,-46);c.lineTo(4,-46);c.lineTo(-10,46);c.lineTo(-79,46);c.closePath();c.clip();
 let sh=role*2,[sx,sy]=atlas[sh][0],[dx,dy,size]=portraits[role];
 glow(-57,-2,89,chosen?col:'#acdbfc',chosen?.61:.24);
 c.translate(-40,0);c.scale(n?-1:1,1);
 c.drawImage(assets[sh+1],sx+dx,sy+dy,size,size,-42,-44,86,109);
 c.restore();
 line(4,-42,-10,42,stroke,1.2);
 txt(roster[role],36,1,role===8?20:role>=4?26:role===3?28:30,chosen?white:ivory,'center',role===3||role===9?'num':'brush');
 if(chosen){
  path('M52 -42 H77 V-17Z',col);
  path('M62 -36 L66 -32 L73 -40',null,'#141827',2.5);
  line(-77,42,64,42,col,3);star(53*Math.sin(clock*2.8),42,45,white)
 }
 c.restore();if(!available(role))lockCard(x,y,on)
}
function previewFighter(n){
 let boss=n&&draftMode===CAMPAIGN,role=boss?BOSS:draft[n],side=n?-1:1,x=n?1110:490,y=431,col=selectInk[n],tx=n?1414:186;
 let f=previewRole(role,n),s=[1.07,1.09,1.14,1,1.214,1.048,1.016,.998,1.06,1.10,1.06,1.04,1.16][role],t=clamp((clock-pickedAt[n])/.24);
 glow(x,300,252,col,.18);glow(x,y,205,col,.47,.21);circle(x,y,178,'#0305168a',col+'92',1.6,30);
 for(let i=0;i<2;i++){
  let a=clock*1.7+i*PI;
  c.beginPath();c.ellipse(x,y,181,32,0,a,a+1.65);c.strokeStyle=col;c.lineWidth=2.5;c.stroke();
  star(x+181*Math.cos(a),y+32*Math.sin(a),36,col)
 }
 c.save();c.translate(x-side*26*(1-ease(t)),y);c.scale(side*s,s*(1+.009*Math.sin(clock*3+n)));
 let sheet=role*2,[u,v,w,h,o]=atlas[sheet][0];c.shadowBlur=14;c.shadowColor='#010209';c.shadowOffsetY=8;
 if(boss&&!aiUnlocked)c.filter='brightness(.37) saturate(.7)';c.drawImage(assets[sheet+1],u,v,w,h,-o,-h,w,h);c.shadowBlur=0;c.shadowOffsetY=0;if(f.bear)bladeWind(0);c.restore();
 if(t<1)glow(x,y-130,224,col,.5*(1-t));
 txt(boss?'最终对手':n?'对  手':'我  方',tx,157,27,col);
 trim(tx+57,157,88);trim(tx-57,157,88,-1);
 txt(roster[role],tx,224,role===8?56:role===3?67:74,white,'center',role===3||role===9?'num':'brush');
 txt(techniques[role],tx,284,23,'#d9e5ed','center','normal');
 line(tx-98,320,tx+98,320,lingrad(tx-98,0,tx+98,0,'#dfb47500',brass,'#dfb47500'));
 diamond(tx,320,3.8,gold);
 txt(boss&&!aiUnlocked?'未解锁':'绝 技',tx,352,19,brass,'center','normal');
 txt(boss&&!aiUnlocked?'通关解锁':moveFor(f,'ult').name,tx,394,34,paper);
}
function selectScreen(){
 c.drawImage(backdrop(),0,0,W,H);
 atmosphere(false);
 c.fillStyle=lingrad(0,0,W,0,'#030716ed','#09132052','#080d182d','#1d121857','#070713ee');c.fillRect(0,0,W,H);
 c.fillStyle=lingrad(0,0,0,490,'#100e10ed','#0c090920','#03081c19','#040a14c9');c.fillRect(0,0,W,490);
 c.fillStyle=lingrad(0,490,0,H,'#040a14c9','#030815e9','#050a13fb');c.fillRect(0,490,W,410);
 glow(340,575,510,'#0067a6',.23,.55);glow(1260,575,510,'#ba2b11',.18,.55);
 atmosphere(true);
 gameTitle(800,61,1);
 stageButton(800,175,1,draftMode===CAMPAIGN);
 c.save();c.translate(800,344);c.scale(.82,.75);c.rotate(.24);
 path('M-11 -118 L-7 -92 L2 -122 L8 -78 L15 -99 L10 103 L4 82 L-4 153 L-10 108 L-16 136 L-12 -49 L-18 -34Z','#af231cd9');
 c.rotate(-.34);txt('战',2,0,131,white);c.restore();
 for(let n=0;n<2;n++){
  previewFighter(n);
  if(n&&draftMode===CAMPAIGN){campaignPanel();continue}
  let cx=n?1214:386;
  trim(cx-134,478,167,-1);trim(cx+134,478,167);
  txt(touch?(n?'选择对手':'选择我方'):pad.active?(n?'对手  ·  右摇杆':'我方  ·  左摇杆'):(n?'对手选择   ·   方向键':'我方选择   ·   WASD'),cx,478,touch?27:21,selectInk[n],'center','bold');
  cardRows.forEach((row,j)=>row.forEach((id,i)=>panel(cx+(i-(row.length-1)/2)*164,526+j*62,.94,()=>drawCard(n,id,0,0),.805)))
 }
 if(draftMode===CAMPAIGN){
  for(let i=0;i<3;i++)diamond(800,564+i*39,8,i===1?gold:brass);
 }else{
 let sw=hitbox('swap',751,563,98,115);
 circle(800,599,33,sw?'#825f34':'#0a1522',sw?white:brass,1.5);
 path('M781 592 H817 L807 582 M819 606 H783 L793 616',null,sw?white:paper,3.2);
 txt('互换',800,657,20,paper,'center','normal')}
 line(65,752,1535,752,lingrad(65,0,1535,0,'#81563500',bronze,'#81563500'));
 diamond(800,752,4,brass);
 const returning=fromMenu||state==='result';
 if(returning)button('back',145,54,206,'返回  ·  Esc');
 const musicOn=hitbox('music',1116,25,197,60);
 txt((touch?'音乐 ':pad.active?'RT  音乐 ':'B   音乐 ')+(soundtrack.error?'失败':soundtrack.enabled?'开':'关'),1218,54,21,musicOn?white:paper,'center','bold');
 const guide=hitbox('guide',1340,25,202,60);
 txt(touch?'招式谱':pad.active?'Y   招式谱':'H   招式谱',1443,54,touch?27:23,guide?white:paper,'center','bold');
 txt('模式',117,806,29,paper);
 for(let i=0;i<5;i++)button('m'+i,249+144*i,806,134,modes[i],draftMode===i);
 if(!returning)button('online',touch?387:205,54,263,touch?'好友联机':'好友联机  ·  N',true)
 txt(lockNotice>clock?'AI 尚未解锁，通关战役后即可使用':pad.active?(draftMode===4?'LB / RB  切换模式    ·    左摇杆选择我方':'LB / RB  切换模式     X  切换选人方     LT  互换'):draftMode===4&&aiUnlocked?'选择出战角色，挑战最终对手 AI':selectModeText[draftMode],185,860,touch?23:19,lockNotice>clock?gold:'#b7c5d5','left','normal');
 let on=hitbox('start',1001,775,490,89);
 c.save();c.translate(1246,819);
 glow(0,0,295,'#ff9433',on?.54:.28,.34);
 path('M-245 0 L-216 -43 H216 L245 0 L216 43 H-216Z',lingrad(0,-43,0,43,on?'#fffdeb':'#fff1c0','#f5cc85','#c68944'),paper,2);
 path('M-236 0 L-213 -37 H213 L236 0 L213 37 H-213Z',null,'#945a29',1.3);
 txt(draftMode===4?'开启战役':'开始对决',touch?0:-35,0,43,'#291a11','center','brush',false);if(!touch)keycap(pad.active?'A':'Enter',110,0,75,32,true);
 star(-102+86*Math.sin(clock*1.9),-43,77,white);c.restore()
}

let previous='',pointers=new Map(),loaded=false;
function executeMenu(k){
 if(!loaded)return;
 if(k==='music'){toggleMusic();return}
 if(k==='mute'){mute=!mute;if(volume)volume.gain.value=mute?0:.38;if(!mute){unlock();sfx('ui')}mixMusic();return}
 unlock();
 if(overlay==='choose'){chooseAction(k);return}
 if(campaignAction(k))return;
 if(k==='start'){if(!overlay&&state==='ready')wake();return}
 if(k==='reset'){if(run)return;reset();sfx('ui');return}
 if(state==='finish')return;
 if(!run&&/^m[0-3]$/.test(k)){mode=Number(k[1]);reset();sfx('ui');return}
 if(k==='choose'||k==='ally'||k==='foe'){
  if(state==='play'&&overlay!=='pause'){hint('暂停后可切换角色');return}
  if(overlay==='guide')return;
  openSelect();sfx('ui');return
 }
 if(state==='result'&&overlay!=='guide')return;
 keys.clear();command=null;
 if(k==='guide'){if(overlay==='guide')overlay=previous;else{previous=overlay;overlay='guide'}}
 if(k==='back'||k==='pause'||k==='mode')overlay=overlay==='guide'?previous:overlay?'':'pause';
 sfx('ui')
}
function down(k){
 if(!loaded||overlay||state==='result'||state==='finish')return;
 unlock();keys.add(k);
 if(duel){if('jklu '.includes(k))duel.press=1+'jklu '.indexOf(k);return}
 if(['j','k','l','u',' '].includes(k))queue(k);
 else if('wasd'.includes(k))wake()
}
const keymap={Enter:'start',NumpadEnter:'start',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',Space:' ',Escape:'pause',KeyH:'guide',KeyP:'pause',KeyB:'music',KeyM:'mute',KeyC:'ally',KeyV:'foe',KeyF:'fullscreen',KeyG:'stage',KeyR:'reset'};
function nameFor(e){return keymap[e.code]||(e.code.startsWith('Key')?e.code.slice(3).toLowerCase():'')}
addEventListener('keydown',e=>{
 if(room.modal())return;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(!loaded)return;
 if(e.code==='KeyN'&&overlay==='choose'&&!fromMenu&&state!=='result'){room.show();return}
 let k=(overlay==='choose'?selectKey(e.code):null)||nameFor(e);if(!k)return;
 if(duel?.watching){if(k.length>1){e.preventDefault();if(!e.repeat)menuAction(k)}return}
 if(k.length>1||'wasdjklu '.includes(k)){e.preventDefault();if(e.repeat)return;setInput('keyboard');if(k.length>1)menuAction(k);else holdInput('key'+e.code,k)}
});
addEventListener('keyup',e=>releaseInput('key'+e.code));
function draw(){
 mixMusic();buttons=[];
 if(touch){drawPhone();return}
 if(overlay==='choose'){selectScreen();padHighlights();return}
 if(overlay==='guide'&&previous==='choose'){selectScreen();menu();return}
 scene();hud();if(overlay||state==='result'&&!duel)menu();padHighlights()
}
let last=0,bank=0;
function frame(t){
 pollPad(t);
 const net=duel&&!duel.watching;
 let dt=last?clamp((t-last)*.001,0,net?.125:.06):0;last=t;bank+=dt*(net?duel.rate:1);
 if(duel)room.advance();else while(bank>=1/120){tick(1/120);bank-=1/120}
 draw();requestAnimationFrame(frame)
}
c.fillStyle=ink;c.fillRect(0,0,W,H);gameTitle(800,425,1.2);
Promise.all([...sources.map((src,i)=>{let img=assets[i]=new Image();img.src=src;return img.decode()}),document.fonts.load('36px Brush')]).then(()=>{
 buildMasks();openSelect();loaded=true;room.invite();requestAnimationFrame(frame)
}).catch(e=>{txt('载入失败，请重新打开页面',800,542,24,white);console.error(e)})

// Physical controls share one action buffer. Each key retains its owner until that source releases.
const heldInputs=new Map();
const pad={index:null,prev:[],active:false,focus:'',side:0,repeat:[0,0],dir:['',''],stick:[0,0],blocked:false};
let stick=null,handSide=0;
function holdInput(source,k){
 if(duel?.watching||heldInputs.get(source)===k||overlay||state==='result'||state==='finish')return;
 releaseInput(source);heldInputs.set(source,k);
 if(!keys.has(k))down(k)
}
function releaseInput(source){
 const k=heldInputs.get(source);if(!k)return;
 heldInputs.delete(source);
 for(const v of heldInputs.values())if(v===k)return;
 keys.delete(k);if(!duel&&k==='k')player.mustRelease=false
}
function updateAxes(){
 const v=stick?[stick.x,stick.y]:pad.stick;
 axisX=v[0];axisY=v[1];
 if(!overlay&&(axisX||axisY))wake()
}
function clearControls(){
 heldInputs.clear();keys.clear();pointers.clear();stick=null;command=null;
 axisX=axisY=0;pad.stick=[0,0];pad.dir=['',''];pad.focus='';pad.blocked=pad.prev.some(Boolean);
 if(player&&!duel)player.mustRelease=false
}
function menuAction(k){
 if(!loaded)return;
 let old=overlay,hero=player;
 if(k==='shareWatch'){room.copyWatch();return}
 if(k==='online'){room.show();return}
 if(duel&&!['music','mute','fullscreen'].includes(k)){room.action(k);return}
 if(k==='side0'||k==='side1'){handSide=Number(k.at(-1));sfx('ui');return}
 if(k==='stage'||k==='stagePrev'){changeArena(k==='stage'?1:-1);draw();return}
 if(k==='fullscreen'){
  try{let p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.({navigationUI:'hide'});p?.catch(()=>{})}catch{}
  return
 }
 executeMenu(k);
 if(hero!==player&&state==='ready'&&!overlay&&(touch||pad.active))wake();
 if(old!==overlay||hero!==player){
  clearControls();hover='';
  if(overlay==='choose'){handSide=pad.side=0}
  draw()
 }
}
function setInput(kind){
 const wasTouch=touch;pad.active=kind==='pad';
 if(!pad.active){pad.stick=[0,0];updateAxes()}
 if(kind==='touch'||kind==='mouse'||kind==='keyboard'||kind==='pad')touch=kind==='touch';
 if(wasTouch!==touch){clearControls();fitScreen();draw()}
}
function padLost(){
 let wasActive=pad.active||[...heldInputs.keys()].some(k=>k.startsWith('pad'))||pad.stick.some(Boolean);
 for(let i=0;i<8;i++)releaseInput('pad'+i);
 pad.prev=[];pad.index=null;pad.active=false;pad.stick=[0,0];pad.blocked=false;pad.focus='';updateAxes();
 if(wasActive&&state==='play'&&!overlay){blurGame();hint('手柄已断开',1.5)}
}
function readStick(x=0,y=0){
 let d=Math.hypot(x,y);
 if(!Number.isFinite(d)||d<.2)return [0,0];
 let amount=clamp((d-.2)/.68,.12,1);
 return [x*amount/d,y*amount/d]
}
function menuDir(x,y,i,t){
 let next=Math.max(Math.abs(x),Math.abs(y))<.56?'':Math.abs(x)>Math.abs(y)?x<0?'a':'d':y<0?'w':'s';
 if(next!==pad.dir[i]){pad.dir[i]=next;pad.repeat[i]=t+340;return next}
 if(next&&t>=pad.repeat[i]){pad.repeat[i]=t+148;return next}
 return ''
}
function menuButtons(){
 return buttons.filter(b=>['start','back','choose','reset','advance','m0','m1','m2','m3'].includes(b.id))
}
function menuFocus(dir=''){
 let list=menuButtons(),current=list.find(b=>b.id===pad.focus)||['advance','back','start','reset','choose'].map(id=>list.find(b=>b.id===id)).find(Boolean)||list[0];
 if(!current)return '';
 if(dir){
  const horizontal=dir==='a'||dir==='d',sign=dir==='a'||dir==='w'?-1:1;
  let best=Infinity,choice=current;
  for(let b of list){
   let dx=b.x+b.w/2-current.x-current.w/2,dy=b.y+b.h/2-current.y-current.h/2;
   let main=(horizontal?dx:dy)*sign,cross=Math.abs(horizontal?dy:dx);
   if(main<1)continue;
   let score=main+cross*2.2;
   if(score<best){best=score;choice=b}
  }
  current=choice
 }
 return pad.focus=current.id
}
function padMoveCursor(direction,n){
 if(!direction||n&&draftMode===CAMPAIGN)return;
 const code=['w','a','s','d'].indexOf(direction);
 pad.side=n;menuAction(selectKey((n?['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']:['KeyW','KeyA','KeyS','KeyD'])[code]))
}
function pollPad(t){
 if(room.modal()||duel?.watching)return;
 if(!navigator.getGamepads||document.hidden||!loaded)return;
 let ports;try{ports=Array.from(navigator.getGamepads()).filter(p=>p&&p.connected!==false)}catch{return}
 let g=ports.find(p=>p.index===pad.index);
 if(!g&&pad.index!==null){padLost();return}
 const pressed=b=>typeof b==='number'?b>.55:!!b&&(b.pressed||b.value>.55);
 const active=p=>p.buttons.some(pressed)||p.axes.slice(0,overlay==='choose'?4:2).some(x=>Math.abs(x)>.57);
 const used=ports.find(active);
 if(!g||!active(g)&&used&&used!==g){
  if(!used)return;
  if(g)padLost();
  g=used;pad.index=g.index
 }
 let data=g.buttons.map(pressed),last=pad.prev,edge=i=>data[i]&&!last[i];
 pad.prev=data;
 if(pad.blocked){if(!data.some(Boolean))pad.blocked=false;return}
 let dx=Number(!!data[15])-Number(!!data[14]),dy=Number(!!data[13])-Number(!!data[12]);
 let x=dx||dy?dx:g.axes[0]||0,y=dx||dy?dy:g.axes[1]||0;
 if(data.some((v,i)=>v&&!last[i])||Math.hypot(x,y)>.56||overlay==='choose'&&Math.hypot(g.axes[2]||0,g.axes[3]||0)>.65){
  if(!pad.active){setInput('pad');pad.blocked=false;hover=''}
 }
 for(let i=0;i<=5;i++)if(!data[i]&&last[i])releaseInput('pad'+i);
 if(!pad.active||state==='finish')return;
 if(overlay==='guide'){
  if([0,1,3,8,9].some(edge))menuAction('back');return
 }
 if(edge(11)){menuAction('stage');return}
 if(edge(8)&&(overlay||state!=='result')){menuAction('guide');return}
 if(overlay==='choose'){
  if(draftMode===CAMPAIGN)pad.side=0;
  if(edge(0)||edge(9)){menuAction('start');return}
  if(edge(1)){menuAction('back');return}
  if(edge(3)){menuAction('guide');return}
  if(edge(2)&&draftMode!==CAMPAIGN){pad.side=1-pad.side;sfx('ui')}
  if(edge(4)||edge(5)){menuAction('m'+((draftMode+(edge(4)?4:1))%5));if(draftMode===CAMPAIGN)pad.side=0;return}
  if(edge(6))menuAction('swap');
  if(edge(7))menuAction('music');
  padMoveCursor(menuDir(x,y,0,t),pad.side);
  const selected=pad.side;
  padMoveCursor(menuDir(g.axes[2]||0,g.axes[3]||0,1,t),1);
  pad.side=selected;
  return
 }
 if(overlay||state==='result'||state==='ready'){
  let focus=menuFocus(menuDir(x,y,0,t));
  if(edge(0)&&focus){menuAction(focus);return}
  if(edge(1)||edge(9)){
   menuAction(overlay?'back':edge(1)?'choose':state==='ready'?'start':run?'advance':'reset');return
  }
  if(edge(3)&&(overlay||state!=='result'))menuAction('guide');
  if(edge(2))menuAction('choose');
  if(edge(6))menuAction('mute');
  if(edge(7))menuAction('music');
  return
 }
 if(edge(9)){menuAction('pause');return}
 pad.stick=readStick(x,y);updateAxes();
 const combat=[' ','k','j','l','k','u'];
 for(let i of [1,4,2,3,5,0])if(edge(i))holdInput('pad'+i,combat[i])
}
function padHighlights(){
 if(!pad.active||overlay==='guide'||state==='finish')return;
 if(!mute&&ac?.state==='suspended'&&!overlay&&state==='play')txt('点击画面空白处开启声音',800,191,24,paper,'center','bold');
 let focus=overlay==='choose'?'slot'+pad.side+'-'+draft[pad.side]:(overlay||state==='result'||state==='ready')?menuFocus():'';
 const b=buttons.find(b=>b.id===focus);if(!b)return;
 let x=b.x-5,y=b.y-5,r=b.x+b.w+5,v=b.y+b.h+5;
 c.save();c.lineWidth=4;c.strokeStyle='#fff6c1';c.shadowColor='#ffa329';c.shadowBlur=10;
 for(let [a,h,s,d] of [[x,y,1,1],[x,v,1,-1],[r,y,-1,1],[r,v,-1,-1]]){
  c.beginPath();c.moveTo(a+s*20,h);c.lineTo(a,h);c.lineTo(a,h+d*15);c.stroke()
 }
 c.restore()
}
addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===pad.index)padLost()});
function point(e){
 let r=canvas.getBoundingClientRect();
 return {x:(e.clientX-r.left)*view.w/r.width,y:(e.clientY-r.top)*view.h/r.height}
}
function locate(e){
 const {x,y}=point(e);
 const at=buttons.find(b=>b.r?Math.hypot(x-b.cx,y-b.cy)<=b.r:x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
 if(at?.id==='stage'&&x<at.half-72)return 'stagePrev';
 return at?.id||''
}
function moveStick(e){
 let p=point(e),x=(p.x-stick.cx)/stick.r,y=(p.y-stick.cy)/stick.r;
 [stick.x,stick.y]=readStick(x,y);updateAxes()
}
function pointerPress(e){
 if(!loaded||e.button!==0)return;
 e.preventDefault();const kind=e.pointerType==='touch'||e.pointerType==='pen'?'touch':'mouse';
 if(kind==='touch'&&!touch){setInput(kind);return}
 if(kind==='mouse'&&!touch&&locate(e))setInput('mouse');
 unlock();let k=locate(e),p=point(e);
 if(!duel?.watching&&!k&&touch&&!overlay&&state==='play'&&!stick&&p.x<view.w*.45&&p.y>view.h-(view.tall?view.w*.6:440)){
  const {x,y,r}=view.joy;
  stick={id:e.pointerId,cx:clamp(p.x,x-r*.63,x+r*.63),cy:clamp(p.y,y-r*.65,y+r*.65),x:0,y:0,r};
  pointers.set(e.pointerId,'stick');canvas.setPointerCapture(e.pointerId);moveStick(e);return
 }
 if(!k)return;
 if(k.length===1){canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k);holdInput('pt'+e.pointerId,k)}
 else menuAction(k)
}
function pointerMove(e){
 hover=locate(e);
 if(e.pointerType==='mouse')canvas.style.cursor=hover?'pointer':'default';
 if(!pointers.has(e.pointerId))return;
 let held=pointers.get(e.pointerId);
 if(held==='stick'){if(stick?.id===e.pointerId)moveStick(e);return}
 if(hover&&hover!==held&&hover.length===1&&('wasd'.includes(held)&&'wasd'.includes(hover)||touch&&'jkl '.includes(held)&&'jkl '.includes(hover))){
  pointers.set(e.pointerId,hover);holdInput('pt'+e.pointerId,hover)
 }
}
function releasePointer(e){
 if(stick?.id===e.pointerId){stick=null;updateAxes()}
 releaseInput('pt'+e.pointerId);pointers.delete(e.pointerId);
 if(e.pointerType!=='mouse')hover=''
}
canvas.addEventListener('pointerdown',pointerPress);
canvas.addEventListener('pointermove',pointerMove);
canvas.addEventListener('pointerleave',()=>hover='');
canvas.addEventListener('contextmenu',e=>e.preventDefault());
for(let event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,releasePointer);
function blurGame(){
 clearControls();pad.blocked=true;
 if(duel){duel.press=0;return}
 if(state==='play'&&!overlay)overlay='pause'
}
addEventListener('blur',blurGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blurGame();mixMusic()});
function deviceLabel(s){
 if(touch)return s.split('  ·  ')[0];
 if(!pad.active)return s;
 return s.replace('  ·  Enter','  ·  A').replace('  ·  Esc','  ·  B').replace('  ·  H','  ·  B').replace('  ·  C','  ·  X').replace('  ·  R','')
}
function moveLabel(key){
 if(touch)return key.replaceAll('J','攻').replace('K','防').replace('L','杀').replace('U','绝').replace('空格','闪');
 if(pad.active)return key.replaceAll('J','X').replace('L','Y').replace('K','LB').replace('U','RB').replace('空格','A');
 return key
}

const view={w:1600,h:900,tall:false,scale:1,joy:null};
touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const canFull=()=>!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen);
function fitScreen(){
 document.body.classList.toggle('mobile',touch);
 const b=canvas.getBoundingClientRect(),ratio=clamp(b.width/Math.max(1,b.height),.28,4);
 view.w=touch?Math.max(W,ratio*H):W;
 view.h=touch?Math.max(H,W/ratio):H;
 view.tall=touch&&ratio<1.06;
 let k=touch?Math.min(1,Math.max(.52,devicePixelRatio*b.width/view.w),Math.sqrt(2100000/(view.w*view.h))):1;
 view.scale=k;
 let w=Math.round(view.w*k),h=Math.round(view.h*k);
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 c.setTransform(canvas.width/view.w,0,0,canvas.height/view.h,0,0)
}
let portraitMode=innerHeight>innerWidth;
function refit(){
 let flipped=portraitMode!==(innerHeight>innerWidth);
 portraitMode=innerHeight>innerWidth;
 if(touch&&flipped&&state==='play'&&!overlay)blurGame();
 if(stick){stick=null;updateAxes()}
 fitScreen();if(loaded)draw()
}
addEventListener('resize',refit);
document.addEventListener('fullscreenchange',refit);
if(window.visualViewport)visualViewport.addEventListener('resize',refit);
fitScreen();
// Convert a panel's hit targets through exactly the same transform as its paint pass.
function panel(x,y,s,drawPanel,sy=s){
 let start=buttons.length;
 c.save();c.translate(x,y);c.scale(s,sy);drawPanel();c.restore();
 for(let i=start;i<buttons.length;i++){
  let b=buttons[i];if(b.half!==undefined)b.half=b.half*s+x;b.x=b.x*s+x;b.y=b.y*sy+y;b.w*=s;b.h*=sy
 }
}
function mobileBack(){
 const w=view.w,h=view.h;
 c.fillStyle='#070e1c';c.fillRect(0,0,w,h);
 if(view.tall){
  let high=Math.max(1100,h*.62);
  c.save();c.globalAlpha=.49;c.drawImage(backdrop(),(w-high*16/9)*.5,0,high*16/9,high);c.restore();
  c.fillStyle=lingrad(0,0,0,high,'#0406129a','#0d15212a','#070e1c');c.fillRect(0,0,w,high);
  glow(w*.2,h*.8,886,'#005c8e',.2);glow(w*.91,h*.67,733,'#b93b13',.16)
 }else if(w>W+1||h>H+1){
  c.save();c.globalAlpha=.26;c.drawImage(backdrop(),0,0,w,h);c.restore()
 }
}
function barButton(id,x,y,w,title,lit=false,sz=29){
 const on=hitbox(id,x-w/2,y-36,w,72)||lit;
 c.save();c.translate(x,y);let v=w/2-4;
 path('M-'+v+' -19 l13 -13 H'+v+' V19 l-13 13 H-'+v+'Z',on?lingrad(0,-30,0,32,'#ffe9b3','#d39747'):'#081426de',on?paper:'#a18455',1.8);
 txt(title,0,0,sz,on?ink:paper,'center','bold',false);c.restore()
}
function tallSelect(){
 let k=view.w/900,sy=Math.min(k,view.h/1360),hh=view.h/sy;
 panel(0,0,k,()=>{
  let solo=draftMode===CAMPAIGN,n=solo?0:handSide;
  gameTitle(450,75,hh<1540?1.25:1.34);
  let start=hh-105,modeY=start-184;
  let y=clamp(modeY-625,390,hh*.416);
  let unit=clamp((modeY-y-198)/cardRows.length,75,120);
  let top=y+89+(modeY-y-198-unit*cardRows.length)*.5;
  let floor=y-90;
  stageButton(450,174,.94,solo);
  if(!fromMenu&&state!=='result')barButton('online',752,174,233,'好友联机',true,35);
  for(let j=0;j<2;j++){
   let id=j&&solo?BOSS:draft[j],x=j?690:210,dir=j?-1:1,col=selectInk[j];
   const [u,v,w,h,o]=atlas[2*id][0],s=Math.min(1.73,(floor-169)/h,375/w);
   glow(x,floor-36,201,col,.31);circle(x,floor,182,'#01061988',col,2,26);
   c.save();c.translate(x,floor);c.scale(s*dir,s);if(j&&solo&&!aiUnlocked)c.filter='brightness(.42)';
   c.drawImage(assets[1+2*id],u,v,w,h,-o,-h,w,h);c.restore();
   txt(roster[id],x,floor+47,54,white,'center',id===9||id===3?'num':'brush')
  }
  txt('战',450,floor-114,96,'#ffce84');
  if(!solo)barButton('swap',450,floor-22,124,'互换',false,26);
  barButton('side0',225,y+36,405,'我方  ·  '+techniques[draft[0]],n===0,29);
  if(!solo)barButton('side1',675,y+36,405,'对手  ·  '+techniques[draft[1]],n===1,29);
  else txt('最终对手   AI',675,y+36,32,'#ffad88','center','bold');
  cardRows.forEach((row,j)=>row.forEach((id,i)=>{
   let x=450+(i-(row.length-1)/2)*214,cy=top+(j+.5)*unit;
   panel(x,cy,1.30,()=>drawCard(n,id,0,0),Math.min(1.52,(unit-9)/68))
  }));
  txt(lockNotice>clock?'AI 尚未解锁，通关战役后即可使用':roster[draft[n]]+'   ·   绝技   '+moveFor(previewRole(draft[n]),'ult').name,450,modeY-77,32,lockNotice>clock?'#ff9672':paper,'center','bold');
  for(let i=0;i<5;i++)barButton('m'+i,110+i*170,modeY,165,modes[i],i===draftMode,32);
  txt(solo?'三条命 · 胜利回 '+WIN_HEAL+' 气血 · 第七关起为高手':selectModeText[draftMode],450,modeY+72,27,ivory,'center','normal');
  barButton('guide',123,start,190,'招式谱');
  panel(450,start,2.08,()=>button('start',0,0,201,solo?'开启战役':'开始对决',true));
  if(fromMenu||state==='result')barButton('back',777,start,190,'返回');
  else barButton('music',777,start,190,soundtrack.enabled?'音乐开':'音乐关')
 },sy)
}
function mobileSelect(){
 if(view.tall){tallSelect();return}
 const x=(view.w-W)/2,y=(view.h-H)/2;
 panel(x,y,1,()=>{
  selectScreen();
  if(canFull())barButton('fullscreen',fromMenu||state==='result'?338:137,51,152,document.fullscreenElement?'退出全屏':'全屏',false,26)
 });
 for(let b of buttons){
  if(/^m[0-4]$/.test(b.id)){b.y-=11;b.h+=22}
  if(b.id.startsWith('slot')){b.y-=3;b.h+=6}
 }
}
function drawStick(x,y,r){
 view.joy={x,y,r};
 if(stick){x=stick.cx;y=stick.cy}
 c.save();c.translate(x,y);c.scale(r/100,r/100);
 circle(0,0,108,'#03132675','#f7d698ae',2);circle(0,0,94,null,'#c5edff7c',1.5);
 for(let i=0;i<8;i++){
  c.rotate(PI/4);path('M-12 -82 L0 -96 L12 -82 L0 -86Z',i%2?'#ffefc6e3':'#ffefc67a')
 }
 c.translate((stick?.x||0)*69,(stick?.y||0)*69);
 if(stick)glow(0,0,81,blue,.55);
 circle(0,0,48,lingrad(0,-49,0,49,'#46788eeb','#13283eda','#0b1528f0'),stick?white:brass,3);
 circle(0,0,39,null,'#d4efff76',1.5);diamond(0,0,11,stick?white:paper);c.restore()
}
function battleKey(key,x,y,r,title,col,ratio=1,badge=''){
 let downNow=keys.has(key),sealed=localHero().seal>0&&(key==='l'||key==='u'),hot=!sealed&&ratio>=1&&(key==='u'||key==='l'&&localHero().chain||key==='j'&&localHero().counter);
 buttons.push({id:key,cx:x,cy:y,r:r*1.08,x:x-r,y:y-r,w:2*r,h:2*r});
 c.save();c.translate(x,y);c.scale(r/70,r/70);
 if(downNow||hot)glow(0,0,117,col,downNow?.86:.45);
 if(downNow)c.scale(.91,.91);
 circle(0,0,68,'#030b18c2',downNow?white:'#edcb92',2.1);
 circle(0,0,61,lingrad(0,-62,0,62,col+(downNow?'df':hot?'90':'4e'),'#091320b0',col+'42'),col+'a1',1.5);
 if(ratio>0&&!sealed){
  c.beginPath();c.arc(0,0,64,-PI/2,-PI/2+TAU*clamp(ratio));c.strokeStyle=hot?white:col;c.lineWidth=hot?6:3.8;c.stroke()
 }
 if(sealed)sealSign(0,0,45,1);
 else{
  c.globalAlpha=ratio<1?.65:1;
  txt(title,0,badge?-9:0,title.length===1?62:41,downNow||hot?white:'#ffedce');
  if(badge)txt(badge,0,32,23,col,'center','bold')
 }
 c.restore()
}
function touchDeck(){
 let {w,h,tall}=view,mid=w/2;
 let scale=tall?Math.min(w/900*1.05,(h-1080)/400):clamp(Math.min(w/1700,h/870),1,1.18);
 let base=h-(tall?59*scale:12),right=w-(tall?0:13);
 const p=localHero(),skillMove=moveFor(p,nextSkill(p));
 drawStick(tall?w*.202:196*scale,base-164*scale,116*scale);
 let key=(id,x,y,r,...rest)=>battleKey(id,right-x*scale,base-y*scale,r*scale,...rest);
 key('j',159,108,87,p.counter?'反击':breakStun(p)||!p.broken&&p.rage?'禁攻':'攻',blue,breakStun(p)||!p.broken&&p.rage&&!p.counter?0:1);
 key('k',339,92,70,'防',gold,p.mustRelease?0:p.qi/100);
 key('l',252,263,72,'杀','#87c5ff',skillCost(p,skillMove)?p.qi/skillMove.cost:1,skillCost(p,skillMove)?String(skillMove.cost):"免费");
 key(' ',85,270,65,p.wet?'禁闪':'闪','#e4f9ff',p.wet?0:1-p.cd/.68);
 key('u',412,236,65,'绝','#ed9fff',p.sp/100,p.mech>0?Math.ceil(p.mech)+'s':p.sp>=100?'就绪':Math.floor(p.sp)+'%');
 let barY=tall?view.stageY+H+100:h-78;
 const tools=[[duel?'netinfo':'guide',duel?'延迟':'招式'],['music',soundtrack.enabled?'音乐':'乐关'],['mute',mute?'静音':'声音']];
 if(canFull())tools.push(['fullscreen',document.fullscreenElement?'缩小':'全屏']);
 tools.push(['pause',duel?'离开':'暂停']);
 const step=tall?268:125;
 for(let i=0;i<tools.length;i++)panel(mid+(i-(tools.length-1)/2)*step,barY,tall?1.93:1,()=>barButton(tools[i][0],0,0,tall?129:116,tools[i][1],tools[i][0]==='pause',tall?29:26));
 if(!tall){
  txt(p.seal?'封印中':skillMove.name+'   ·   '+moveFor(p,'ult').name,mid,h-153,26,paper);
 }else{
  let spare=base-355*scale-barY;
  if(spare>160){
   let y=barY+spare*.49;
   txt('杀气   '+skillMove.name+'     ·     绝技   '+moveFor(p,'ult').name,mid,y,53,paper);
   if(spare>372)txt('长按攻连击   ·   接杀变招   ·   迎击时按防弹反',mid,y+103,41,'#bbd0e1','center','normal')
  }
 }
}
function phoneGuide(hero,list){
 const s=Math.min(view.w/900,view.h/1400),top=(view.h-1380*s)/2;
 c.fillStyle='#060e1cf7';c.fillRect(0,0,view.w,view.h);
 panel((view.w-900*s)/2,top,s,()=>{
  trim(238,78,180,-1);trim(662,78,180);
  txt(roster[hero.role]+'   招式谱',450,78,53,paper);
  list.forEach(([a,b,d],i)=>{
   let y=166+117*i;
   txt(moveLabel(a),54,y,33,ivory,'left','bold');txt(b,846,y,41,gold,'right');
   txt(d,54,y+49,28,'#d8e3ed','left','normal');
   line(54,y+84,846,y+84,'#b3986a5b')
  });
  txt(hero.exe?'红心硬直 0.25 秒，爆炸伤害 285，可格挡或闪避':'松防每秒回 7 至 21 杀气，绝技可被打断',450,1225,27,paper,'center','normal');
  barButton('back',450,1310,365,'返回',true,37)
 })
}
function watchDeck(y,w,h){
 const space=h-y-H,scale=Math.min(1.92,w/810);
 if(space>585){
  const mid=y+H+Math.min(290,space*.34);
  for(const f of fighters){
   const x=w*(f.n?.74:.26);
   glow(x,mid,384,selectInk[f.n],.13,.5);
   c.save();c.fillStyle=selectInk[f.n];c.font='bold 54px Microsoft YaHei,sans-serif';
   c.textAlign='center';c.textBaseline='middle';c.fillText(room.name(f.n),x,mid-55,615);c.restore();
   txt(roster[f.role]+'   ·   '+f.hp+' / '+f.maxHp,x,mid+45,40,paper,'center','bold')
  }
  txt('战',w/2,mid,85,gold);
  if(space>925)txt(locations[arena]+'    ·    '+room.count()+' 人观战',w/2,mid+215,40,ivory,'center','normal')
  if(space>1240){
   const cols=Math.min(2,room.count());
   c.save();c.font='bold 40px Microsoft YaHei,sans-serif';c.textAlign='center';c.fillStyle='#bcd4ee';
   for(let i=0;i<room.count();i++)c.fillText(room.viewer(i),w/2+(i%cols-(cols-1)/2)*655,mid+341+Math.floor(i/2)*65,590);
   c.restore()
  }
 }
 const by=y+H+Math.max(80,Math.min(space-95,space*.74));
 panel(w/2,by,scale,()=>{
  barButton('music',-266,0,214,soundtrack.enabled?'关闭音乐':'开启音乐');
  barButton('shareWatch',0,0,246,'邀请观战',true);
  barButton('pause',266,0,214,'退出观战')
 })
}
function drawPhone(){
 if(overlay==='guide'&&view.tall){menu();return}
 mobileBack();
 let choose=overlay==='choose'||overlay==='guide'&&previous==='choose',tall=view.tall,w=view.w,h=view.h;
 let stageY=view.stageY=tall?Math.max(0,(h-1700)*.31):(h-H)/2;
 if(choose)mobileSelect();
 else{
  if(tall&&stageY>153)gameTitle(w/2,stageY*.46,Math.min(2,stageY/168));
  panel((w-W)*.5,stageY,1,()=>{
   c.save();c.beginPath();c.rect(0,0,W,H);c.clip();scene();hud();c.restore()
  });
  if(tall&&stageY>320)txt(duel?.watching?'好友观战':roster[player.role]+'      对      '+roster[enemy.role],w/2,stageY-63,47,paper,'center','bold');
  if(tall&&duel?.watching)watchDeck(stageY,w,h);
  if(state==='play'&&!overlay&&!duel?.watching)touchDeck()
 }
 if(overlay==='guide'||overlay==='pause'||state==='result'&&!overlay&&!duel){
  buttons=[];c.fillStyle='#000611ab';c.fillRect(0,0,w,h);
  let s=overlay==='guide'?Math.min(w/985,h/764):Math.min(w/804,h/588);
  panel(w/2-800*s,h/2-450*s,s,menu);
  for(let b of buttons){b.y-=7*s;b.h+=14*s}
 }
}

function modeBadge(f){
 const r=f.rage||f.mech,col=f.rage?'#ff5440':'#4feaff',x=f.n?1294:306;
 c.save();c.translate(x,182);
 path('M-127 0 L-114 -18 H127 L116 18 H-127Z','#070d19eb',col,1.3);
 line(-121,18,-121+234*r/(f.rage?10:25),18,col,4);
 txt((f.rage?'狂暴 · 前两段免费':'机甲 · 绝技锁定')+'  '+r.toFixed(1)+' s',0,-1,20,white,'center','bold');
 c.restore()
}
function drawOrb(p){
 let r=p.r;c.save();c.translate(p.x,p.y-139+Math.sin(p.t*8)*6);c.scale(p.dir,1);
 glow(0,0,r*3.1,'#17ff9a',.58);
 for(let i=0;i<11;i++){
  const q=1-i/11;circle(-i*11,Math.sin(i+p.t*9)*9,r*q*.84,'#6cffa23a')
 }
 c.rotate(p.t*4);circle(0,0,r,null,'#c4fff6',2);
 circle(0,0,r*.78,lingrad(0,-r,0,r,'#4ff7aa','#f9ffc6','#22ffc9'),'#afffff',3);
 for(let i=0;i<4;i++){c.rotate(PI/2);diamond(r+6,0,4,'#ffffb6')}
 star(0,0,r*1.9,white);c.restore()
}
function glyphWheel(x,y,r,col,slant=1){
 c.save();c.translate(x,y);c.scale(slant,1);c.rotate(clock*.81);
 circle(0,0,r,'#072a4a50',col,3);circle(0,0,r*.925,null,col,1.5);
 circle(0,0,.67*r,null,col,2);circle(0,0,.4*r,null,col,1.6);
 for(let i=0;i<12;i++){
  c.rotate(PI/6);diamond(r*.81,0,5,col);line(r*.93,0,r,0,white,2);
  if(i%2===0)line(r*.82,0,-r*.41,r*.71,col,2)
 }
 c.restore()
}
function circleGuard(f,s){
 const x=f.x+f.dir*107*s,y=f.y-132*s;
 glow(x,y,132*s,'#54ffb6',f.perfect?.95:.55,1.4);
 glyphWheel(x,y,145*s,f.perfect||f.glint?white:'#a4ffcf',.44);
 star(x,y,81+f.glint*118,white)
}
function aura12(f,p,s){
 if(f.rage&&f.hp){
  let k=.66+.12*Math.sin(clock*22);
  glow(f.x,f.y-113,204,'#ff1300',k,1.15);
  c.save();c.translate(f.x,f.y);c.scale(f.dir,1);
  for(let i=0;i<21;i++){
   let b=(i*.671+clock*1.2)%1,x=96*Math.sin(23*i+b*2);
   c.globalAlpha=1-b;line(x,-224*b,x+6,-224*b-27,'#ff4324',3+i%5)
  }
  c.restore()
 }
 if(f.move?.m.type==='morph'&&!f.mech){
  let q=clamp(f.move.t/f.move.wind);
  glyphWheel(f.x,f.y-128,196*q,'#77eaff');glow(f.x,f.y-128,195,'#228bff',q,1.48)
 }
 if(f.mech&&f.hp)glow(f.x,f.y-176,201,'#1489ff',.24,1.47)
}
function stormField(f){
 const a=f.move,t=a.t-a.wind;
 c.save();c.globalAlpha=clamp(a.t/.25)*clamp((a.finish-a.t)/.27);
 let L=stormX(a,0),R=stormX(a,5),span=R-L;
 for(let i=0;i<6;i++){
  let x=stormX(a,i),v=a.m.times[i]-t;
  if(v>0){circle(x,a.ys,132,'#5c57ff24','#bfbaff9c',2,43);circle(x,a.ys,126*clamp(1-v),null,'#b3efff',3,39*clamp(1-v))}
 }
 let head=clamp((t+.05)/.935);
 for(let i=0;i<84;i++){
  let u=(i*37%84)/83,x=L+span*u+30*Math.sin(31*i+clock*2),y=193+Math.sin(i*4+clock*1.8)*32;
  const r=113+27*Math.cos(i*9+clock*3),lit=Math.abs(head-u)<.105;
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3?'#11152c':'#242943');
  g.addColorStop(.48,lit?'#505885d0':'#1c2747ed');g.addColorStop(.73,lit?'#899af490':'#4c608d8e');g.addColorStop(1,'#283b8100');
  c.save();c.translate(x,y);c.scale(1,.64);c.translate(-x,-y);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
 }
 glow(L+head*span,230,241,'#5b54ff',.76,.48);
 for(let i=0;i<72;i++){
  const x=L+span*((i*37%73)/73),y=249+(i*277+clock*881)%(a.ys-250);
  line(x,y,x-7,y+34,'#d4e7ff57',1.55)
 }
 c.restore()
}
function fx12(e,p,q){
 let col=e.color;
 if(e.k==='armorDrive'||e.k==='armorImpact'){
  const k=e.level,impact=e.k==='armorImpact',size=[0,.76,.91,1.24][k];
  c.save();c.scale(e.dir,1);c.globalCompositeOperation='lighter';c.globalAlpha=q;
  if(!impact){
   c.rotate([0,.055,-.19,.14][k]);
   const reach=e.reach*ease(p*2.4);
   glow(reach,0,95*size,'#008cff',.63);
   for(let j=-3;j<=3;j++){
    let y=j*11*size*q;
    line(-42+reach*p,y*.3,reach-8*Math.abs(j),y,j%2?'#19a2fa':'#adffff',(6-Math.abs(j))*size*q)
   }
   for(let j=0;j<3;j++){
    c.save();c.translate(reach*(1-j*.27),0);c.scale(.32,1);
    circle(0,0,(43+55*p-j*9)*size,null,j===0?white:col,5*q);c.restore()
   }
  }else{
   c.scale(size,size);glow(0,0,157*q,'#0facff',.84);
   star(0,0,156*q,white);
   for(let j=0;j<16;j++){
    const a=j*TAU/16+.09*k,r=(48+ease(p)*111)*(j%2?.64:1);
    const dx=Math.cos(a),dy=Math.sin(a)*.82;
    line(dx*r*p,dy*r*p,dx*r,dy*r,j%3?col:'#ffb132',q*6)
   }
   c.scale(.57,1);circle(0,0,24+ease(p)*123,null,'#bcfcff',9*q);
   if(k===3)circle(0,0,12+ease(p)*169,null,'#219bff',5*q)
  }
  c.restore()
 }else if(e.k==='assemble'){
  c.globalAlpha=q;
  for(let i=-5;i<=5;i++){let x=i*29;line(x,0,x,-(440+80*Math.sin(i+3))*(.5+p),col,4+6*q)}
  circle(0,-395*p,206*q,null,white,6,33*q)
 }else if(e.k==='cannon'){
  c.scale(e.dir,e.wide);c.globalAlpha=q;
  let h=19*q+7;
  c.fillStyle=lingrad(0,-66,0,66,'#0378ff00','#2bb7ff','#b9ffff','#37a6ff','#0378ff00');
  c.fillRect(0,-66,1620,132);
  line(0,0,1600,0,'#faffff',h);glow(26,0,148,col,.92);star(18,0,218,white);
  for(let i=0;i<7;i++){let x=(i*232+p*530)%1590;circle(x,0,13,null,'#b0f8ff',3,40+18*q)}
 }else if(e.k==='lightBlade'){
  c.scale(e.dir,e.flip?-1:1);c.globalAlpha=clamp(q*2.5);
  c.rotate(-1.37+2.65*ease(p));c.shadowColor=col;c.shadowBlur=22;
  c.beginPath();c.arc(0,0,248,-1.64,0);c.arc(0,0,217,0,-1.64,true);c.fillStyle=col+'88';c.fill();
  line(32,0,275,0,col,19);line(37,0,273,0,white,7);
  star(266,0,88,white)
 }else if(e.k==='thunder'){
  c.globalAlpha=clamp(q*1.52);glow(0,-32,214,col,.9,.45);
  const h=e.y-214;
  let seed=379+e.seed*17+Math.floor(p*6)*61;
  function jitter(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296-.5}
  function bolt(x,y,X,Y,r,d){
   if(!d){c.lineTo(X,Y);return}
   const a=(x+X)/2+jitter()*r,b=(y+Y)/2+jitter()*r*.24;
   bolt(x,y,a,b,r*.51,d-1);bolt(a,b,X,Y,r*.51,d-1)
  }
  c.lineJoin='round';c.shadowBlur=19;c.shadowColor='#4959ff';
  c.beginPath();c.moveTo(0,0);
  let x=0,y=0,forks=[];
  for(let j=1;j<=5;j++){
   let a=jitter()*119,b=-h*j/5;bolt(x,y,a,b,58,3);x=a;y=b;forks.push([x,y])
  }
  c.strokeStyle='#719dff';c.lineWidth=15*q+3;c.stroke();c.strokeStyle='#fff';c.lineWidth=8*q+1;c.stroke();
  c.beginPath();
  for(let [a,b] of forks){c.moveTo(a,b);bolt(a,b,a+jitter()*241,b+64+jitter()*58,49,3)}
  c.strokeStyle='#e6f5ff';c.lineWidth=2*q+1;c.stroke()
  star(0,-8,226,white)
 }else return false;
 return true
}

// One wire frame = two existing combat ticks. Inputs carry held buttons,
// a one-shot command, and signed 8-bit axes. Never repeat a predicted press.
const netKeys='wasdjklu ', delayFrames=2;
function inputDelay(rtt,jitter){
 // Limit added latency to 100 ms, and change it only between rounds.
 return clamp(Math.ceil((rtt+2*jitter)/90),delayFrames,6)
}
function readLocal(d){
 let bits=0;
 for(let i=0;i<netKeys.length;i++)if(keys.has(netKeys[i]))bits|=1<<i;
 const value=bits|(d.press<<9)|((Math.round(axisX*127)&255)<<12)|((Math.round(axisY*127)&255)<<20);
 d.press=0;
 return value
}
function dualControl(dt){
 for(const f of fighters){
  const p=f.input;
  command=p.cmd;lastInput=p.time;
  control(dt,f,p.held,p.x,p.y);
  p.cmd=command;command=null
 }
}
function applyBits(f,value){
 const p=f.input;
 p.bits=value&511;p.x=(value<<12>>24)/127;p.y=(value<<4>>24)/127;
 p.held.clear();
 for(let i=0;i<netKeys.length;i++)if(p.bits&(1<<i))p.held.add(netKeys[i]);
 const key='jklu '[(value>>9&7)-1];
 if(key&&state==='play'){p.cmd={key,left:key==='j'?.225:.26};p.time=clock}
}
function capture(){
 // Clone the graph once so each missile keeps its owner and action identity.
 // Particle records only advance their own age. Keep their static data out
 // of the expensive deep clone when recovering several frames at a time.
 return {...structuredClone({fighters,missiles}),clock,elapsed,freeze,slow,zoom,shake,flash,flashColor,
  state,win,fin,notice,noticeT,fx:fx.map(copyVisual),dust:dust.map(copyVisual),ghosts:ghosts.map(copyVisual)}
}
function copyVisual(e){return {...e}}
function restore(s){
 ({fighters,missiles,clock,elapsed,freeze,slow,zoom,shake,flash,flashColor,
  state,win,fin,notice,noticeT,fx,dust,ghosts}=s);
 [player,enemy]=fighters
}
function checksum(){
 // Compare gameplay only. Particles, audio, button labels and local hints may differ.
 const data=JSON.stringify([fighters,missiles,state,elapsed,freeze,slow,win,fin],(k,v)=>
  typeof v==='number'?Math.round(v*1e5):v);
 let h=2166136261;
 for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619);
 return h>>>0
}
function simulatePair(frame,left,right){
 if(frame<90)return;
 applyBits(player,left);applyBits(enemy,right);
 tick(1/120);tick(1/120)
}
class Rollback {
 constructor(side,send,delay=delayFrames){
  this.delay=delay;this.limit=12;this.highest=this.received=delay-1;
  this.lead=0;this.rate=1;this.waits=0;this.waitStart=0;this.recovered=0;
  this.side=side;this.send=send;this.frame=0;this.history=new Map();
  this.press=0;this.rollbacks=0;this.stalled=false;this.checks=new Map();this.remoteChecks=new Map();
  this.verified=-1;this.final=-1;this.dirty=Infinity;this.confirmed=-1;
  for(let n=0;n<delay;n++)this.history.set(n,{local:0,remote:0});
  for(const f of fighters)f.input={cmd:null,time:0,held:new Set(),bits:0,x:0,y:0}
 }
 slot(n){
  if(!this.history.has(n))this.history.set(n,{});
  return this.history.get(n)
 }
 tune(rtt,jitter){
  const target=clamp(Math.ceil(.03*rtt+.06*jitter)+8-this.delay,10,24);
  this.limit=Math.max(target,this.limit-1)
 }
 bundle(end,ack,values){
  if(!Number.isSafeInteger(end)||!Number.isInteger(ack)||!values.length||values.length>12||
     end>this.frame+60||end-values.length+1<this.delay)throw Error('输入包异常');
  if(end<=this.received)return;
  if(end>this.highest&&end>90&&ack<=this.frame+this.delay){
   // Compare both players' observed frame gaps. This cancels symmetric
   // transit time and limits clock drift without skipping simulation ticks.
   const lead=(this.frame+this.delay-end-(end-1-ack))/2;
   this.lead+=.075*(clamp(lead,-15,15)-this.lead);
   this.rate=1-clamp(Math.sign(this.lead)*Math.max(0,Math.abs(this.lead)-2)*.012,-.065,.035)
  }
  for(let i=0;i<values.length;i++){
   const n=end-values.length+1+i;
   if(n<end&&n>this.received&&this.history.get(n)?.remote===undefined)this.recovered++;
   this.input(n,values[i])
  }
 }
 input(n,value){
  if(!Number.isSafeInteger(n)||n<0||n>this.frame+60||!Number.isInteger(value)||value<0||value>=2**28||(value>>9&7)>5)throw Error('输入帧异常');
  if(n<=this.received)return;
  const row=this.slot(n);
  if(row.remote!==undefined)return;
  row.remote=value;this.highest=Math.max(this.highest,n);
  while(this.history.get(this.received+1)?.remote!==undefined)this.received++;
  if(n<this.frame&&value!==row.used)this.dirty=Math.min(this.dirty,n)
 }
 simulate(){
  const n=this.frame,row=this.slot(n);
  if(row.remote===undefined)row.before=capture();
  row.used=row.remote??(this.slot(n-1).used&~(7<<9));
  if(this.side)simulatePair(n,row.used,row.local);else simulatePair(n,row.local,row.used);
  delete row.check;
  if(n%120===119||state==='result')row.check=checksum();
  this.frame++
 }
 verify(n){
  if(!this.checks.has(n)||!this.remoteChecks.has(n))return;
  if(this.checks.get(n)!==this.remoteChecks.get(n))throw Error('双方战况不同步，请刷新后重新建房');
  this.verified=n;this.checks.delete(n);this.remoteChecks.delete(n)
 }
 compare(n,h){
  if(!Number.isSafeInteger(n)||n<=this.verified||n>this.frame+60||!Number.isInteger(h))throw Error('校验帧异常');
  this.remoteChecks.set(n,h);this.verify(n)
 }
 step(){
  if(this.dirty<this.frame){
   const end=this.frame;
   this.frame=this.dirty;this.dirty=Infinity;this.rollbacks++;
   restore(this.slot(this.frame).before);
   replaying=true;
   try{while(this.frame<end)this.simulate()}finally{replaying=false}
  }
  while(this.confirmed<Math.min(this.frame-1,this.received)){
   const i=++this.confirmed,r=this.slot(i);
   if(r.check!==undefined){
    this.checks.set(i,r.check);this.send('check',i,r.check);this.verify(i)
   }
   this.onConfirmed?.(i,r);
   delete r.before;this.history.delete(i-1)
  }
  this.afterConfirm?.();
  if(state==='result'){if(this.confirmed===this.frame-1)this.final=this.frame-1;return false}
  const n=this.frame;
  if(n>this.received+this.limit&&this.limit<24)this.limit=Math.min(24,this.limit+3);
  const waiting=n>this.received+this.limit;
  if(waiting&&!this.stalled){this.waitStart=performance.now();this.waits++}
  this.stalled=waiting;
  if(this.stalled)return false;
  const target=n+this.delay,row=this.slot(target);
  row.local=target<90?0:readLocal(this);
  if(target<90)this.press=0;
  this.send('input',target,row.local);
  this.simulate();
  return true
 }
}

// Keep PeerJS's ordered channel for room control, checks and loss recovery.
// Both peers open the same negotiated SCTP stream on the existing connection.
// No additional ICE exchange or signalling server is needed.
class FightTransport{
 constructor(conn,receive){
  this.recent=[];this.backup=[];this.end=-1;this.proven=false;this.route='检测中';
  this.rtt=0;this.jitter=0;this.samples=0;this.lastFast=0;
  this.pc=conn.peerConnection;
  this.diagnose();
  try{
   const ch=this.ch=this.pc.createDataChannel('maddogs-input',{negotiated:true,id:42,ordered:false,maxRetransmits:0});
   ch.binaryType='arraybuffer';
   ch.onopen=()=>this.probe();
   ch.onmessage=e=>{
    if(!(e.data instanceof ArrayBuffer)||e.data.byteLength%4||e.data.byteLength>44)return;
    const packet=new Uint32Array(e.data);
    if(!packet.length)return;
    this.lastFast=performance.now();
    if(!this.proven){this.proven=true;this.probe()}
    if(packet.length>=4)receive(packet[0],packet[1],packet[2],packet.subarray(3))
   };
   ch.onerror=()=>{this.proven=false}
  }catch{this.ch=null}
 }
 probe(){
  if(this.ch?.readyState==='open')try{this.ch.send(new Uint32Array([0]))}catch{}
 }
 get fast(){return this.ch?.readyState==='open'&&this.proven}
 async diagnose(){
  try{
   const stats=await this.pc.getStats();
   let pair;
   stats.forEach(s=>{if(s.type==='transport'&&s.selectedCandidatePairId)pair=stats.get(s.selectedCandidatePairId)});
   if(!pair)stats.forEach(s=>{if(s.type==='candidate-pair'&&s.state==='succeeded'&&s.nominated)pair=s});
   if(!pair)return;
   const local=stats.get(pair.localCandidateId),remote=stats.get(pair.remoteCandidateId);
   if(local&&remote)this.route=[local,remote].some(c=>c.candidateType==='relay')?'中继':'直连'
  }catch{this.route='未知线路'}
 }
 sample(ms){
  if(!Number.isFinite(ms)||ms<0||ms>5000)return;
  this.jitter=this.samples?.75*this.jitter+.25*Math.abs(ms-this.rtt):0;
  this.rtt=this.samples?.75*this.rtt+.25*ms:ms;
  this.samples++;
  if(!this.proven)this.probe()
 }
 begin(){
  this.recent=[];this.backup=[];this.end=-1;this.lastFast=performance.now()
 }
 transmit(round,n,bits,d,send){
  this.end=n;this.backup.push(bits);
  this.recent.push(bits);if(this.recent.length>8)this.recent.shift();
  let ok=false;
  if(this.ch?.readyState==='open'&&this.ch.bufferedAmount<4096){
   try{
    const frame=new Uint32Array(3+this.recent.length);
    frame[0]=round;frame[1]=n;frame[2]=d.highest;frame.set(this.recent,3);
    this.ch.send(frame);ok=this.proven&&performance.now()-this.lastFast<650
   }catch{this.proven=false}
  }
  // Every frame also travels exactly once on the reliable stream. It can
  // arrive late without delaying a newer packet on the fast stream.
  if(!ok||this.backup.length>=6)this.flush(d,send)
 }
 flush(d,send){
  if(!this.backup.length)return;
  send('inputs',this.end,d.highest,this.backup);
  this.backup=[]
 }
 close(){
  if(this.ch){
   this.ch.onopen=this.ch.onmessage=this.ch.onerror=null;
   try{this.ch.close()}catch{}
  }
 }
}

// Spectators never run prediction or submit controls. A join starts at the
// first frame after the last confirmed tick, before any predicted inputs.
const watchDelay=18,watchLimit=8;
function watchSnapshot(d){
 const next=d.confirmed+1;
 const snap=next===d.frame?capture():structuredClone(d.history.get(next).before);
 // JSON loses object identity. Preserve shared projectile actions, including
 // attacks that have ended while a projectile is still crossing the stage.
 const actions=snap.fighters.map(f=>f.move);
 for(const shot of snap.missiles){
  let index=actions.indexOf(shot.action);
  if(index<0)index=actions.push(shot.action)-1;
  shot.owner=shot.owner.n;shot.action=index
 }
 snap.dust=[];snap.notice='';snap.noticeT=0;
 return [next,snap,actions.slice(2)]
}
function restoreWatch([next,snap,extra]){
 if(!Number.isSafeInteger(next)||next<0||snap.fighters?.length!==2||!Array.isArray(extra)||
    !Array.isArray(snap.missiles)||snap.missiles.length>256||
    !['play','finish','result'].includes(snap.state))throw Error('观战快照不完整');
 const actions=snap.fighters.map((f,i)=>{
  if(f.n!==i||f.role!==picks[i])throw Error('观战角色与房间不符');
  f.input.held=new Set();
  return f.move
 }).concat(extra);
 for(const shot of snap.missiles){
  shot.owner=snap.fighters[shot.owner];shot.action=actions[shot.action];
  if(!shot.owner||!shot.action?.m)throw Error('观战数据无效')
 }
 restore(snap);
 return next
}
class WatchPlayback{
 constructor(snapshot){
  this.watching=true;this.side=0;this.frame=restoreWatch(snapshot);
  this.queue=[];this.verified=-1;this.stalled=true;this.ending=null;this.syncing=false
 }
 append(n,rows){
  if(this.syncing)return;
  if(n!==this.frame+this.queue.length||this.queue.length>240)return this.resync();
  if(!Array.isArray(rows)||rows.length>12)throw Error('观战帧异常');
  for(const row of rows){
   if(!Array.isArray(row)||row.length!==3||!row.slice(0,2).every(v=>Number.isInteger(v)&&v>=0&&v<2**28))throw Error('观战输入异常');
   this.queue.push(row)
  }
 }
 resync(){
  if(!this.syncing){this.syncing=this.stalled=true;this.queue=[];room.requestSync()}
 }
 advance(){
  if(this.syncing||this.stalled&&!this.ending&&this.queue.length<watchDelay){bank=0;return}
  this.stalled=false;
  // Bound the catch-up cost after a short pause. A hidden tab resyncs instead.
  let extra=Math.min(5,Math.max(0,this.queue.length-watchDelay-5));
  while(this.queue.length&&(bank>=1/60||extra>0)){
   if(extra>0)extra--;else bank-=1/60;
   const [left,right,hash]=this.queue.shift();
   simulatePair(this.frame,left,right);
   if(hash!=null){
    if(checksum()!==hash){this.resync();return}
    this.verified=this.frame
   }
   this.frame++
  }
  if(!this.queue.length){this.stalled=true;bank=0}
 }
}

// The host owns admission and the roster. Only the second combatant can send inputs.
const room=(()=>{
 const $=id=>document.getElementById(id),box=$('room'),alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
 const web=/^https?:$/.test(location.protocol),saveKey='madDogs.displayId';
 const validCode=s=>typeof s==='string'&&s.length===8&&[...s].every(k=>alphabet.includes(k));
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>alphabet[v%alphabet.length]).join('');
 const peerId=s=>'maddogs-duel-'+s;
 const clean=s=>typeof s==='string'?s.normalize('NFKC').trim().replace(/ +/g,' '):'';
 const validName=s=>typeof s==='string'&&s===clean(s)&&/^[\p{L}\p{N} _.-]{1,12}$/u.test(s);
 const validRole=n=>Number.isInteger(n)&&!!roster[n],validMap=n=>Number.isInteger(n)&&!!locations[n];
 const note=t=>$('noticeRoom').textContent=t;
 const audience=new Map(),pending=new Set(),lastSync=new Map(),syncQueue=new Set();
 let peer=null,link=null,side=0,code='',round=0,connected=false,ready,roles,map,lastSeen,sessionTimer,
     ping=null,previousMode,original,result='',progressAt,me='',names=['',''],viewers=[],batch=[],batchStart=0;
 let wire=null,probeTimer=0;
 function resetWire(){
  clearTimeout(probeTimer);wire?.close();wire=null
 }
 function setupWire(){
  resetWire();
  const conn=link;
  wire=new FightTransport(conn,(r,n,ack,values)=>{
   if(link!==conn||!duel||duel.watching||r!==round)return;
   try{duel.bundle(n,ack,values);lastSeen=performance.now()}
   catch(e){lost(conn,e.message);conn.close()}
  });
  send('ping',performance.now());
  probeTimer=setTimeout(()=>{if(conn===link)send('ping',performance.now())},250)
 }
 function sendBattle(type,n,value){
  if(type==='input')wire.transmit(round,n,value,duel,send);
  else send(type,n,value)
 }
 function networkLabel(){
  return wire?wire.route+' · '+(ping??'–')+' ms · 抖动 '+Math.round(wire.jitter)+' ms':'房主选场'
 }
 let saved='';
 try{saved=localStorage.getItem(saveKey)}catch{}
 $('playerID').value=validName(saved)?saved:'玩家'+token().slice(0,4);
 function remember(){
  const s=clean($('playerID').value);
  if(!validName(s)){note('ID 请用 1 至 12 个汉字、字母、数字、空格或 _ . -');$('playerID').focus();return false}
  me=$('playerID').value=s;
  try{localStorage.setItem(saveKey,s)}catch{}
  return true
 }
 $('playerID').onchange=remember;
 function page(name,title,msg=''){
  for(const k of ['entry','lobby','leaveBox'])$(k).hidden=name!==k;
  $('roomTitle').textContent=title;
  $('backRoom').textContent=name==='leaveBox'?'返回 ×':peer?'离开 ×':'返回 ×';
  note(msg);
  if(!box.open)box.showModal();
  box.scrollTop=0
 }
 function show(message='ID 只在当前浏览器保存，房间内不能重名。'){
  if(peer||duel)return;
  clearControls();page('entry','好友联机',message)
 }
 function invite(){
  const args=new URLSearchParams(location.hash.slice(1)),value=args.get('room')?.toUpperCase();
  if(!validCode(value))return;
  $('joinCode').value=value;
  const watch=args.get('watch')==='1';
  show(watch?'收到观战邀请，确认 ID 后点击「加入观战」。':'收到对战邀请，确认 ID 后点击「加入对战」。');
  $(watch?'watchRoom':'joinRoom').focus()
 }
 function closeMatch(){
  if(!duel)return;
  duel=null;syncQueue.clear();bank=0;last=0;mode=previousMode;arena=preferred;picks.splice(0,2,...original);
  reset();clearControls();openSelect();fromMenu=''
 }
 function stop(reason=''){
  clearInterval(sessionTimer);resetWire();
  const p=peer;peer=null;link=null;connected=false;ping=null;batch=[];
  audience.clear();pending.clear();lastSync.clear();viewers=[];
  p?.destroy();closeMatch();box.close();clearControls();
  if(location.hash.startsWith('#room='))try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
  if(reason)show(reason)
 }
 function write(conn,msg){
  if(!conn?.open)return;
  try{conn.send(msg)}catch{conn.close()}
 }
 function send(type,...args){write(link,[type,round,...args])}
 function cast(type,...args){
  for(const conn of audience.keys())write(conn,[type,round,...args])
 }
 function memberList(){
  $('watchCount').textContent='观战席  '+viewers.length+' / '+watchLimit;
  $('watchNames').textContent=viewers.length?viewers.map(s=>s===me?s+'（你）':s).join('  ·  '):'暂无观众'
 }
 function display(){
  if(duel)return;
  $('stageNote').textContent=networkLabel();
  const watching=side===2,mineReady=ready[side];
  $('roomId').textContent=code;
  $('copyRoom').textContent=web?'邀请对战':'复制房间码';
  $('copyWatch').hidden=!web;
  $('copyRoom').hidden=web&&connected;
  $('copyWatch').disabled=viewers.length>=watchLimit;
  $('stageRoom').textContent=locations[map]+(side||mineReady?'':'　›');
  $('stageRoom').disabled=!!side||mineReady;
  $('faces').hidden=$('readyRoom').hidden=watching;
  $('readyRoom').disabled=!connected||mineReady;
  $('readyRoom').textContent=mineReady?'已准备，等待好友':!connected?'等待对手加入':result?'准备再战':'准备开战';
  for(let n=0;n<2;n++){
   const el=$(n?'rightSide':'leftSide');
   el.replaceChildren();
   const tag=document.createElement('small'),name=document.createElement('b'),role=document.createElement('strong');
   tag.textContent=(n?'2P':'1P · 房主')+(side===n?' · 你':'')+(ready[n]?'  ✓ 已准备':'');
   name.textContent=names[n]||'等待加入';
   role.textContent=names[n]?roster[roles[n]]:'—';
   el.append(tag,name,role)
  }
  memberList();
  box.style.setProperty('--team',selectInk[side]||gold);
  for(const [i,b] of [...$('faces').children].entries()){
   b.disabled=watching||mineReady||!available(i);b.setAttribute('aria-pressed',roles[side]===i)
  }
  note((result?result+'\n':'')+(watching?'你在观战席，开战后自动进入画面。':!connected?
    (web?'将对战或观战链接发给好友。':'好友可用房间码选择对战或观战。'):
    (mineReady?'双方准备后自动开始。':'选择你的角色，准备后锁定。')+(!aiUnlocked?' AI 需通关战役解锁。':'')))
 }
 function table(){return {names,roles,ready,map,viewers}}
 function update(){
  if(side===0){
   viewers=Array.from(audience.values());
   send('members',viewers);
   cast('table',table())
  }
  if(!duel&&!$('lobby').hidden)display()
 }
 function setTable(t){
  if(!Array.isArray(t.names)||t.names.length!==2||!validName(t.names[0])||t.names[1]&&!validName(t.names[1])||
    !Array.isArray(t.roles)||t.roles.length!==2||!t.roles.every(validRole)||!validMap(t.map)||
    !Array.isArray(t.ready)||t.ready.length!==2||!Array.isArray(t.viewers)||t.viewers.length>watchLimit||!t.viewers.every(validName))throw Error('房间信息无效');
  ({names,roles,ready,map,viewers}=t);connected=!!names[1]
 }
 function makeFaces(){
  if($('faces').children.length)return;
  roster.forEach((name,i)=>{
   const b=document.createElement('button'),img=document.createElement('canvas');
   img.width=img.height=100;
   const [u,v]=atlas[2*i][0],[dx,dy,w]=portraits[i];
   img.getContext('2d').drawImage(assets[2*i+1],u+dx,v+dy,w,w,0,0,100,100);
   b.append(img,available(i)?name:'未解锁');
   b.onclick=()=>{if(side===2||ready[side])return;roles[side]=i;if(connected)send('pick',i);update();sfx('ui')};
   $('faces').append(b)
  })
 }
 function flush(){
  if(batch.length)cast('frames',batchStart,batch);
  batch=[]
 }
 function confirmed(i,row){
  if(!audience.size)return;
  if(!batch.length)batchStart=i;
  batch.push([row.local,row.remote,row.check??null]);
  if(batch.length>=3)flush()
 }
 function sync(conn){
  if(!duel||side!==0||!audience.has(conn))return;
  syncQueue.add(conn)
 }
 function syncWaiting(){
  if(!syncQueue.size)return;
  flush();
  const packet=['watch',round,table(),watchSnapshot(duel)];
  for(const conn of syncQueue)write(conn,packet);
  syncQueue.clear()
 }
 function launch(snapshot,delay=2,rtt=0){
  if(duel)return;
  box.close();clearControls();result='';batch=[];
  previousMode=mode;original=picks.slice();mode=5;arena=map;run=null;
  picks.splice(0,2,...roles);reset();win=false;clock=0;lastInput=0;wake();
  bank=0;last=0;progressAt=performance.now();
  duel=side===2?new WatchPlayback(snapshot):new Rollback(side,sendBattle,delay);
  if(!duel.watching){
   wire.begin();duel.tune(rtt,wire.jitter);
   // Compensate the host's head start while the start packet is in flight.
   duel.startAt=progressAt+(side?0:Math.min(500,rtt/2))
  }
  if(side===0){
   duel.onConfirmed=confirmed;duel.afterConfirm=syncWaiting;
   if(audience.size)cast('watch',table(),watchSnapshot(duel))
  }
 }
 function startIfReady(force=false){
  if(side||duel||!connected||!ready.every(Boolean))return;
  if(!force&&!wire.samples){
   const session=wire,game=round;
   setTimeout(()=>{if(wire===session&&round===game)startIfReady(true)},1350);
   return
  }
  const rtt=Math.round(wire.rtt||ping||100),delay=inputDelay(rtt,wire.jitter);
  send('go',...roles,map,[delay,rtt]);launch(null,delay,rtt)
 }
 function finish(){
  const victory=win===!side;
  if(side===0){flush();cast('end',Number(!win),timeText())}
  result=(victory?'胜利':'惜败')+'　·　'+timeText()+'　·　最高连击 '+localHero().best;
  closeMatch();round++;ready=[false,false];
  page('lobby',victory?'胜 利':'惜 败');update()
 }
 function endWatch(){
  const [winner,duration]=duel.ending;
  result=names[winner]+' 获胜　·　'+duration;
  const next=duel.nextTable;
  closeMatch();round++;ready=[false,false];
  if(next){round=next[0];setTable(next[1])}
  page('lobby','观战结束');display()
 }
 function advance(){
  try{
   const d=duel;
   if(d.watching){
    d.advance();
    if(d.ending&&!d.queue.length)endWatch();
    return
   }
   if(performance.now()<d.startAt){bank=0;return}
   while(bank>=1/60){
    if(!d.step()){wire.flush(d,send);bank=0;break}
    bank-=1/60;progressAt=performance.now()
   }
   if(d.final>=0&&d.verified===d.final)finish()
  }catch(e){console.error(e);stop(e.message)}
 }
 function receiveWatch(type,r,a,b){
  if(r<round)return;
  if(type==='table'){
   if(duel&&r>round){
    if(duel.ending){duel.nextTable=[r,a];return}
    closeMatch()
   }
   round=r;setTable(a);
   if(!duel){if($('lobby').hidden)page('lobby','好友观战');display()}
  }else if(type==='watch'){
   closeMatch();round=r;setTable(a);launch(b)
  }else if(type==='frames'&&duel&&r===round)duel.append(a,b);
  else if(type==='end'&&duel&&r===round){
   duel.ending=[a,b];duel.stalled=false
  }else if(type==='abort'){
   closeMatch();round=r;result='对手已离开，本局中止。';page('lobby','好友观战')
  }
 }
 function receive(packet){
  if(!Array.isArray(packet)||packet.length>6)throw Error('消息格式不符');
  const [type,r,a,b,c,settings]=packet,other=1-side;
  if(side&&type==='reject')return stop(String(a).slice(0,100));
  if(type==='ping'){if(Number.isFinite(a))send('pong',a);return}
  if(type==='pong'){
   if(Number.isFinite(a))ping=clamp(Math.round(performance.now()-a),0,9999);
   if(wire&&ping!==null){
    wire.sample(ping);
    if(duel)duel.tune(wire.rtt,wire.jitter);
    else{
     $('stageNote').textContent=networkLabel();
     startIfReady()
    }
   }
   return
  }
  if(type==='bye')return lost(link);
  if(side&&type==='welcome'&&$('lobby').hidden&&!duel){
   if(a!==netVersion)throw Error('游戏版本不同，请双方刷新至同一版本。');
   round=r;setTable(b);if(side===1)setupWire();page('lobby',side===2?'好友观战':'好友对战');display();return
  }
  if(side===2)return receiveWatch(type,r,a,b);
  if(!connected)throw Error('握手失败，请重新连接。');
  if(side===1&&type==='members'){
   if(Array.isArray(a)&&a.length<=watchLimit&&a.every(validName)){viewers=a;update()}
   return
  }
  if(r<round)return;
  if(r===round+1&&duel&&state==='result'&&duel.verified===duel.frame-1)finish();
  if(r!==round)throw Error('局数不同步，请重新建房。');
  if(type==='inputs'&&duel&&Array.isArray(c))return duel.bundle(a,b,c);
  if(type==='check'&&duel)return duel.compare(a,b);
  if(duel)throw Error('对战状态异常，请重新连接。');
  if(type==='pick'&&!ready[other]&&validRole(a))roles[other]=a;
  else if(type==='map'&&side&&!ready[other]&&validMap(a))map=a;
  else if(type==='ready'&&!ready[other])ready[other]=true;
  else if(type==='go'&&side&&ready.every(Boolean)&&a===roles[0]&&b===roles[1]&&c===map&&
    Array.isArray(settings)&&Number.isInteger(settings[0])&&settings[0]>=2&&settings[0]<=6&&
    Number.isFinite(settings[1])&&settings[1]>=0&&settings[1]<=9999)return launch(null,...settings);
  else throw Error('房间信息不一致，请重新连接。');
  update();startIfReady()
 }
 function lost(conn,reason=''){
  pending.delete(conn);lastSync.delete(conn);syncQueue.delete(conn);
  if(audience.delete(conn)){update();return}
  if(link!==conn)return;
  if(side)return stop(reason||'房主已离开或连接已关闭。');
  resetWire();link=null;connected=false;ping=null;names[1]='';ready=[false,false];batch=[];
  if(duel){cast('abort');closeMatch()}
  round++;result=reason||'对手已离开，可邀请另一位好友。';
  page('lobby','好友对战');update()
 }
 function reject(conn,reason){
  pending.delete(conn);write(conn,['reject',round,reason]);setTimeout(()=>conn.close(),500)
 }
 function admit(conn,packet){
  if(!Array.isArray(packet)||packet.length!==6||packet[0]!=='join'||packet[2]!==netVersion)return reject(conn,'版本不同，请刷新至同一版本。');
  const [,,,kind,name,role]=packet;
  if(![1,2].includes(kind)||!validName(name)||!validRole(role))return reject(conn,'请检查 ID 和游戏版本。');
  if(kind===1&&link)return reject(conn,'对战席已满，可点击「加入观战」。');
  if(kind===2&&audience.size>=watchLimit)return reject(conn,'观战席已满。');
  if([...names,...audience.values()].some(s=>s.toLowerCase()===name.toLowerCase()))return reject(conn,'房间内已有这个 ID，请换一个再加入。');
  pending.delete(conn);
  if(kind===1){
   link=conn;lastSeen=performance.now();connected=true;names[1]=name;roles[1]=role;result='';
  }else{
   flush();audience.set(conn,name);viewers=Array.from(audience.values())
  }
  write(conn,['welcome',round,netVersion,table()]);
  if(kind===1)setupWire();
  update();
  if(kind===2&&duel)sync(conn)
 }
 function bind(conn){
  const owner=peer;
  if(side){link=conn;lastSeen=performance.now()}
  else pending.add(conn);
  const timeout=setTimeout(()=>{if(pending.delete(conn))conn.close()},16000);
  conn.on('open',()=>{
   if(peer!==owner)return conn.close();
   if(side)send('join',netVersion,side,me,draft[0])
  });
  conn.on('data',packet=>{
   if(peer!==owner)return;
   try{
    if(pending.has(conn))return admit(conn,packet);
    // An observer cannot reach the gameplay or lobby-control dispatcher.
    if(audience.has(conn)){
     if(!Array.isArray(packet))return;
     if(packet[0]==='bye'){lost(conn);conn.close()}
     if(packet[0]==='ping'&&Number.isFinite(packet[2]))write(conn,['pong',round,packet[2]]);
     if(packet[0]==='sync'&&performance.now()-(lastSync.get(conn)??-Infinity)>800){
      lastSync.set(conn,performance.now());sync(conn)
     }
     return
    }
    if(link!==conn)return;
    lastSeen=performance.now();receive(packet)
   }catch(e){lost(conn,e.message);conn.close()}
  });
  conn.on('close',()=>{clearTimeout(timeout);if(peer===owner)lost(conn)});
  conn.on('error',()=>{if(peer===owner)lost(conn,'连接失败，请换网络重试。')})
 }
 function connect(n,s){
  if(peer||!remember())return;
  if(!validCode(s)){note('请输入正确的 8 位房间码。');return}
  unlock();makeFaces();side=n;code=s;map=preferred;result='';round=1;
  roles=[draft[0],0];ready=[false,false];names=[side?'':me,''];viewers=[];
  if(!window.Peer||!window.RTCPeerConnection)return show('当前浏览器不支持 WebRTC，请换用新版浏览器。');
  let p;
  try{p=peer=new Peer(peerId(n?'guest-'+token():s),{secure:true})}
  catch{return stop('无法启动联机服务。')}
  page('pending',n?'加入房间':'创建房间','正在连接信令服务…');
  const created=performance.now();
  sessionTimer=setInterval(()=>{
   const now=performance.now();
   if(!p.open&&!link&&now-created>18000)return stop('无法连接 PeerJS Cloud，请检查网络后重试。');
   if(duel&&!duel.watching&&duel.frame-duel.verified>600)return stop('未收到好友的战况校验，请重新连接。');
   if(link&&now-lastSeen>16000){const c=link;lost(c,'连接超时，请检查网络后重试。');c.close();return}
   if(duel&&!duel.watching&&now-progressAt>16000)return stop('对方游戏长时间未响应，本局已结束。');
   if(link?.open)send('ping',now);
   if(wire&&wire.samples%4===0)wire.diagnose()
  },1200);
  p.on('open',()=>{
   if(peer!==p)return;
   if(n){
    note('正在与房主建立连接…');
    bind(p.connect(peerId(s),{reliable:true,serialization:'json'}))
   }else{page('lobby','好友对战');display()}
  });
  p.on('connection',conn=>{
   if(peer!==p||n||pending.size>=12){conn.close();return}
   bind(conn)
  });
  p.on('disconnected',()=>{if(peer===p&&!link&&!audience.size)stop('信令连接中断，请检查网络后重试。')});
  p.on('error',e=>{
   if(peer!==p||link?.open||audience.size)return;
   stop(({'peer-unavailable':'房间不存在或已关闭，请核对房间码。','unavailable-id':'房间码冲突，请重新创建。',webrtc:'无法建立 WebRTC 连接，请更换网络或配置 TURN。'})[e.type]||'联机服务暂时不可用，请检查网络后重试。')
  })
 }
 function action(k){
  if(k==='netinfo'||k==='guide')hint(side===2?'观战中　·　缓冲 '+duel.queue.length+' 帧':
    networkLabel()+' · 缓冲 '+duel.delay+' 帧 · 回滚 '+duel.rollbacks+' 次 · 等待 '+duel.waits+' 次',3);
  if(k==='pause'||k==='mode'||k==='back'){
   clearControls();duel.press=0;
   $('leaveText').textContent=side===2?'退出观战不会影响正在进行的对战。':side?'退出后本局结束，房主和观众留在房间。':'房主退出将关闭房间，所有成员将离开。';
   $('resumeRoom').textContent=side===2?'继续观战':'继续对战';
   page('leaveBox','离开房间？')
  }
 }
 function leave(){send('bye');cast('bye');stop()}
 function back(){if(duel){box.close()}else leave()}
 $('hostRoom').onclick=()=>connect(0,token());
 $('joinForm').onsubmit=e=>{e.preventDefault();connect(e.submitter===$('watchRoom')?2:1,$('joinCode').value.trim().toUpperCase())};
 $('backRoom').onclick=$('resumeRoom').onclick=back;
 $('quitRoom').onclick=leave;
 box.oncancel=e=>{e.preventDefault();back()};
 $('stageRoom').onclick=()=>{map=(map+1)%locations.length;if(connected)send('map',map);update()};
 $('readyRoom').onclick=()=>{if(side===2||!connected||ready[side])return;unlock();ready[side]=true;send('ready');update();startIfReady()};
 async function copy(watch){
  const text=web?location.href.split('#')[0]+'#room='+code+(watch?'&watch=1':''):code;
  try{await navigator.clipboard.writeText(text);
   const msg=web?(watch?'观战':'对战')+'链接已复制。':'房间码已复制。';
   if(duel)hint(msg,2);else note(msg)
  }catch{if(duel)hint('观战房间码　'+code,4);else note('请手动复制　'+text)}
 }
 $('copyRoom').onclick=()=>copy(false);
 $('copyWatch').onclick=()=>copy(true);
 addEventListener('pagehide',()=>{if(peer)leave()});
 return {show,action,advance,invite,modal:()=>box.open,get ping(){return ping},get route(){return wire?.route||''},
  name:n=>names[n],count:()=>viewers.length,viewer:i=>viewers[i],requestSync:()=>send('sync'),copyWatch:()=>copy(true)}
})();
