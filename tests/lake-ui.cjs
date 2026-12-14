const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || '../deploy/classic-post-tooling/node_modules/playwright');
const {serve,id,content} = require('../design/lake-preview.cjs');
const {pages,patch,strip} = require('../design/build-lake.cjs');
const out = path.join(__dirname,'../design/lake-preview');
fs.mkdirSync(out,{recursive:true});
for (const [site,file] of pages) {
  const html=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  assert.ok(html===patch(html,site));
  assert.ok(html===patch(strip(html),site));
}
(async()=>{
  const server=http.createServer(serve);
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const base='http://127.0.0.1:'+server.address().port;
  let browser;
  const errors=[],writes=[];
  try {
    browser=await chromium.launch({channel:'msedge',headless:true});
    const p=await browser.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});
    await p.route('**/*',async r=>{
      const req=r.request(),url=new URL(req.url());
      if(url.origin!==base) return r.abort();
      if(req.method()==='GET') return r.continue();
      writes.push(url.pathname);
      const json = url.pathname==='/api/upload'?{ok:true,id:'demo',kind:'image',url:'/i/demo.png',deleteCode:'local',originalName:'demo.png'}:
        url.pathname==='/api/documents'?{ok:true,key:'demo-only',viewUrl:'/d/'+id,editUrl:'/d/'+id+'/pre',rawUrl:'/raw/'+id} : {ok:true,items:[]};
      return r.fulfill({json});
    });
    const shot=async name=>p.screenshot({path:path.join(out,name+'.png'),fullPage:true,animations:'disabled'});
    const picker=p.locator('[data-design-picker]');
    const cases={main:'/',note:'/note/',tbl:'/tbl/',mk:'/mk/',document:'/d/'+id,editor:'/note/#/n/demo',check:'/note/#/check',feedback:'/feedback',edit:'/d/'+id+'/pre'};
    for(const width of [1440,390,320,768,1024,1366]) {
      await p.setViewportSize({width,height:width===1366?768:width>800?900:844});
      for(const [name,url] of Object.entries(cases)) {
        await p.goto(base+url);
        if(name==='editor') await p.locator('#editorArea').waitFor();
        if(name==='document') await p.locator('#article .katex').first().waitFor();
        const metrics=await p.evaluate(()=>({width:document.documentElement.scrollWidth,brand:document.querySelector('.lake-logo')?.offsetWidth,nav:document.querySelector('.lake-links')?.offsetWidth,theme:document.querySelector('[data-design-picker]')?.value}));
        if(metrics.width>width+1||!metrics.brand||!metrics.nav||metrics.theme!=='lake') errors.push([name,width,metrics]);
        if([1440,390,320].includes(width)||width===1366&&name==='main')await shot(name+'-'+width);
      }
      console.log('Checked',width,errors);
    }
    await p.route(base+'/legacy', r => {
      const modern=fs.readFileSync(path.resolve(__dirname,'..',Object.fromEntries(pages).main),'utf8');
      const old=modern.replace(/<div class="top-actions">.*<\/div>/,'').replace('id="homeView"','id="legacyHome"');
      return r.fulfill({contentType:'text/html; charset=utf-8',body:old});
    });
    await p.goto(base+'/legacy');
    assert.ok(await p.locator('.lake-help').isVisible());
    assert.equal(await p.locator('.lake-help').getAttribute('href'),'https://note.lernicks.cn/#/feedback');
    await p.goto(base+'/');await p.locator('.card.note').click();
    await p.locator('#slugInput').fill('demo');
    for(const theme of ['classic','tech','astra','lake']) {
      await picker.selectOption(theme);
      assert.equal(await p.locator('#slugInput').inputValue(),'demo');
    }
    assert.equal(await p.evaluate(()=>localStorage.getItem('tg_note_theme_v1')),'tech');
    await p.locator('#goBtn').click();
    await p.locator('#editorArea').fill('仅在本地输入');
    assert.equal(await p.locator('#e2ee').isChecked(),true);
    assert.ok(!await p.locator('#newPw').isVisible());
    await p.locator('#protectionMode').selectOption('question');
    await p.locator('#customQuestion').fill('示例问题');
    assert.ok(await p.locator('#newPw').isVisible());
    await picker.selectOption('classic');await picker.selectOption('lake');
    assert.equal(await p.locator('#editorArea').inputValue(),'仅在本地输入');
    await p.goto(base+'/tbl/');
    await p.locator('#fileInput').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6S5kAAAAASUVORK5CYII=','base64')});
    await p.locator('#uploadButton').click();
    await p.locator('#result.show').waitFor();
    assert.match(await p.locator('#directLink').inputValue(),/demo\.png/);
    await p.locator('#result button').first().click();
    assert.ok(await p.locator('.lake-drop').isVisible());
    await p.goto(base+'/mk/');
    await p.locator('#titleInput').fill('山湖观察笔记');
    await p.locator('#contentInput').fill('abc');
    await p.locator('#contentInput').selectText();
    await p.locator('.lake-toolbar [aria-label="粗体"]').click();
    assert.equal(await p.locator('#contentInput').inputValue(),'**abc**');
    await p.locator('#contentInput').fill(content);
    await p.locator('#previewButton').click();
    await p.locator('#createPreview .katex').first().waitFor();
    await p.locator('#createPreview details').waitFor();
    await picker.selectOption('original');await picker.selectOption('lake');
    assert.equal(await p.locator('#contentInput').inputValue(),content);
    await p.locator('#createButton').click();
    await p.locator('#result.show').waitFor();
    await p.goto(base+'/d/'+id);
    const width=await p.locator('.page').evaluate(el=>el.offsetWidth);
    await picker.selectOption('original');assert.equal(await p.locator('.page').evaluate(el=>el.offsetWidth),width);
    await picker.selectOption('lake');await p.locator('#sourceTab').click();
    assert.equal(await p.locator('.source-view').textContent(),content);
    await p.goto(base+'/d/'+id+'/pre');
    await p.locator('#keyInput').fill('demo-only');await p.locator('#verifyButton').click();
    await p.locator('.lake-toolbar [aria-label="行内公式"]').click();
    assert.ok((await p.locator('#editContent').inputValue()).includes('$x^2$'));
    await p.locator('#editContent').fill('修改内容');await p.locator('#saveButton').click();
    await p.waitForTimeout(200);
    assert.ok(writes.includes('/api/documents/'+id));
    const fixture=await require('./note-security.integration.cjs').fixture();
    try {
      const writer=await browser.newPage(),reader=await browser.newPage();
      for (const page of [writer,reader]) {
        page.setDefaultTimeout(7000);
        page.on('pageerror',e=>errors.push(e.message));
        await page.setViewportSize({width:390,height:844});
      }
      await writer.goto(fixture.origin+'/#/n/lake-demo');
      await writer.locator('#editorArea').fill('隔离加密测试');
      await writer.locator('#burnAfterRead').check();
      await writer.locator('#protectionMode').selectOption('question');
      await writer.locator('#customQuestion').fill('示例问题');
      await writer.locator('#newPw').fill('fixture-only-answer');
      await writer.locator('#saveSettings').click();
      await writer.locator('#saveStatus').filter({hasText:'已保存'}).waitFor();
      assert.ok(!JSON.stringify(fixture.store()).includes('隔离加密测试'));
      await reader.goto(fixture.origin+'/');
      await reader.locator('.lake-check').click();
      await reader.locator('#noteCheckSlug').fill('lake-demo');
      await reader.locator('#checkNoteExists').click();
      await reader.locator('[data-result=exists]').waitFor();
      assert.ok(fixture.store()['lake-demo']);
      await reader.goto(fixture.origin+'/#/n/lake-demo');
      await reader.locator('#pwInput').fill('fixture-only-answer');
      await reader.locator('#pwGo').click();
      await reader.locator('#editorArea').waitFor();
      assert.equal(await reader.locator('#editorArea').inputValue(),'隔离加密测试');
      assert.equal(fixture.store()['lake-demo'],undefined);
      await reader.close();await writer.close();
    } finally {await fixture.close()}
    assert.deepEqual(errors,[]);
    console.log('PASS: layout, old home, navigation, theme round trips, encrypted note creation, lookup and burn, upload and reset, mixed documents, toolbar.');
  }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
