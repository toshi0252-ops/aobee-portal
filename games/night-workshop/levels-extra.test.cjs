'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Game,levels,TRAINING}=require('./engine.js');
const extra=require('./levels-extra.js');

// Each replay is measured at 250 ms per normal action and 400 ms per
// sneaking step. The four neighboring cadences guard against solutions that
// depend on a perfect frame. R/D/L/U: 0/1/2/3; s: sneak; tXY: toss; .: wait.
const routes=[
  "0 0 0 0 3 3 0 0 3 3 3 3", // 4
  "3 3 0 0 0 0 3 3 0 0 2 2 1 1 2 2 3 3 2 2", // 5
  "0 0 0 0 t17 0 0 3 3 3 2 3 3 2 2 3 2 2 1 3 0 0", // 6
  "0 0 0 3 3 0 0 3 3 3 t55 1 1 s2 2 3 3 3", // 7
  "t14 0 0 0 0 0 0 3 3 3 3 2 2 3 3 2 2 0 0 1 1 0 0 3 3", // 8
  "0 0 0 0 0 3 3 s3 2 2 3 3 3 2 2 2", // 9
  "0 0 0 3 2 3 3 2 2 3 3 3 0 0 1 0 0 3 0 0", // 10
  "0 3 0 0 0 1 2 3 2 2 3 3 2 3 3 t13 0 3 0 0 1 0 0 0 3", // 11
  "3 3 3 3 t14 3 0 0 1 s1 0 0 0 0 1 1 3 3 3 3 3", // 12
  "0 0 0 0 0 0 3 t45 3 3 3 2 2 2 2 3 3 0 0 0 0", // 13
  "3 3 0 0 3 3 0 3 3 0 0 2 2 1 2 2 2 3", // 14
  "3 3 3 t11 3 3 3 0 0 0 0 0 1 1 0 1 1 1 1 2 3 3 3 3 3 3 0", // 15
  "0 3 0 t47 0 1 3 3 0 0 0 3 3 3 1 2 2 2 2 2 2 3 3", // 16
  "0 0 3 0 3 3 3 2 3 3 0 0 0 0", // 17
  "3 3 3 0 0 3 t51 0 0 0 0 1 1 3 3 3 3", // 18
  "3 3 s3 0 3 3 3 1 1 t14 1 0 0 1 0 0 0 1 1 3 3 3 3 3 3", // 19
  "t24 0 0 0 0 0 0 3 3 3 3 3 3 1 2 2 2 2 3 2 2", // 20
  "0 0 t77 3 3 0 0 3 s3 0 3 3 0 1 2 1 s2 1 s2 2 3 2 2 3 3", // 21
  "3 3 3 3 3 3 0 0 t24 1 0 0 s0 0 1 3 3", // 22
  "3 3 3 3 3 3 t13 0 0 0 0 1 0 0 1 1 1 3 3 3 3", // 23
  "0 0 0 0 0 0 3 3 3 3 3 3 2 2 2 2 2 2", // 24
  "0 0 0 0 0 0 3 3 2 3 2 s2 2 3 3 3 0 0 0 0", // 25
  "t35 3 0 0 0 0 0 0 3 3 3 3 2 2 2 3 0 0 0", // 26
  "0 0 0 2 2 2 3 3 t14 3 3 3 3 0 0 0 1 0 0 0 3", // 27
  "t27 0 0 3 2 2 3 3 3 3 3 0 0 0 0 0 0", // 28
  "0 0 0 0 0 t27 s3 3 0 3 3 3 3 1 2 2 2 3 2 2 2", // 29
  "3 3 3 3 3 t14 3 0 0 0 0 1 0 0 1 1 1 1 3 3 3 3 3", // 30
];

function replay(index,ms=0,{noLures=false,noSneak=false}={}){
  const game=new Game(index);
  const plan=routes[index-3].split(' ');
  for(const a of plan){
    if(game.status!=='play')break;
    if(a[0]==='t'){
      if(!noLures)assert.equal(game.toss(+a[1],+a[2]),true,'valid toss '+a);
    }else if(a!=='.'){
      game.stealth=a[0]==='s'&&!noSneak;
      assert.equal(game.move(+a.at(-1)),true,'valid move '+a);
    }
    const dt=((a[0]==='s'?400:250)+ms)/5000;
    for(let t=0;t<5;t++)game.tick(dt);
  }
  return game.status;
}

function shell(l){
  let s=l.map.map(row=>row.replace(/[^#]/g,'.').split(''));
  const forms=[];
  for(let i=0;i<4;i++){
    forms.push(s.map(r=>r.join('')).join(''));
    forms.push(s.map(r=>r.slice().reverse().join('')).join(''));
    s=s[0].map((_,x)=>s.map(row=>row[x]).reverse());
  }
  return forms.sort()[0];
}

test('count, no mirrored/recolored layout padding, legal connected rooms and patrols',()=>{
  assert.equal(TRAINING,30);
  assert.deepEqual(levels.slice(3,TRAINING),extra);
  assert.equal(routes.length,27);
  const walls=new Set(levels.slice(0,3).map(shell));
  extra.forEach((l,i)=>{
    const g=new Game(i+3), grid=l.map.join('');
    assert.equal(l.map.length,9,l.name);
    assert.equal(l.map[0],'#########');
    assert.equal(l.map[8],'#########');
    l.map.forEach(r=>assert.match(r,/^#[#.~SE*]{7}#$/));
    assert.equal(grid.match(/S/g)?.length,1);
    assert.equal(grid.match(/E/g)?.length,1);
    assert.ok(g.gears.size>=1&&g.gears.size<=3);
    assert.ok(!walls.has(shell(l)),l.name+' duplicates the walls of an earlier room');
    walls.add(shell(l));
    l.map.forEach((row,y)=>[...row].forEach((tile,x)=>{
      if(tile!=='#')assert.ok(g.path(g.player,{x,y}),l.name+' disconnected floor');
    }));
    l.g.forEach(path=>{
      assert.ok(path.length>=2);
      path.forEach(([x,y])=>assert.ok(g.floor(x,y),l.name+' blocked patrol waypoint'));
    });
  });
});
for(const [i,stage] of extra.entries())test('room '+(i+4)+' clears: '+stage.name,()=>{
  for(const ms of [-25,-15,0,15,25]){
    assert.equal(replay(i+3,ms),'clear',stage.name+' cadence offset '+ms);
  }
});
test('same route fails without meaningful distractions or quiet steps in teaching rooms',()=>{
  for(const stage of [6,7,8,13,15,18,19,21,23,26,27,28,29,30])
    assert.notEqual(replay(stage-1,0,{noLures:true}),'clear','room '+stage);
  for(const stage of [7,21,25])
    assert.notEqual(replay(stage-1,0,{noSneak:true}),'clear','room '+stage);
});
