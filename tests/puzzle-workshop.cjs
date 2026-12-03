const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const executablePath=process.env.CHROMIUM_PATH;
  const b=await chromium.launch({...(executablePath?{executablePath}:{channel:'msedge'}),headless:true});
  try {
    for (const viewport of [{width:390,height:844},{width:1280,height:800}]) {
      const ctx=await b.newContext({viewport,hasTouch:viewport.width===390,isMobile:viewport.width===390});
      const p=await ctx.newPage(), errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const base=process.env.PUZZLE_URL || pathToFileURL(resolve('games/oshite_aobee_superhard_reina_v15_hint.html')).href;
      await p.goto(base);
      const seeded={moves:22,pushes:12,stars:2};
      await p.evaluate(seeded=>{
        const original=emptyProgress();
        original.records['3-0']=seeded;
        original.unlocked[3]=2;
        localStorage.setItem(SAVE_KEY,JSON.stringify(original));
        localStorage.setItem(TUTORIAL_KEY,'shown');
        refreshProgress();
        prefs.sound=false;
      },seeded);
      assert.deepEqual(await p.evaluate(()=>optimalPushes.at(-1)), [17,19,20,22,25]);
      await p.locator('[data-diff="3"]').click();
      assert.match(await p.locator('#stageProgress').innerText(), /1 \/ 10/);
      assert.equal(await p.locator('#stageGrid button').count(),10);
      await p.locator('#aobeeWorkshop').click();
      assert.equal(await p.locator('#stageGrid button').count(),5);
      assert.equal(await p.locator('#stageGrid button:enabled').count(),1);
      await p.locator('#stageGrid button').first().click();
      await p.locator('#hintMove').click();
      assert.equal(await p.locator('#board .hintBox').count(),1);
      if (viewport.width===390) {
        await p.getByRole('button',{name:'上へ移動'}).tap();
      } else {
        await p.keyboard.press('ArrowUp');
      }
      assert.equal(await p.locator('#moves').textContent(),'1');
      await p.locator('#undo').click();
      assert.equal(await p.locator('#moves').textContent(),'0');
      for(const [i,par] of [17,19,20,22,25].entries()) {
        const result=await p.evaluate(()=>{
          const dirs={右:[1,0],左:[-1,0],下:[0,1],上:[0,-1]};
          for(let n=0;n<30&&!cleared;n++){
            const h=findHint();
            if(!h)break;
            for(const step of h.walk)move(...dirs[step]);
            move(...dirs[h.push]);
          }
          return {cleared,pushes};
        });
        assert.deepEqual(result,{cleared:true,pushes:par});
        await p.locator('#clearModal.show').waitFor();
        if (i<4) await p.locator('#nextStage').click();
        else {
          assert.equal(await p.locator('#nextStage').isVisible(),false);
          await p.locator('#clearTitleBack').click();
        }
      }
      assert.match(await p.locator('#stageProgress').innerText(), /5 \/ 5/);
      await p.locator('#stageBack').click();
      assert.match(await p.locator('#stageProgress').innerText(), /1 \/ 10/);
      await p.reload();
      await p.locator('[data-diff="3"]').click();
      await p.locator('#aobeeWorkshop').click();
      assert.match(await p.locator('#stageProgress').innerText(),/5 \/ 5/);
      assert.deepEqual(await p.evaluate(()=>loadProgress().records['3-0']),seeded);
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log('PASS '+viewport.width+'px: challenge entry, input, undo, hints, all five optimal clears, original progress, reload');
    }
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
