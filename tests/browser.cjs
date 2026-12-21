const {chromium}=require('playwright-core')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await browser.newPage({viewport:{width:1918,height:990}})
p.setDefaultTimeout(5000)
await p.goto('http://127.0.0.1:8765')
await p.setViewportSize({width:1918,height:990})
await p.getByText('SYSTEM ONLINE').waitFor()
await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({path:'.venv/prime.png'})
for(const width of [1440,1024,768,390]){
 await p.setViewportSize({width,height:850})
 if(await p.evaluate(()=>document.body.scrollWidth>innerWidth))throw Error('overflow')
}
await p.setViewportSize({width:1280,height:900})
await p.locator('#closeChat').click()
await p.locator('#queryInput').fill('Email demo@example.org')
await p.locator('#submitBtn').click()
await p.locator('#decisionBadge').getByText('REDACT').or(p.locator('#decisionBadge.REDACT')).first().waitFor()
await p.locator('#chatBtn').click()
await p.fill('#chatInput','What is Prime?')
await p.click('#sendMessage')
await p.getByText('Prime checks text locally',{exact:false}).waitFor()
await p.click('#closeChat')
await p.getByText('Evaluation Lab',{exact:true}).first().click()
await p.getByText('Hybrid detection',{exact:true}).waitFor()
await p.click('#access')
await p.getByPlaceholder('Username').fill('demo'+Date.now())
await p.getByPlaceholder('Password').fill(require('crypto').randomUUID())
await p.getByText('Create organization').click()

await p.getByText('Process →').click()
await p.getByText('Payload matches protected text').waitFor()
for(const width of [1440,1280,1024,768,390]){
 await p.setViewportSize({width,height:900})
 console.log(width,await p.evaluate(()=>document.body.scrollWidth))
 if(width===1280) await p.screenshot({path:'.venv/ui.png'})
}
await p.setViewportSize({width:1280,height:900})
for (const button of await p.locator('nav button').all()){
 await button.click()
 await p.waitForFunction(()=>document.querySelector('#notice').textContent!=='Working…')
 const err=await p.locator('#notice').textContent()
 if(err)throw Error(err)
 console.log(await p.locator('#title').textContent())
}
await p.goto('file:///'+require('path').resolve('browser-extension/popup.html').replaceAll('\\','/'))
await p.fill('#promptBox','demo@example.org')
await p.click('#local')
if(await p.inputValue('#preview')!=='[CHECK]')throw Error('local mask')
}finally{await browser.close()}
})()
