const assert=require('node:assert/strict');
const {Game,levels,TRAINING}=require('./engine.js');
const plans=["000003333303","3333331111100000033333","333333000000111111333333"];
for(let i=0;i<plans.length;i++){
 const g=new Game(i);for(const d of plans[i]){if(+d<4)assert(g.move(+d));for(let j=0;j<5;j++)g.tick(.05);}
 assert.equal(g.status,'clear','stage '+(i+1));assert.equal(g.gears.size,0);
}
const noise=new Game(1),quiet=new Game(1);
for(const g of [noise,quiet])g.player={x:4,y:4};
quiet.stealth=true;noise.move(3);quiet.move(3);
assert(noise.noises.length);assert.equal(quiet.noises.length,0);
const decoy=new Game(2);decoy.player={x:3,y:5};
assert(decoy.toss(3,3));assert.equal(decoy.lures,2);assert(decoy.guards.some(g=>g.target?.x===3&&g.target?.y===3));
assert.equal(decoy.toss(4,5),false);
const caught=new Game(0);caught.player={x:6,y:2};caught.tick(.02);assert.equal(caught.status,'caught');
console.log('Three timed clears, normal vs sneaking footsteps, lure targeting and wall collision, sentry capture all passed.');

const demo=new Game(TRAINING);
assert(demo.move(3));
assert.equal(demo.willHear(demo.guards[0],2,4),true);
assert(demo.toss(2,4));
for(let i=0;i<100&&demo.guards[0].y===5;i++)demo.tick(.05);
assert.equal(demo.guards[0].y,4);
assert(demo.move(3));
for(let i=0;i<5;i++)assert(demo.move(0));
assert.equal(demo.status,'clear');
console.log('Guided training: marked floor, distraction, pickup and escape passed.');
