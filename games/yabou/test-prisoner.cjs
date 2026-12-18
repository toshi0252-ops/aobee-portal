// 群星絵巻 PR-2: 捕虜登用（enlist）のテスト
// 設計: DESIGN-recruit-v1.md §2（hire式＋捕虜補正／忠誠60／大名は主家滅亡後のみ／処刑・身代金なし）
const assert=require('node:assert/strict');require('./data.js');require('./diplomacy.js');require('./battle.js');require('./military.js');require('./engine.js');
const E=Yabou,W=YabouMilitary,J=YabouPersonnelAI,M=YABOU_DATA,R=YABOU_RULES;
const off=(s,id)=>s.officers.find(o=>o.id===id);
const fresh=seed=>E.createInitialState(M,'F01',seed);
// G006（F02・軍師）を F01 の捕虜として C01 に置くフィクスチャ（test-military の直接設定の作法）
const base=(seed,target='G006')=>{const s=fresh(seed),o=off(s,target);o.status='prisoner';o.captorFactionId='F01';o.locationCastleId='C01';o.capturedTurn=1;return s;};
const q=(targetId,offer=100)=>({type:'enlist',factionId:'F01',castleId:'C01',officerId:'G001',targetId,offer});
const destroyF02=s=>{for(const c of s.castles)if(c.ownerFactionId==='F02')c.ownerFactionId='F03';W.reconcile(s);};

// --- 1. 発行可否（canIssueCommand） ---
{
 const s=base(1);
 assert.equal(E.canIssueCommand(s,q('G006'),R),null,'通常の捕虜は交渉可');
 assert(E.canIssueCommand(s,q('G006',301),R),'待遇金301は不可');
 assert(E.canIssueCommand(s,q('G006',-1),R),'待遇金-1は不可');
 assert(E.canIssueCommand(s,q('G007'),R),'捕虜でない武将は不可');
 assert(E.canIssueCommand(s,{...q('G006'),castleId:'C06'},R),'捕虜のいない城では不可');
 const queued=E.queueCommand(s,q('G006'),R);
 assert.throws(()=>E.queueCommand(queued,q('G006'),R),'同じ捕虜への二重予約は不可');
 assert.equal(E.validateState(s,M,R),true,'捕虜フィクスチャは検証を通る');
 // 大名は主家存続中は対象外
 const ls=base(1,'G005');
 assert.equal(E.canIssueCommand(ls,q('G005'),R),'主家が存続する大名は登用できません');
 destroyF02(ls);
 assert.equal(E.canIssueCommand(ls,q('G005'),R),null,'主家滅亡後は大名も交渉可');
 assert.equal(E.validateState(ls,M,R),true);
 console.log('ok: canIssueCommand (通常/待遇金/対象外/二重予約/大名制限)');
}

// --- 2. 成功率の捕虜補正（prisonerChance） ---
{
 const offer0={...q('G006'),offer:0};
 const plain=W.prisonerChance(base(1),offer0);
 const war=base(1);war.wars['F01:F02']={a:'F01',b:'F02',sinceTurn:1,active:true};
 assert(Math.abs(W.prisonerChance(war,offer0)-(plain-10))<1e-9,'主家存続・交戦中は -10');
 const dead=base(1);destroyF02(dead);
 assert(Math.abs(W.prisonerChance(dead,offer0)-(plain+20))<1e-9,'主家滅亡は +20');
 const detained=base(1);detained.turn=4;
 assert(Math.abs(W.prisonerChance(detained,offer0)-(plain+5))<1e-9,'抑留3か月以上は +5');
 const noTurn=base(1);delete off(noTurn,'G006').capturedTurn;
 assert(Math.abs(W.prisonerChance(noTurn,offer0)-plain)<1e-9,'capturedTurnなし（旧セーブ）は補正なし');
 assert(W.prisonerChance(base(1),{...q('G006'),offer:300})<=85,'上限は85（浪人登用の90より低い）');
 console.log('ok: prisonerChance 補正 +20/-10/+5・上限85');
}

// --- 3. 成功フロー（忠誠60・所属変更・後片付け） ---
{
 let found=null;
 for(let seed=1;seed<=80&&!found;seed++){let s=base(seed);destroyF02(s);s=E.queueCommand(s,q('G006',300),R);s=E.advanceMonth(s,M,R);const o=off(s,'G006');if(o.status==='active')found={s,o};}
 assert(found,'80シード以内に成功ケースがある');
 assert.equal(found.o.factionId,'F01');assert.equal(found.o.loyalty,60,'成功時の忠誠は60');
 assert.equal(found.o.locationCastleId,'C01');assert.equal(found.o.captorFactionId,undefined);assert.equal(found.o.capturedTurn,undefined);
 assert.equal(found.s.personnel.attempts['F01:G006'],1,'試行回数が attempts に記録される');
 assert.equal(E.validateState(found.s,M,R),true);
 console.log('ok: 成功フロー（忠誠60）');
}

// --- 4. 失敗フロー（捕虜のまま・試行記録・再交渉可） ---
{
 let found=null;
 for(let seed=1;seed<=80&&!found;seed++){let s=base(seed);s=E.queueCommand(s,q('G006',0),R);s=E.advanceMonth(s,M,R);const o=off(s,'G006');if(o.status==='prisoner')found={s,o};}
 assert(found,'80シード以内に失敗ケースがある');
 assert.equal(found.o.captorFactionId,'F01');assert.equal(found.s.personnel.attempts['F01:G006'],1);
 assert.equal(E.canIssueCommand(found.s,q('G006',0),R),null,'失敗後は翌月に再交渉できる');
 console.log('ok: 失敗フロー（捕虜のまま・再交渉可）');
}

// --- 5. 大名の登用（主家滅亡後・役職は家臣へ） ---
{
 let found=null;
 for(let seed=1;seed<=80&&!found;seed++){let s=base(seed,'G005');destroyF02(s);s=E.queueCommand(s,q('G005',300),R);s=E.advanceMonth(s,M,R);const o=off(s,'G005');if(o.status==='active')found=o;}
 assert(found,'大名の登用成功ケースがある');
 assert.equal(found.role,'家臣','大名は登用時に家臣へ（降伏編入と同じ処理）');
 assert.equal(found.loyalty,60);assert.equal(found.factionId,'F01');
 console.log('ok: 大名の登用（家臣化・忠誠60）');
}

// --- 6. セーブ往復（capturedTurn を含む）と旧セーブ互換 ---
{
 let s=base(7);s=E.queueCommand(s,q('G006',100),R);
 const loaded=E.loadSave(E.serializeSave(s,M,R),M,R);
 const o=off(loaded,'G006');
 assert.equal(o.status,'prisoner');assert.equal(o.captorFactionId,'F01');assert.equal(o.capturedTurn,1,'capturedTurnが往復で保持される');
 assert.equal(E.canIssueCommand(loaded,q('G006'),R),'交渉予約済みです','予約済み命令が往復で保持される（loadSave内の検証も通過）');
 const oldJson=JSON.parse(E.serializeSave(base(7),M,R));for(const x of oldJson.officers)delete x.capturedTurn;
 const old=E.loadSave(JSON.stringify(oldJson),M,R);
 assert.equal(E.validateState(old,M,R),true,'capturedTurnのない旧セーブも読める');
 assert(Number.isFinite(W.prisonerChance(old,q('G006'))),'旧セーブでも成功率が計算できる');
 console.log('ok: セーブ往復・旧セーブ互換');
}

// --- 7. AI候補（personnel-ai） ---
{
 const s=fresh(1),castle=s.castles.find(c=>c.ownerFactionId==='F03'),f03=s.factions.find(f=>f.id==='F03');
 const handler=s.officers.find(o=>o.status==='active'&&o.factionId==='F03'&&o.locationCastleId===castle.id);
 const o=off(s,'G006');o.status='prisoner';o.captorFactionId='F03';o.locationCastleId=castle.id;o.capturedTurn=1;
 const cands=J.candidates(s,f03,castle,handler,R).filter(x=>x.type==='enlist');
 assert(cands.some(x=>x.q.targetId==='G006'),'AIが捕虜登用候補を生成する');
 const hireScore=18+Math.max(0,4-s.officers.filter(t=>t.status==='active'&&t.factionId==='F03'&&t.locationCastleId===castle.id).length)*9;
 assert(cands[0].score>hireScore,'捕虜登用候補は浪人登用候補より高スコア側に置く');
 const lead=off(s,'G005');lead.status='prisoner';lead.captorFactionId='F03';lead.locationCastleId=castle.id;lead.capturedTurn=1;
 assert(!J.candidates(s,f03,castle,handler,R).some(x=>x.type==='enlist'&&x.q.targetId==='G005'),'AIも主家存続中の大名は候補にしない');
 console.log('ok: AI候補の生成と大名除外');
}

// --- 8. 実戦での捕虜発生に capturedTurn が付く（test-military の滅亡シナリオ） ---
{
 const Wq={type:'march',factionId:'F01',castleId:'C06',targetCastleId:'C04',units:[{officerId:'G003',type:'infantry',troops:800}],food:120,declareWar:true};
 let s=fresh(123);s.castles.find(c=>c.id==='C06').troops=3000;s.castles.find(c=>c.id==='C04').troops=400;
 s=W.queue(s,{...Wq,units:[{officerId:'G003',type:'cavalry',troops:2500}],food:300},M,R);s=E.advanceMonth(s,M,R);
 s.castles.find(c=>c.id==='C05').troops=0;const commander=s.officers.find(o=>o.factionId==='F01'&&o.locationCastleId==='C04');
 s.castles.find(c=>c.id==='C04').food=Math.max(100,s.castles.find(c=>c.id==='C04').food);
 const turnBefore=s.turn;
 s=W.queue(s,{...Wq,castleId:'C04',targetCastleId:'C05',units:[{officerId:commander.id,type:'infantry',troops:500}],food:60},M,R);s=E.advanceMonth(s,M,R);
 const prisoner=s.officers.find(o=>o.status==='prisoner'&&o.factionId==='F02');
 assert(prisoner,'F02滅亡で捕虜が発生する');
 assert.equal(prisoner.capturedTurn,turnBefore,'捕虜発生月に capturedTurn が記録される');
 assert.equal(E.validateState(s,M,R),true);
 console.log('ok: 実戦の捕虜発生で capturedTurn を記録');
}
// --- 9. 登用交渉の予約後に解放しても状態が壊れない（監査 2026-12-18 の回帰） ---
{
 const s=E.queueCommand(base(11),q('G006'),R);
 const rel=W.release(s,'G006');
 assert(!rel.commands.some(x=>x.type==='enlist'&&x.targetId==='G006'),'解放で登用交渉の予約が取り消される');
 assert.equal(E.validateState(rel,M,R),true,'解放後の状態が検証を通る');
 const loaded=E.loadSave(E.serializeSave(rel,M,R),M,R);
 assert.equal(E.validateState(loaded,M,R),true,'解放後のセーブが往復できる');
 const next=E.advanceMonth(rel,M,R);
 assert.equal(E.validateState(next,M,R),true,'解放後も月を進められる');
 console.log('ok: 解放時の予約取消（状態不整合の回帰防止）');
}
console.log('PASS: prisoner recruitment (enlist) — validation, modifiers, success/failure, leader rule, save round-trip, AI candidates, battle capture stamp');
