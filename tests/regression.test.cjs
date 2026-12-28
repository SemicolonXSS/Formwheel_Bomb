const vm=require('node:vm'),assert=require('node:assert/strict'),html=require('./load-source.cjs')();
let clock=1099;const bindings={now:()=>clock,myId:'a',sortedPlayers:p=>Object.entries(p).map(([id,x])=>({id,...x})),randomDuration:()=>1000,Math};
function reducer(section,context={}){
 const i=html.indexOf(section),a=html.indexOf('cur',html.indexOf('runTransaction',i)),start=html.indexOf('{',a);
 let depth=1,end=start+1;while(depth&&end<html.length){const c=html[end++];if(c==='{')depth++;else if(c==='}')depth--}
 return vm.runInNewContext('(cur=>'+html.slice(start,end)+')',{...bindings,...context});
}
let room={hostId:'a',status:'playing',bombHolder:'a',startedAt:100,duration:1000,event:{seq:0},passRequest:{uid:'a',seq:0},players:{a:{name:'A',alive:true},b:{name:'B',alive:true},c:{name:'C',alive:true}}};
const pass=reducer('async function settlePass',{request:{uid:'a',seq:0}}),explode=reducer('async function explode');
assert.equal(explode(structuredClone(room)),undefined);
let passed=pass(structuredClone(room));assert.equal(passed.bombHolder,'b');assert.equal(passed.startedAt,100);assert.equal(passed.event.seq,1);assert.equal(passed.passRequest,null);
assert.equal(pass(structuredClone(passed)),undefined);
clock=1100;let rejected=pass(structuredClone(room));assert.equal(rejected.bombHolder,'a');assert.equal(rejected.passRequest,null);
room=explode(room);assert.equal(room.players.a.alive,false);assert.equal(room.players.a.outOrder,1);assert.equal(explode(room),undefined);assert.equal(room.event.seq,1);
clock=2100;room=explode(room);assert.equal(room.status,'finished');assert.equal(explode(room),undefined);assert.equal(Object.values(room.players).filter(p=>!p.alive).length,2);
console.log('PASS host-only request settlement, expiration boundary, replay and winner');
