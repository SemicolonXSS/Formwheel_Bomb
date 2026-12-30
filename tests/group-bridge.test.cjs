const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const raw=fs.readFileSync(__dirname+'/../assets/app.js','utf8');
const idx=fs.readFileSync(__dirname+'/../index.html','utf8');
assert.match(idx,/assets\/app\.js\?v=20261230-group07/);
assert.match(raw,/import\("https:\/\/semicolonxss\.github\.io\/Formwheel\/shared\/group-beta\.js\?v=20261230-group07"\)/);
const app=raw.replace(/^import[\s\S]*?from\s*"[^"]+";\s*/gm,'').replace('void import("https://semicolonxss.github.io/Formwheel/shared/group-beta.js?v=20261230-group07")','void Promise.resolve(window.groupModuleLoaded=true)');
let state={};let listeners=[];let serial=0;
const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
const parts=p=>p.split('/').filter(Boolean);
function read(p){if(p==='.info/serverTimeOffset')return 0;if(p==='.info/connected')return true;let cur=state;for(const part of parts(p))cur=cur?.[part];return clone(cur);}
function notify(path){for(const l of listeners)if(l.active&&(path.startsWith(l.path)||l.path.startsWith(path)))queueMicrotask(()=>{if(l.active)l.callback(snap(read(l.path)))});}
function set(path,value){let p=parts(path),cur=state;for(const k of p.slice(0,-1)){cur[k]||={};cur=cur[k]}if(value===null)delete cur[p.at(-1)];else cur[p.at(-1)]=clone(value);notify(path);}
function snap(v){return {val:()=>v,exists:()=>v!==null};}
function storage(seed={}){const m=new Map(Object.entries(seed));return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function makePlayer(query,session=storage(),local=storage(),uid='u'+(++serial)){
 const els=new Map();let reloaded=0;const alerts=[];
 function element(id){if(!els.has(id)){
   let classes=new Set('game resultOverlay startBtn restartWait restartBtn'.split(' ').includes(id)?['hidden']:[]),events={};
   els.set(id,{id,value:'',textContent:'',innerHTML:'',disabled:false,style:{},get className(){return [...classes].join(' ')},set className(v){classes=new Set(String(v).split(' '));},classList:{contains:x=>classes.has(x),add:(...x)=>x.forEach(y=>classes.add(y)),remove:(...x)=>x.forEach(y=>classes.delete(y)),toggle:(x,force)=>{const yes=force===undefined?!classes.has(x):force;if(yes)classes.add(x);else classes.delete(x);return yes}},addEventListener:(ev,fn)=>events[ev]=fn,click:()=>events.click?.({}),focus(){},appendChild(){},getBoundingClientRect:()=>({left:0,top:0,width:0,height:0}),dispatchEvent:e=>events[e.type]?.(e)});
 }return els.get(id);}
 const win={scrollTo(){}};const context=vm.createContext({
  console:{log:console.log,warn(){},error(){}}, window:win,
  document:{getElementById:element,querySelector:()=>null,createElement:()=>element('created'),body:{appendChild(){}}},
  location:{search:query,reload:()=>reloaded++},URLSearchParams,sessionStorage:session,localStorage:local,
  alert:m=>alerts.push(m),confirm:()=>true,navigator:{clipboard:{writeText:async()=>{}},vibrate(){}},
  CSS:{escape:x=>x},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,Date,Math,JSON,Promise,
  initializeApp:()=>({}),getDatabase:()=>({}),getAuth:()=>({authStateReady:async()=>{},currentUser:{uid}}),signInAnonymously:async()=>({user:{uid}}),
  ref:(db,p)=>({p}),get:async r=>snap(read(r.p)),set:async(r,v)=>set(r.p,v),
  update:async(r,o)=>Object.entries(o).forEach(([k,v])=>set(r.p+'/'+k,v)),
  runTransaction:async(r,fn)=>{const old=read(r.p),newV=fn(old);if(newV===undefined)return{committed:false,snapshot:snap(old)};set(r.p,newV);return{committed:true,snapshot:snap(newV)};},
  remove:async r=>set(r.p,null),onDisconnect:()=>({set:async()=>{},cancel:async()=>{}}),
  onValue:(r,callback)=>{let l={path:r.p,callback,active:true};listeners.push(l);queueMicrotask(()=>{if(l.active)callback(snap(read(r.p)))});return()=>{l.active=false};}
 });
 new vm.Script(app).runInContext(context);
 return {uid,win,session,local,element,alerts,get reloads(){return reloaded}};
}
const flush=async()=>{for(let i=0;i<8;i++)await new Promise(setImmediate)};
const group='?fwGroupGuest=code&fwGroupSide=host&fwGroupAuto=1';
(async()=>{
 const h=makePlayer(group);await flush();
 const hb=h.win.FormwheelBombGroup;assert(hb.ready());assert(h.win.groupModuleLoaded);assert.equal(hb.activeCode(),'');
 await hb.createRoom();await flush();const code=hb.activeCode();
 assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/);
 assert.equal(read('bombRooms/v2/'+code).hostId,h.uid);
 assert.equal(read('bombRooms/v2/'+code).status,'waiting');
 assert.equal(read('bombRooms/v2/'+code).players[h.uid].name,'그룹 플레이어');
 assert.equal(h.element('roomCode').textContent,code);
 console.log('PASS 1 host bridge uses native create/room UI');
 const g=makePlayer('?fwGroupGuest=code&fwGroupSide=guest&fwGroupAuto=1&fwGroupRoom='+code);await flush();
 const gb=g.win.FormwheelBombGroup;assert(gb.ready());g.element('name').value='게스트';
 await gb.joinRoom(code);await flush();assert.equal(gb.activeCode(),code);
 assert.equal(read('bombRooms/v2/'+code).players[g.uid].name,'게스트');
 assert(h.element('players').innerHTML.includes('게스트'));
 console.log('PASS 2 native join and shared UI');
 const r=makePlayer(group,g.session,g.local,g.uid);const rb=r.win.FormwheelBombGroup;
 assert(!rb.ready());await flush();assert(rb.ready());assert.equal(rb.activeCode(),code);
 assert.equal(Object.keys(read('bombRooms/v2/'+code).players).length,2);
 console.log('PASS 3 restored room before ready; no duplicate');
 h.element('startBtn').click();await flush();
 assert.equal(read('bombRooms/v2/'+code).status,'playing');
 console.log('PASS 4 unchanged native minimum two starts');
 await rb.leaveRoom();await flush();assert.equal(rb.activeCode(),'');
 assert.equal(read('bombRooms/v2/'+code).presence[g.uid],false);assert.equal(r.reloads,0);assert(!r.element('lobby').classList.contains('hidden'));
 console.log('PASS 5 playing leave no reload, native presence preserved');
 await hb.leaveRoom();await flush();assert.equal(hb.activeCode(),'');await hb.createRoom();await flush();let next=hb.activeCode();assert.notEqual(next,code);
 await rb.joinRoom(next);await flush();assert.equal(rb.activeCode(),next);assert.equal(Object.keys(read('bombRooms/v2/'+next).players).length,2);
 console.log('PASS 6 switching to next native room');
 await rb.leaveRoom();await flush();assert.equal(Object.keys(read('bombRooms/v2/'+next).players).length,1);
 await hb.leaveRoom();await flush();assert.equal(read('bombRooms/v2/'+next),null);assert.equal(h.reloads,0);
 console.log('PASS 7 waiting leave cleans members and empty room');
 await assert.rejects(()=>rb.joinRoom('XXXXXX'),/방을 찾을 수 없습니다/);assert.equal(rb.activeCode(),'');assert.equal(r.alerts.length,0);
 await assert.rejects(()=>rb.joinRoom('foo'),/6자리/);
 console.log('PASS 8 invalid/missing codes safe without modal');
 const m=makePlayer('');await flush();assert.equal(m.win.FormwheelBombGroup,undefined);assert.equal(m.win.groupModuleLoaded,undefined);
 m.element('name').value='수동';m.element('createBtn').click();await flush();const manual=m.element('roomCode').textContent;
 assert.equal(read('bombRooms/v2/'+manual).players[m.uid].name,'수동');
 await rb.joinRoom(manual);await flush();assert.equal(rb.activeCode(),manual);
 console.log('PASS 9 ordinary manual creation unchanged, group guest interoperates');
 m.element('leaveBtn').click();await flush();assert.equal(m.reloads,1);
 assert.equal(read('bombRooms/v2/'+manual).hostId,r.uid);
 console.log('PASS 10 manual leave still reloads and host transfer is native');
})().catch(e=>{console.error(e);process.exitCode=1});
