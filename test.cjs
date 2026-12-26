// Run from the repository root with Node.js, Playwright and Google Chrome.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'extension/lens.js'),'utf8');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800"><rect width="640" height="800" fill="#ddd"/></svg>';
(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1080,height:800}});
    page.setDefaultTimeout(4000);
    const errors = [], requests = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url = r.request().url();
      requests.push(url);
      if (url.endsWith('diagram.svg')) return r.fulfill({body:svg,contentType:'image/svg+xml'});
      if (url.includes('viewscreen.')) return r.fulfill({body:'<p>Mermaid</p>',contentType:'text/html'});
      return r.fulfill({contentType:'text/html',body:`<article class="markdown-body">
        <p><picture><img id="one" src="/diagram.svg" width="320" alt="overview"></picture></p>
        <a href="/else"><img id="link" src="/diagram.svg" width="100"></a>
        <img id="badge" src="/diagram.svg" width="28">
        <a href="/diagram.svg"><img id="two" src="/diagram.svg" width="180"></a>
        <section class="js-render-needs-enrichment" style="position:relative">
          <iframe src="https://viewscreen.githubusercontent.com/markdown/mermaid"></iframe>
        </section></article>`});
    });
    await page.goto('https://github.com/example/repo');
    // Keep references only in the isolated test page to inspect the closed dialog.
    await page.evaluate(()=>{
      const attach = Element.prototype.attachShadow;
      window.roots = [];
      Element.prototype.attachShadow = function(options) {
        const shadow = attach.call(this,options);
        window.roots.push(shadow);
        return shadow;
      };
    });
    await page.addScriptTag({content:src});
    const state = ()=>page.evaluate(()=>{
      const d = roots.find(s=>s.querySelector('dialog[open]'))?.querySelector('dialog');
      if(!d)return null;
      const item=d.querySelector('slot').assignedElements()[0];
      const {x,y,width,height}=item.getBoundingClientRect();
      return {x,y,width,height,tag:item.localName,title:d.querySelector('strong').textContent};
    });
    await page.click('#one');
    await page.waitForTimeout(100);
    const fit=await state();
    assert.equal(fit.title,'overview');
    assert(fit.height>450 && fit.height<790);
    await page.mouse.move(540,400);
    await page.mouse.wheel(0,-360);
    await page.waitForTimeout(100);
    const zoom=await state();
    assert(zoom.height>fit.height);
    await page.mouse.down();await page.mouse.move(550,340,{steps:4});await page.mouse.up();
    assert((await state()).y<zoom.y);
    await page.mouse.dblclick(540,400);
    assert.deepEqual(await state(),fit);
    await page.keyboard.press('Escape');
    assert.equal(await state(),null);
    assert.equal(await page.locator('picture #one').count(),1);
    await page.click('#two');assert.equal((await state()).tag,'img');
    await page.keyboard.press('Escape');
    for (const id of ['link','badge']) {
      assert(await page.evaluate(id=>{
        const el=document.getElementById(id);
        let reached=false;
        el.addEventListener('click',e=>{reached=true;e.preventDefault()},{once:true});
        el.click();
        return reached;
      },id));
      assert.equal(await state(),null);
    }
    await page.evaluate(()=>roots[0].querySelector('button').click());
    assert.equal((await state()).tag,'iframe');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('section iframe').count(),1);
    await page.evaluate(()=>document.querySelector('article').insertAdjacentHTML('beforeend','<img width="220" id="later" src="/diagram.svg">'));
    await page.click('#later');assert.equal((await state()).tag,'img');
    await page.evaluate(()=>window.dispatchEvent(new Event('turbo:before-render')));
    assert.equal(await state(),null);
    assert.equal(requests.filter(url=>url.includes('viewscreen')).length,1);
    assert.deepEqual(errors,[]);
    console.log('PASS: image, wheel, drag, reset, Esc, restoration, link, badge, iframe state, dynamic page, navigation');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
