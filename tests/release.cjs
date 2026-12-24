const assert=require('node:assert/strict')
const {chromium,webkit}=require('playwright-core')
;(async()=>{
 const browser=process.env.TEST_BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const p=await browser.newPage({reducedMotion:'reduce',acceptDownloads:true})
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>errors.push(e.message))
 const by=s=>p.getByText(s,{exact:true}).filter({visible:true}).first()
 const click=async s=>by(s).click()
 const nav=async i=>{await p.locator('nav button').nth(i).click();await p.waitForFunction(()=>!document.querySelector('#notice').textContent)}
 const screen=async name=>{if(!process.env.TEST_BROWSER)await p.screenshot({path:'docs/v2.1/'+name+'.png'})}
 const sizes=[[1920,1080],[1440,900],[1366,768],[1280,800],[1024,768],[768,1024],[430,932],[390,844],[360,800]]
 const check=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.goto('http://127.0.0.1:8765')
 await by('SYSTEM ONLINE').waitFor()
 console.log('load ms',await p.evaluate(()=>performance.getEntriesByType('navigation')[0].duration))
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});await check()
  if(width===1366||width===390)await screen('home-'+width)
 }
 await p.click('#toggleLinks');await p.click('#links [href="#trust"]');await by('Where your information goes').waitFor()
 await p.click('#startTour')
 for(let i=0;i<8;i++){
  await p.locator('#steps strong').waitFor()
  if(i===0){await click('Pause');await click('Resume')}
  await click('Next')
 }
 await p.locator('#steps meter').first().waitFor()
 await check();await click('Restart');await p.locator('#steps strong').waitFor();await click('Exit')
 const expected=['ALLOW','REDACT','BLOCK','LOCAL_ONLY','REVIEW','REDACT','BLOCK','REDACT','REDACT','REDACT','REDACT','REDACT','REDACT','REDACT','REDACT','LOCAL_ONLY','BLOCK']
 for(const [i,decision] of expected.entries()){
  await p.selectOption('#example',{index:i+1})
  assert.equal(await p.locator('#decisionBadge').count(),0)
  await p.click('#submitBtn')
  assert.equal(await p.locator('#decisionBadge').innerText(),decision,'sample '+i)
  await check()
 }
 await p.click('#clear');assert.equal(await p.inputValue('#queryInput'),'')
 await p.setViewportSize({width:1366,height:768})
 await p.route('**/guest/query',async route=>{await new Promise(r=>setTimeout(r,350));await route.continue()})
 await p.fill('#queryInput','Hello');await p.click('#submitBtn');await p.fill('#queryInput','Changed')
 await p.waitForTimeout(700);assert.equal(await p.locator('#decisionBadge').count(),0)
 await p.unroute('**/guest/query')
 await p.selectOption('#example',{index:11});await p.click('#submitBtn')
 await p.locator('#decisionBadge').waitFor()
 await screen('comparison')
 if(!process.env.TEST_BROWSER){
  await p.context().grantPermissions(['clipboard-read','clipboard-write'])
  await click('Copy protected text');await by('Copied').waitFor()
  assert.ok((await p.evaluate(()=>navigator.clipboard.readText())).includes('[PERSON_01]'))
 }
 await p.click('#join')
 const name='Test '+Date.now(),pass=require('crypto').randomUUID()
 await p.fill('#username',name);await p.fill('#password',pass);await p.fill('#confirmPass','wrong')
 await p.click('#submitAuth');await by('Passwords must match.').waitFor()
 await p.fill('#confirmPass',pass);await p.click('#submitAuth')
 await by('Analyze').waitFor();await p.reload();await by('Analyze').waitFor()
 await p.fill('#view textarea','password=fictional-demo');await click('Analyze');await by('BLOCK').waitFor()
 await nav(6);await p.locator('#view summary').first().click();await click('Investigating');await by('Investigating').waitFor()
 await nav(3);await p.locator('#view input[type=file]').setInputFiles({name:'test.txt',mimeType:'text/plain',buffer:Buffer.from('Contact demo@example.org')})
 const start=Date.now()
 await click('Inspect document');await by('Download protected text').waitFor()
 console.log('document ms',Date.now()-start)
 const [file]=await Promise.all([p.waitForEvent('download'),click('Download protected text')])
 assert.ok(require('fs').readFileSync(await file.path(),'utf8').includes('[EMAIL_01]'))
 await p.evaluate(()=>{URL.createObjectURL=()=>{throw Error('simulated download failure')}})
 await click('Download protected text');await p.getByText(/Download could not start/).waitFor()
 await nav(4);await click('Add rule');await click('Simulate');await by('Employee simulation').waitFor()
 await click('Save draft');await by('Draft').waitFor();await click('Load for preview')
 p.once('dialog',d=>d.accept());await click('Publish');await by('Active').waitFor()
 await nav(7);await click('Check integrity');await p.getByText(/Integrity check passed/).waitFor()
 await nav(0);await screen('overview')
 for(const i of [1,3,4,7,8]){
  await nav(i);await screen('workspace-'+i)
 }
 await nav(5);await click('Check local model')
 await p.waitForFunction(()=>!document.querySelector('#notice').textContent)
 await nav(2);await click('Pause updates');await click('Resume updates')
 await nav(9);await click('Create invitation');await p.getByText(/Pending/).first().waitFor()
 await nav(11);await click('Generate recovery code')
 await p.waitForFunction(()=>document.querySelector('#view strong')?.textContent.length>30)
 const code=await p.locator('#view strong').textContent()
 await p.click('#exit');await p.click('#access');await click('Forgot password?')
 const next=require('crypto').randomUUID()
 await p.fill('#username',name);await p.fill('#password',next);await p.fill('#confirmPass',next);await p.fill('#extraAuth',code)
 await p.click('#submitAuth');await by('Password changed. Sign in again.').waitFor().catch(async e=>{console.log(await p.locator('#loginError').textContent());throw e})
 await p.fill('#password',next);await p.click('#submitAuth');await by('Analyze').waitFor()
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  for(const i of [0,3,4,7,8]){
   if(width<=1024)await p.click('#menu')
   await nav(i);await check()
   if(width===390&&i===3)await screen('mobile-inspector')
  }
 }
 assert.equal(await p.locator('button:visible').evaluateAll(nodes=>nodes.filter(n=>!n.textContent.trim()&&!n.getAttribute('aria-label')).length),0)
 assert.deepEqual(errors,[])
 console.log('Release journeys passed')
 }finally{await browser.close()}
})()
