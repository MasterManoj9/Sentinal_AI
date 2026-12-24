const library={
 'Student information':'Student Example Person, student ID 123456.',
 'Employee onboarding':'Welcome employee Example Person at demo@example.org.',
 'Customer details':'Customer Alex Sample, phone 9876543210.',
 'Healthcare summary':'Patient Example Person, diagnosis: Type 2 Diabetes.',
 'Multiple findings':'Email demo@example.org and employee Alex Sample.',
 'Mixed languages':'నా పేరు ఉదాహరణ, मेरा नाम उदाहरण. Email demo@example.org.',
 'Business strategy':'Confidential acquisition strategy.',
 'Developer credential':'api_key=fictional-demo'
}
for(const [label,query] of Object.entries(library)){
 samples.push(query);el($('example'),'option',label)
}
$('toggleLinks').onclick=()=>$('toggleLinks').setAttribute('aria-expanded',String($('links').classList.toggle('open')))
$('links').onclick=()=>{if($('links').classList.contains('open'))$('toggleLinks').click()}
for(const [i,title,description] of [
 [3,'Detect sensitive information','Find names, health details, contact information and Indian identifiers.'],
 [4,'Block credentials','Stop recognized passwords, tokens and private keys before inference.'],
 [1,'Keep the task intact','Replace repeated names with consistent placeholders.'],
 [5,'Restrict destinations','Keep confidential requests on the server’s local model when available.'],
 [11,'Apply workspace rules','Simulate changes before publishing role-specific policies.'],
 [7,'Check decision history','Verify the sequence of signed audit records.']
]){
 const c=el($('features'),'div');icon(c,paths[i]);el(c,'strong',title);el(c,'span',description)
}
function disclosure(c,title,copy){
 const d=el(c,'details');el(d,'summary',title);if(copy)el(d,'p',copy);return d
}
Object.entries({
 '01   Input':'The application server receives the text you submit. Use fictional data.',
 '02   Detection':'Server-side patterns and contextual rules locate likely sensitive spans.',
 '03   Policy':'The guest gate uses default rules. Signed-in requests also use workspace restrictions.',
 '04   Decision':'Allow, redact, block, require local processing or hold for review.',
 '05   Processing':'Guests use an isolated mock. Eligible workspace requests can use approved providers.',
 '06   Response':'The gateway checks model responses before display. Detection can miss sensitive information.',
 '07   Audit':'Workspaces record decision metadata. Guest previews create no workspace records.'
}).forEach(([title,copy])=>disclosure($('pipeline'),title,copy))
function duration(v){return !Number.isFinite(v)||v<=0?'Not measured':v<1?'<1 ms':v.toFixed(1)+' ms'}
function download(name,data){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function action(c,label,fn){
 const b=el(c,'button',label)
 b.onclick=async()=>{b.disabled=true;try{await fn(b)}catch{el(c,'p','Action unavailable. Check permissions and retry.','error')}finally{b.disabled=false}}
 return b
}
function report(c,text,r,elapsed,main=false){
 c.replaceChildren()
 const head=el(c,'div','','row between')
 const tag=el(head,'strong',r.decision,r.decision)
 icon(tag,paths[r.decision==='BLOCK'?6:4])
 if(main)tag.id='decisionBadge'
 el(head,'span',pretty(r.risk)+' risk · '+duration(r.latency_ms)+' backend')
 el(c,'p',r.reason)
 const pair=el(c,'div','','comparison'),left=el(pair,'div'),right=el(pair,'div')
 if(sessionStorage.getItem('hide')==='yes'){
  left.hidden=true;action(c,'Reveal original',b=>{left.hidden=false;b.remove()})
 }
 el(left,'small','ORIGINAL');el(right,'small','PROTECTED REQUEST')
 const box=el(left,'pre'),chars=Array.from(text)
 let pos=0
 for(const [a,b] of r.spans){
  if(b<=pos)continue
  if(a>pos)box.append(chars.slice(pos,a).join(''))
  el(box,'mark',chars.slice(Math.max(pos,a),b).join(''));pos=b
 }
 box.append(chars.slice(pos).join(''));show(right,r.protected||'Withheld')
 const dest=r.payload?'Isolated mock':r.status==='local'?'Server Ollama':r.model_used&&r.model_used!=='none'?r.model_used:'No confirmed destination'
 line(c,'Processing',pretty(r.status)+' · '+dest)
 if(r.status==='withheld')el(c,'p','External inference withheld. '+r.response)
 else if(r.response)el(c,'p',r.response)
 const details=disclosure(c,r.entity_count+' detected · '+(r.redacted?r.entity_count:0)+' masked')
 for(const f of r.findings)line(details,pretty(f.classification),pretty(f.domain)+' · '+f.sensitivity+' · '+Math.round(f.confidence*100)+'% rule confidence')
 if(r.protected&&['ALLOW','REDACT'].includes(r.decision)){
  const row=el(c,'div','','row')
  action(row,'Copy protected text',async b=>{await navigator.clipboard.writeText(r.protected);b.textContent='Copied'})
  action(row,'Download decision',()=>download('decision.txt',[r.decision,r.reason,dest,...r.findings.map(f=>f.classification)].join('\n')))
 }
 if(r.payload){
  const d=disclosure(c,'Captured mock provider request')
  show(d,JSON.stringify(r.payload,null,2))
  el(d,'p',r.payload.prompt===r.protected?'Payload matches protected text':'Payload mismatch')
 }
 const tech=disclosure(c,'Processing timeline · '+r.policy)
 for(const [key,v] of Object.entries(r.timings))line(tech,pretty(key),duration(v))
 line(tech,'Browser round trip',duration(elapsed))
 if(r.audit_id)line(tech,'Audit reference',r.audit_id)
 else el(tech,'p','Guest preview. No workspace audit record.')
}
let generation=0
function resetGate(){
 generation++
 $('count').textContent=$('queryInput').value.length+' / 1600'
 $('resultArea').replaceChildren();$('resultArea').classList.remove('active')
 $('submitBtn').disabled=false;$('btnText').textContent='Analyze and protect →'
}
$('example').onchange=e=>{
 $('queryInput').value=samples[e.target.selectedIndex-1]||''
 resetGate();$('queryInput').focus()
}
$('queryInput').oninput=()=>{$('example').selectedIndex=0;resetGate()}
$('clear').onclick=()=>{$('example').selectedIndex=0;$('example').onchange({target:$('example')})}
$('submitBtn').onclick=async()=>{
 const query=$('queryInput').value,c=$('resultArea')
 if(!query.trim()||$('submitBtn').disabled){$('queryInput').focus();return}
 const run=++generation,start=performance.now()
 $('submitBtn').disabled=true;$('btnText').textContent='Checking prompt…'
 c.replaceChildren()
 try{
  const r=await api('guest/query',{query})
  if(run!==generation)return
  report(c,query,r,performance.now()-start,true)
  action(c,'Reset analysis',resetGate)
 }catch(e){if(run===generation)c.textContent=e.message}
 finally{if(run===generation){
  $('submitBtn').disabled=false;$('btnText').textContent='Analyze and protect →'
  c.classList.add('active');c.scrollIntoView({block:'nearest'})
 }}
}
let exampleRun=0
for(const [label,index] of Object.entries({Software:16,Education:9,Healthcare:12,Finance:6,Corporate:15})){
 action($('industries'),label,async()=>{
  const n=++exampleRun,t=samples[index],start=performance.now()
  $('exampleResult').textContent='Checking…'
  const r=await api('guest/query',{query:t})
  if(n===exampleRun)report($('exampleResult'),t,r,performance.now()-start)
 })
}
function renderMetrics(c,r,full=false){
 const h=r.test.hybrid,pct=n=>Number.isFinite(n)?(n*100).toFixed(1)+'%':'Not measured'
 const size=v=>v.tp+v.tn+v.fp+v.fn
 el(c,'p',r.version+' · '+r.date.slice(0,10)+' · '+(size(h)+size(r.dev.hybrid))+' synthetic prompts · '+size(h)+' held out')
 for(const [key,label] of Object.entries({baseline:'Original patterns',context_rules:'Context rules',hybrid:'Hybrid detection'})){
  const v=r.test[key]
  line(c,label,pct(v.precision)+' precision · '+pct(v.recall)+' recall · '+pct(v.f1)+' F1')
  const m=el(c,'meter');m.max=1;m.value=v.f1;m.setAttribute('aria-label',label+' F1')
  if(full){
   const d=disclosure(c,'Details · '+label)
   line(d,'False positives / negatives',pct(v.fpr)+' / '+pct(v.fnr))
   line(d,'True positives / negatives',v.tp+' / '+v.tn)
   line(d,'False positive / negative counts',v.fp+' / '+v.fn)
   line(d,'Median / p95',duration(v.median_ms)+' / '+duration(v.p95_ms))
   line(d,'Exact entity recall',pct(v.entity_recall))
   for(const [g,x] of Object.entries(v.groups))line(d,pretty(g),size(x)+' examples · F1 '+pct(x.f1))
  }
 }
 if(full){
  line(c,'Redaction completeness',pct(h.completeness))
  line(c,'Context preservation',pct(h.context_preservation))
  line(c,'Policy accuracy',pct(h.policy_accuracy))
  line(c,'Routing correctness',pct(h.routing_accuracy))
 }
 el(c,'p','Stored results from narrow synthetic templates. These scores do not predict real-world accuracy.')
}
for(const [title,copy,id] of [
 ['Server-side checks','Your browser sends prompts to the API. Patterns and contextual rules check personal, contact, health, financial, educational, government, network, credential and confidential information. Detection can miss details.'],
 ['Destinations','Guests use an in-process simulation. Workspaces may send approved requests to configured providers. Local means the application server’s Ollama service, not your device.'],
 ['Accounts and retention','Sign in with a name and password or configured Google identity. Workspace decision memory defaults to seven days. Audit metadata, incident records and policy history persist separately. Guest checks create no workspace audit records.'],
 ['Audit integrity','Each signed event links to its predecessor. Verification can detect changes in retained records. An independent checkpoint is needed to detect truncation.'],
 ['Evaluation methodology','The stored report compares structured patterns, contextual rules and combined detection on synthetic development and held-out examples. Examples share templates. Exact entity recall includes full original labels, even where a language cue should be preserved.','method'],
 ['Demo terms and limitations','Use fictional inputs only. No guarantee of complete detection or regulatory certification. Check extracted text manually. For private security concerns contact the repository maintainer without posting secrets or personal data.','terms']
]){
 const d=disclosure($('trustInfo'),title,copy)
 if(id)d.id=id
}
function revealAnchor(){
 const node=document.getElementById(location.hash.slice(1))
 if(node?.tagName==='DETAILS')node.open=true
}
window.addEventListener('hashchange',revealAnchor);revealAnchor()
const metricsReady=api('benchmarks').then(r=>{
 renderMetrics($('metrics'),r)
 el($('trustInfo'),'p','Evaluation updated '+r.date+' · '+r.version)
 return r
}).catch(()=>{$('metrics').textContent='Stored evaluation unavailable.'})
const tourSteps=[
 ['Clean request',0],['Employee onboarding',10],['Indian tax identifier',6],['Developer credential',16],
 ['Telugu and Hindi',14],['Server-only processing',3],['Human review',4],['Inspect the mock capture',5],['Session history and evaluation',null]
]
let tourRevision=0
const trail=new Map()
async function tour(index){
 const n=++tourRevision,c=$('steps')
 c.replaceChildren()
 const [title,id]=tourSteps[index]
 el(c,'small','STEP '+(index+1)+' / '+tourSteps.length+' · SYNTHETIC')
 el(c,'h3',title)
 const controls=el(c,'div','','row'),output=el(c,'div')
 if(index>0)action(controls,'Previous',()=>tour(index-1))
 if(index<8)action(controls,'Next',()=>tour(index+1))
 action(controls,'Pause',b=>{
  output.hidden=!output.hidden;b.textContent=output.hidden?'Resume':'Pause'
  for(const item of controls.children)if(['Previous','Next'].includes(item.textContent))item.disabled=output.hidden
 })
 action(controls,'Restart',()=>{trail.clear();return tour(0)})
 function exit(){tourRevision++;trail.clear();c.replaceChildren();$('startTour').hidden=false}
 action(controls,'Exit',exit)
 action(controls,'Try manually',()=>{exit();location.hash='gate';$('queryInput').focus()})
 c.scrollIntoView({block:'start'})
 if(id===null){
  el(output,'p','Temporary demonstration history · actual results in this tab only')
  for(const [i,r] of trail)line(output,tourSteps[i][0],r.decision+' · '+r.status)
  const metrics=await metricsReady
  if(metrics)renderMetrics(output,metrics)
  else empty(output,'Evaluation unavailable.')
  return
 }
 output.textContent='Checking…'
 try{
  const start=performance.now(),r=await api('guest/query',{query:samples[id]})
  if(n!==tourRevision)return
  trail.set(index,r);report(output,samples[id],r,performance.now()-start)
  if(index===6)el(output,'p','Authorized reviewers decide workspace cases. Approval does not automatically send text.')
  if(index===7&&r.payload)output.querySelectorAll('details')[1].open=true
 }catch{output.textContent='Unable to run this step.';action(output,'Retry',()=>tour(index))}
}
$('startTour').onclick=()=>{$('startTour').hidden=true;tour(0)}
for(const i of [0,1,3,4,7,8]){
 const b=action($('previewButtons'),pages[i],button=>{
  for(const node of $('previewButtons').children)node.setAttribute('aria-pressed',String(node===button))
  $('previewImage').src='/assets/preview-'+(i?'workspace-'+i:'overview')+'.png'
  $('previewImage').alt='Synthetic workspace · '+pages[i]
 })
 b.setAttribute('aria-pressed',String(i===0))
}
