const $=id=>document.getElementById(id), view=$('view'), nav=document.querySelector('nav')
let token='',profile,health
const pages=['Overview','Secure AI Playground','Live Request Monitor','Document Inspector','Policy Studio','Model Management','Incident Center','Audit Explorer','Evaluation Lab','Users and Roles','Integrations','Settings']
const samples=['Explain how solar power works.','Prepare an email for employee Example Person.','password=fictional-demo','Confidential internal roadmap','Possibly sensitive file','Send to demo@example.org','PAN ABCDE0000Z','నా పేరు ఉదాహరణ','मेरा नाम उदाहरण']
function el(parent,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n}
function card(title,wide=false){const c=el(view,'div','','card'+(wide?' wide':''));el(c,'h3',title);return c}
function field(c,label,type='text'){let n=el(c,'input');n.placeholder=label;n.type=type;n.setAttribute('aria-label',label);return n}
function choice(c,items){const s=el(c,'select');s.setAttribute('aria-label',items[0]);items.forEach(x=>el(s,'option',x));return s}
function button(c,label,fn,cls=''){const b=el(c,'button',label,cls);b.onclick=async()=>{b.disabled=true;$('notice').textContent='Working…';try{await fn();if($('notice').textContent==='Working…')$('notice').textContent=''}catch(e){$('notice').textContent=e.message}finally{b.disabled=false}};return b}
async function api(path,data){
 const form=data instanceof FormData
 const r=await fetch('/'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,...form?{}:{'Content-Type':'application/json'}},body:form?data:JSON.stringify(data)})
 if(r.status===401 && token){sessionStorage.removeItem('sentinel.session');location.reload();throw Error('Session expired.')}
 if(r.status===401&&['reset','invitations/accept'].includes(path))throw Error('Code invalid, expired or already used. Check your name and code.')
 if(!r.ok && path==='inspect'){
  const detail=await r.json().catch(()=>({}))
  throw Error(({413:'Choose a file of 5 MB or less.',422:detail.detail||'This file could not be read.',403:'Your account cannot inspect documents.',503:'Inspection is temporarily unavailable. Retry after a moment.'})[r.status]||'Unable to inspect the file. Try again.')
 }
 if(!r.ok)throw Error(({401:'Check your name and password.',429:'Too many attempts. Try again in a minute.',403:'Your role cannot perform this action.',422:'Check the input or file format.',409:'That name is taken. Choose a different name.'})[r.status]||'Service unavailable • '+r.status)
 return r.json()
}
function show(c,x){return el(c,'pre',x)}
function playground(status){
 const c=card('Compose',true),out=card('Protection report',true)
 const s=choice(c,samples),q=el(c,'textarea');q.value=s.value;q.maxLength=10000;q.setAttribute('aria-label','Prompt')
 const model=choice(c,['Policy default',...status.models])
 const row=el(c,'div','','row'),count=el(c,'small')
 let runId=0
 function reset(){
  runId++;out.replaceChildren();el(out,'h3','Protection report')
  el(out,'p','Analyze a prompt to compare original and protected text.')
  count.textContent=q.value.length+' / 10000'
 }
 s.onchange=()=>{q.value=s.value;reset()};model.onchange=q.oninput=reset;reset()
 async function run(execute){
  if(!q.value.trim())return q.focus()
  const n=++runId,text=q.value,start=performance.now()
  out.textContent='Checking…'
  for(const b of row.children)b.disabled=true
  try{
   const r=await api('query',{query:text,execute,requested_model:model.selectedIndex?model.value:null})
   if(n===runId)report(out,text,r,performance.now()-start)
  }catch(e){if(n===runId)out.textContent=e.message}
  finally{for(const b of row.children)b.disabled=false}
 }
 button(row,'Analyze',()=>run(false));button(row,'Process →',()=>run(true),'primary')
 button(row,'Clear',()=>{q.value='';reset()})
 el(c,'p',status.mock?'Simulation uses a mock for eligible prompts. Local-only processing requires Ollama.':'Processing may send eligible text to approved models. Analyze only for a preview.')
 const faq=field(c,'Ask PRIME about privacy')
 const send=button(c,'Ask PRIME',async()=>{const message=faq.value.trim();if(message){
  const answer=await api('chat',{message});show(c,answer.response);faq.value=''
 }})
 faq.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)send.click()}
}
const compact=matchMedia('(max-width: 1024px)')
function setMenu(open){
 const drawer=compact.matches && open
 document.body.classList.toggle('fold',compact.matches?open:!open)
 $('menu').setAttribute('aria-expanded',String(open))
 $('shade').hidden=!drawer
 document.querySelector('main').inert=drawer
 $('menu').hidden=drawer
 if(drawer)$('dismiss').focus()
 else if($('sidebar').contains(document.activeElement) && !open)$('menu').focus()
}
$('menu').onclick=()=>setMenu($('menu').getAttribute('aria-expanded')!=='true')
$('dismiss').onclick=$('shade').onclick=()=>setMenu(false)
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!$('shade').hidden)setMenu(false)
})
compact.addEventListener('change',()=>setMenu(!compact.matches))
setMenu(!compact.matches)
$('exit').onclick=async()=>{try{await api('logout',{})}finally{sessionStorage.removeItem('sentinel.session');location.reload()}}

const paths=[
 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',
 'M2 12h5l3-9 4 18 3-9h5',
 'M14 2H5v20h14V7z M14 2v6h5 M8 12h8 M8 16h5',
 'M12 2l9 4v6q0 6-9 10-9-4-9-10V6z M8 12l3 3 5-6',
 'M12 2l10 5v10l-10 5-10-5V7z M2 7l10 5 10-5 M12 12v10',
 'M12 3L2 21h20z M12 9v5 M12 17v.5',
 'M3 5h12 M3 10h9 M3 15h5 M19 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M18 18l4 4',
 'M3 3v18h18 M7 17v-6 M12 17V5 M17 17V9',
 'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21v-2q0-4 8-4t8 4v2 M18 5q6 3 0 6 M20 15l2 3',
 'M9 14l6-6 M11 7l3-3a5 5 0 0 1 7 7l-3 3 M13 17l-3 3a5 5 0 0 1-7-7l3-3',
 'M4 6h6m4 0h6 M4 18h10m4 0h2 M4 12h2m4 0h10 M14 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
]
function icon(parent,path){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24')
 svg.setAttribute('aria-hidden','true')
 const line=document.createElementNS(svg.namespaceURI,'path')
 line.setAttribute('d',path);svg.append(line);parent.prepend(svg)
}
const administrators=()=>['owner','admin'].includes(profile.role)
function canView(i){
 if(!Number.isInteger(i))return false
 if(i===9)return administrators()
 if(profile.role==='employee')return ![0,2,6,7].includes(i)
 return profile.role!=='auditor'||![1,3].includes(i)
}
function configureNavigation(){
 nav.replaceChildren()
 pages.forEach((name,i)=>{
  if(!canView(i))return
  if([0,4,9].includes(i))el(nav,'small',i===0?'Workspace':i===4?'Governance':'Administration')
  const b=button(nav,name,()=>openPage(i));b.dataset.index=i;icon(b,paths[i])
 })
 document.querySelectorAll('.tool').forEach((tile,i)=>tile.hidden=!canView(i))
}
function pretty(v){return String(v??'').replaceAll('_',' ').toLowerCase().replace(/^./,x=>x.toUpperCase())}
function line(parent,label,value,cls=''){
 const row=el(parent,'div','','line')
 el(row,'span',label);el(row,'b',value,cls);return row
}
function badge(c,text){el(c,'span',pretty(text),'pill '+text)}
function select(c,label,values,current){
 const wrap=el(c,'label',label,'control')
 const node=el(wrap,'select')
 for(const [value,text] of Object.entries(values))el(node,'option',text).value=value
 if(current!==undefined)node.value=current
 return node
}
const date=t=>new Date(t*1000).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
function empty(c,message){el(c,'p',message,'empty')}
let revision=0, refreshTimer
async function openPage(i){
 clearInterval(refreshTimer)
 const request=++revision
 if(!canView(i))return
 if(compact.matches)setMenu(false)
 window.scrollTo(0,0)
 $('current').textContent=$('title').textContent=pages[i]
 $('summary').textContent=descriptions[i]
 for(const b of nav.querySelectorAll('button')){
  b.classList.toggle('active',Number(b.dataset.index)===i)
  b.setAttribute('aria-current',Number(b.dataset.index)===i?'page':'false')
 }
 view.replaceChildren()
 const routes=['audit/stats','workspace/status','audit/recent?limit=1000','workspace/status','policies','workspace/status',null,'audit/recent?limit=1000','evaluation','members','workspace/status','workspace/status']
 const panel=[overview,playground,events,inspector,policies,models,cases,events,evaluation,members,integrations,settings][i]
 $('notice').textContent='Loading…'
 try{
  const data=i===6?await Promise.all(['incidents','review_requests'].map(k=>api('cases/'+k))):routes[i]?await api(routes[i]):null
  if(request!==revision)return
  $('notice').textContent=''
  await panel(data,i)
 }catch(e){if(request===revision){$('notice').textContent=e.message;button(card('Unable to load '+pages[i]),'Retry',()=>openPage(i))}}
}
function overview(d){
 const range=card('Request activity · UTC',true),r=el(range,'div','','row')
 const period=choice(r,['All time','24 hours','7 days','30 days','Custom'])
 const from=field(r,'From','date'),to=field(r,'Through','date')
 from.hidden=to.hidden=true
 period.onchange=()=>{from.hidden=to.hidden=period.selectedIndex!==4}
 const charts=el(range,'div')
 button(r,'Apply range',async()=>{
  const custom=period.selectedIndex===4
  const since=custom?from.valueAsNumber/1000:Date.now()/1000-[1e12,86400,604800,2592000][period.selectedIndex]
  const until=custom?to.valueAsNumber/1000+86400:1e12
  if(!(since<until))throw Error('Choose a valid start and end date.')
  const next=await api('audit/stats?since='+since+'&until='+until)
  if(!range.isConnected)return
  draw(next)
 })
 function draw(d){
 for(const child of [...view.children])if(child!==range)child.remove()
 charts.replaceChildren()
 if(!d.total_events)empty(charts,'No requests in this period.')
 for(const [day,n] of Object.entries(d.daily).sort().slice(-30)){
  line(charts,day,n+' requests · '+(d.blocks[day]||0)+(d.blocks[day]===1?' block':' blocks'))
  const m=el(charts,'meter');m.max=Math.max(...Object.values(d.daily));m.value=n;m.setAttribute('aria-label',day+' requests')
 }
 const numbers=el(view,'div','','metrics wide')
 for(const [label,n] of Object.entries({'Requests':d.total_events,'Sensitive requests':d.sensitive,'Blocked':d.decisions.BLOCK||0,'Redacted':d.decisions.REDACT||0,'Local only':d.decisions.LOCAL_ONLY||0,'Pending now':d.pending,'Active incidents now':d.active,'Average time':duration(d.mean_ms)})){
  const c=el(numbers,'div','','card');el(c,'span',label);el(c,'strong',n)
 }
 const c=card('Decisions'),f=card('Detected categories')
 for(const key of ['ALLOW','REDACT','BLOCK','LOCAL_ONLY','REVIEW'])line(c,pretty(key),d.decisions[key]||0,key)
 if(!Object.keys(d.entities).length)empty(f,'No findings yet. Try a synthetic prompt in the Playground.')
 for(const [k,v] of Object.entries(d.entities)){line(f,pretty(k),v);const m=el(f,'meter');m.setAttribute('aria-label',pretty(k));m.max=d.total_events;m.value=v}
 if(d.recommendations.length){
  const r=card('Suggested reviews',true)
  for(const x of d.recommendations)el(r,'p',x.replaceAll('_',' '))
 }
 const providers=card('Processing outcomes',true)
 for(const [label,n] of Object.entries(d.destinations))line(providers,pretty(label),n)
 el(providers,'p','Historical usage. Provider connectivity is unverified until a live request succeeds.')
 drawFooter(providers)
 function drawFooter(c){button(c,'Model management',()=>openPage(5))}
}
draw(d)
}
function events(data,i){
 const monitor=i===2,c=card(monitor?'Recent requests':'Audit history',true),tools=el(c,'div','','row')
 const search=field(tools,'Search categories or references','search')
 const decision=choice(tools,['Any decision','ALLOW','REDACT','BLOCK','LOCAL_ONLY','REVIEW','POLICY','MEMBERSHIP'])
 const risk=choice(tools,['Any risk','low','moderate','high','critical'])
 const dest=choice(tools,['Any outcome','mock','processed','withheld','local','preview','unavailable','disabled'])
 const start=field(tools,'From date','date'),end=field(tools,'Through date','date')
 const actions=el(c,'div','','row'),info=el(c,'p'),integrity=el(c,'p'),list=el(c,'div'),pagers=el(c,'div','','row')
 let paused=sessionStorage.getItem('pause')==='yes',busy=false,page=0,filtered=[],updated=new Date()
 function render(){
  filtered=data.entries.filter(x=>(!monitor||!['MEMBERSHIP','POLICY'].includes(x.decision))&&
   (!decision.selectedIndex||x.decision===decision.value)&&(!risk.selectedIndex||x.risk===risk.value)&&
   (!dest.selectedIndex||x.status===dest.value)&&(!start.value||x.timestamp*1000>=start.valueAsNumber)&&
   (!end.value||x.timestamp*1000<end.valueAsNumber+86400000)&&
   [x.audit_id,x.reason,x.model_used,...x.categories].join(' ').toLowerCase().includes(search.value.toLowerCase()))
  page=Math.min(page,Math.max(0,Math.ceil(filtered.length/10)-1))
  list.replaceChildren()
  info.textContent='Updated '+updated.toLocaleTimeString()+' · '+filtered.length+' matches in latest '+data.entries.length+' records · Page '+(page+1)
  if(!filtered.length)empty(list,'No matching activity.')
  for(const x of filtered.slice(page*10,page*10+10)){
   const row=el(list,'details','','record'),title=el(row,'summary')
   badge(title,x.decision);el(title,'span',x.categories.map(pretty).join(', ')||x.reason||'Policy update');el(title,'time',date(x.timestamp))
   el(row,'p',x.reason||'Saved policy version '+x.version)
   if(x.status)line(row,'Processing',pretty(x.status)+' · '+(x.model_used||'Unknown'))
   if(x.risk)line(row,'Risk',pretty(x.risk))
   if(x.version!=null)line(row,'Policy version',x.version||'Default')
   if(x.latency_ms)line(row,'Duration',duration(x.latency_ms))
   if(x.audit_id)line(row,'Audit reference',x.audit_id)
  }
  prev.disabled=!page;next.disabled=(page+1)*10>=filtered.length
 }
 const prev=el(pagers,'button','Previous'),next=el(pagers,'button','Next')
 prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()}
 for(const n of tools.children)n.oninput=()=>{page=0;render()}
 async function refresh(){
  if(busy||!c.isConnected)return
  busy=true
  try{data=await api('audit/recent?limit=1000');updated=new Date();render()}
  catch{info.textContent='Update failed. Showing the last successful snapshot.'}
  finally{busy=false}
 }
 action(actions,'Refresh',refresh)
 if(monitor){
  action(actions,paused?'Resume updates':'Pause updates',b=>{paused=!paused;b.textContent=paused?'Resume updates':'Pause updates'})
  refreshTimer=setInterval(()=>{if(!paused&&!document.hidden&&!list.querySelector('[open]'))refresh()},15000)
 }else{
  action(actions,'Check integrity',async()=>{
   const r=await api('audit/integrity')
   integrity.textContent=(r.verified?'Integrity check passed':'Integrity failure')+' · '+r.records+' workspace records in scope · '+date(r.checked)+'. Checks the stored signature chain. Tail deletion requires an independent checkpoint.'
  })
  action(actions,'Export filtered metadata',()=>download('audit.json',JSON.stringify(filtered.map(({audit_id,decision,risk,timestamp,categories,status,version})=>({audit_id,decision,risk,timestamp,categories,status,version})),null,2)))
 }
 render()
}
function inspector(status){
 const c=card('Upload a document',true)
 const drop=el(c,'label','','drop')
 icon(drop,'M12 16V3 M6 9l6-6 6 6 M3 15v6h18v-6')
 const label=el(drop,'b','Drop a file here or browse files')
 const note=el(drop,'span','PDF, DOCX, TXT, CSV, PNG or JPG · Up to 5 MB')
 const f=field(drop,'Choose document','file');f.accept='.pdf,.docx,.txt,.csv,.png,.jpg,.jpeg'
 const info=el(c,'p','The server checks extracted text without sending the file to an AI model. Use synthetic files. Export is extracted TXT only. Native PDFs and DOCX files are unchanged. '+(status.ocr?'English image recognition is available.':'Image recognition is unavailable on this server.'))
 const error=el(c,'p','','error');error.role='alert'
 const result=card('Inspection results',true)
 let file=null
 function choose(next){
  file=next
  result.hidden=true;result.replaceChildren()
  label.textContent=file?.name||'Drop a file here or browse files'
  note.textContent=file?(file.size/1024).toFixed(1)+' KB':'PDF, DOCX, TXT, CSV, PNG or JPG · Up to 5 MB'
  error.textContent=!file?'':!file.size?'This file is empty.':file.size>5000000?'Choose a file of 5 MB or less.':!/\.(pdf|docx|txt|csv|png|jpe?g)$/i.test(file.name)?'Choose a supported document or image.':''
  run.disabled=!file||!!error.textContent
 }
 f.onchange=()=>choose(f.files[0])
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')}
 drop.ondragleave=()=>drop.classList.remove('drag')
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');if(!f.disabled)choose(e.dataTransfer.files[0])}
 const progress=el(c,'progress');progress.hidden=true;progress.setAttribute('aria-label','Inspecting document')
 const run=button(c,'Inspect document',async()=>{
  progress.hidden=false;f.disabled=true;error.textContent='';run.textContent='Inspecting…';result.hidden=true
  try{
   const body=new FormData();body.append('file',file)
   const rows=await api('inspect',body)
   result.replaceChildren();result.hidden=false
   el(result,'h3','Inspection results')
   const pages=new Set(rows.map(x=>x.page)).size
   el(result,'p',pages+' page'+(pages===1?'':'s')+' · '+rows.reduce((sum,x)=>sum+x.entity_count,0)+' matches')
   for(const [index,x] of rows.entries()){
    const part=el(result,'details','','record')
    part.open=index===0
    const h=el(part,'summary')
    badge(h,x.decision);el(h,'b','Page '+x.page+(pages!==rows.length?' · Section '+(index+1):''))
    el(h,'span',x.categories.map(pretty).join(', ')||'No categories detected')
    el(part,'p',pretty(x.risk)+' risk · '+x.reason);for(const f of x.findings)line(part,pretty(f.classification),pretty(f.domain))
    if(x.protected)show(part,x.protected)
   }
   if(rows.length&&rows.every(x=>x.protected&&['ALLOW','REDACT'].includes(x.decision))){
    el(result,'p','Review the extracted text for missed details. The original document is unchanged.')
    button(result,'Download protected text',()=>{
     try{download('protected.txt',rows.map(x=>x.protected).join('\n'))}
     catch{error.textContent='Download could not start. Check browser permissions and try again.'}
    },'primary')
   }else empty(result,'Export withheld because at least one section requires restricted handling.')
   result.scrollIntoView({block:'nearest'})
  }catch(e){error.textContent=e.message}
  finally{progress.hidden=true;f.disabled=false;run.textContent='Inspect document'}
 },'primary')
 choose(null)
}

const roles={owner:'Workspace manager',admin:'Administrator',analyst:'Analyst',employee:'Employee',auditor:'Auditor'}
function policies(data){
 const current=data.find(x=>x.published)
 const c=card('Workspace rules',true)
 const rules=el(c,'div'),edit=administrators()
 const days=field(el(c,'label','Decision history · days to keep (0–90)','control'),'Days','number')
 days.min=0;days.max=90;days.disabled=!edit
 const entities=['email','employee','student','secret','diagnosis','upi','employment','pan','phone','ssn','aadhaar','internal','employee_name','person_name','student_name','customer_name','doctor_name','patient_name','address','prescription','dob','account_number','gstin','ifsc','ip_address','medical_record_number']
 function add(x={}){
  const row=el(rules,'div','','row rule')
  const enabled=select(row,'Status',{on:'Enabled',off:'Disabled'},x.enabled===false?'off':'on')
  const entity=select(row,'Detection',Object.fromEntries([...new Set([...entities,x.entity].filter(Boolean))].map(k=>[k,pretty(k)])),x.entity)
  const action=select(row,'Action',{REVIEW:'Review',BLOCK:'Block',REDACT:'Redact',LOCAL_ONLY:'Local only'},x.decision)
  const role=select(row,'Applies to',{'*':'Everyone',owner:roles.owner,admin:roles.admin,employee:roles.employee,analyst:roles.analyst},x.role)
  const priority=field(el(row,'label','Priority','control'),'Priority','number');priority.value=x.priority??1
  row.read=()=>({enabled:enabled.value==='on',entity:entity.value,role:role.value,decision:action.value,priority:Number(priority.value)})
  if(edit)button(row,'Remove',()=>row.remove())
  else for(const n of [enabled,entity,action,role,priority])n.disabled=true
 }
 function loadVersion(x){
  rules.replaceChildren();days.value=x?.days??7
  for(const r of x?.rules||[])add(r)
  if(!rules.children.length&&!edit)empty(rules,'Default protections apply.')
 }
 loadVersion(current)
 if(edit){
  const controls=el(c,'div','','row')
  button(controls,'Add rule',()=>add())
  const output=el(c,'div')
  for(const [action,label] of Object.entries({simulate:'Simulate',draft:'Save draft',publish:'Publish'})){
   button(controls,label,async()=>{
    if(!days.value||!days.checkValidity())throw Error('Enter a number of days between 0 and 90.')
    if(action==='publish'&&!confirm('Replace workspace rules and remove decision memory older than '+days.value+' days? Audit history will remain.'))return
    const proposed=Array.from(rules.children,r=>r.read())
    const keys=new Map()
    for(const x of proposed.filter(x=>x.enabled)){
     const key=[x.entity,x.role,x.priority].join('/')
     if(keys.has(key)&&keys.get(key)!==x.decision)throw Error('Conflicting rules. Change the priority, role or action.')
     keys.set(key,x.decision)
    }
    const result=await api('policies/'+action,{days:Number(days.value),rules:proposed})
    if(action!=='simulate')return openPage(4)
    output.replaceChildren();el(output,'h3','Employee simulation')
    result.forEach((x,i)=>line(output,['Employee ID','Email','Confidential memo','Student number','Salary','UPI address'][i],pretty(x.decision),x.decision))
   },action==='publish'?'primary':'')
  }
  el(c,'p','Higher priorities run first. Publishing replaces the active rules and prunes older decision history.')
 }
 if(edit)button(c,'Compare with active version',()=>{
  const d=disclosure(c,'Proposed changes · '+days.value+' days vs '+(current?.days??7));d.open=true
  const describe=x=>pretty(x.entity)+' · '+pretty(x.decision)+' · '+(roles[x.role]||'Everyone')+' · priority '+x.priority+(x.enabled===false?' (disabled)':'')
  const before=(current?.rules||[]).map(describe),after=Array.from(rules.children,r=>describe(r.read()))
  for(const v of before)if(!after.includes(v))line(d,'Remove',v)
  for(const v of after)if(!before.includes(v))line(d,'Add',v)
  if(!d.querySelector('.line'))empty(d,'No rule changes.')
 })
 const history=card('Version history',true)
 if(!data.length)empty(history,'No saved versions yet. Default protections apply.')
 for(const v of data){
  const row=line(history,'Version '+v.id,v===current?'Active':v.published?'Previous':'Draft')
  button(row,edit?'Load for preview':'View rules',()=>{loadVersion(v);c.scrollIntoView()})
 }
}
function models(s){
 const c=card('Approved models')
 for(const name of s.models)line(c,name.split('/').slice(1).join('/')||name,pretty(name.split('/')[0]))
 const r=card('Routing')
 line(r,'Groq',s.mock?'Simulation':s.groq?'Configured · unverified':'Unavailable')
 line(r,'Ollama','Local only · unverified')
 const probe=line(r,'Local check','Not measured')
 if(administrators())button(r,'Check local model',async()=>{
  const x=await api('workspace/check-local',{})
  probe.lastChild.textContent=pretty(x.status)+' · '+date(x.checked)+' · '+duration(x.latency_ms)
 })
 line(r,'Inference',s.mock?'Simulation':'Provider mode')
 line(r,'CascadeFlow',s.cascade?'Enabled':'Off')
 el(r,'p','Local-only requests require Ollama. Provider availability is checked when a request runs.')
}
function cases(groups){
 groups.forEach((items,i)=>{
  const c=card(i?'Review requests':'Incidents')
  const filter=choice(c,['All cases','critical','high','moderate','low','PENDING','INVESTIGATING','RESOLVED','APPROVED','REJECTED','EXPIRED'])
  filter.onchange=()=>{for(const row of c.querySelectorAll('details'))row.hidden=!!filter.selectedIndex&&!row.dataset.tags.split(' ').includes(filter.value)}
  if(!items.length)empty(c,i?'No requests to review.':'No incidents recorded.')
  for(const x of items){
   const row=el(c,'details','','record'),h=el(row,'summary')
   row.dataset.tags=x.risk+' '+x.resolution
   el(h,'b','#'+x.id)
   line(row,'Categories',x.categories.map(pretty).join(', '))
   line(row,'Reviewer',!x.assigned?'Unassigned':x.assigned===profile.id?'You':'Workspace reviewer')
   line(row,'Updated',date(x.timeline?.at(-1)?.timestamp||x.timestamp))
   badge(h,x.resolution);el(h,'span',pretty(x.risk)+' risk');el(h,'time',date(x.timestamp))
   el(row,'p',x.reason)
   for(const t of x.timeline||[])line(row,date(t.timestamp),pretty(t.status)+' · '+t.note)
   if(profile.role!=='auditor'&&['PENDING','INVESTIGATING'].includes(x.resolution)){
    const note=choice(row,['verified','false positive','restricted','pending evidence'])
    for(const status of i?['APPROVED','REJECTED']:['INVESTIGATING','RESOLVED'])button(row,pretty(status),async()=>{
     await api('cases/'+(i?'review_requests':'incidents')+'/'+x.id,{note:note.value,status});await openPage(6)
    })
   }
  }
 })
}
function evaluation(report){
 const c=card('Stored synthetic evaluation',true)
 renderMetrics(c,report,true)
 action(c,'Download aggregate report',()=>download('evaluation.json',JSON.stringify(report,null,2)))
}
async function members(list){
 const c=card('Workspace members'),search=field(c,'Search members','search')
 const options={...roles};delete options.owner
 for(const x of list){
  const d=disclosure(c,(x.name.startsWith('Google:')?'Google account':x.name)+' · '+roles[x.role]+' · '+x.state)
  if(profile.role==='owner'&&x.role!=='owner'&&x.state!=='revoked'){
   const role=select(d,'Role',options,x.role),state=select(d,'Access',{active:'Active',suspended:'Suspend',revoked:'Revoke permanently'},x.state)
   button(d,'Save access',async()=>{
    if(!confirm('Apply this access change and end the member’s sessions? Revocation is permanent.'))return
    await api('access/'+x.id,{role:role.value,state:state.value});await openPage(9)
   })
  }else el(d,'p','Read-only membership.')
 }
 search.oninput=()=>{for(const d of c.querySelectorAll('details'))d.hidden=!d.firstChild.textContent.toLowerCase().includes(search.value.toLowerCase())}
 if(profile.role!=='owner')return
 const a=card('Invite a member'),role=select(a,'Role',options,'employee'),out=el(a,'pre')
 el(a,'p','Share the one-time code privately. It expires in 24 hours. The recipient chooses Use invitation during sign-in.')
 const invites=el(a,'div')
 async function refresh(){
  const items=await api('invitations');invites.replaceChildren()
  for(const x of items){
   const row=line(invites,roles[x.role]+' · '+date(x.expires),pretty(x.state))
   if(x.state==='pending')button(row,'Revoke',async()=>{
    if(confirm('Revoke this invitation?')){await api('invitations/revoke/'+x.reference,{});out.textContent='';await refresh()}
   })
  }
 }
 button(a,'Create invitation',async()=>{out.textContent=(await api('invitations',{role:role.value})).code;await refresh()},'primary')
 await refresh()
}
function integrations(s){
 const c=card('Connected services')
 line(c,'Google sign-in',s.google?'Configured':'Off')
 line(c,'Text recognition',s.ocr?'Available':'Unavailable')
 line(c,'Database',s.database)
 line(c,'Groq',s.groq?'Configured · unverified':'Off')
 line(c,'Ollama','Server loopback · unverified')
 line(c,'CascadeFlow',s.cascade?'Enabled · unverified':'Off')
 line(c,'Hindsight','Off for workspace requests')
 line(c,'Supabase',s.database==='PostgreSQL'?'PostgreSQL connected · host unverified':'Off')
 line(c,'Configuration checked',date(s.checked))
 const docs=el(c,'a','Setup documentation');docs.href='https://github.com/MasterManoj9/Sentinal_AI#readme'
 const b=card('Browser extension')
 el(b,'p','The optional browser extension checks text before submission. Install it manually from the project repository.')
}
function settings(s){
 const a=card('Your account')
 line(a,'Profile',profile.name.startsWith('Google:')?'Google account':profile.name)
 if(!profile.name.startsWith('Google:')){
  const old=field(a,'Current password','password'),next=field(a,'New password · 12+ characters','password')
  button(a,'Change password',async()=>{
   if(!confirm('Change password and end all sessions?'))return
   await api('password',{current:old.value,replacement:next.value});sessionStorage.removeItem('sentinel.session');location.reload()
  })
 }
 button(a,'Sign out everywhere',async()=>{
  if(confirm('End all of your sessions?')){await api('sessions/end',{});sessionStorage.removeItem('sentinel.session');location.reload()}
 })
 const prefs=card('This browser tab')
 for(const [key,label] of [['hide','Hide original text by default'],['pause','Pause live updates by default']]){
  const f=select(prefs,label,{no:'No',yes:'Yes'},sessionStorage.getItem(key)||'no')
  f.onchange=()=>sessionStorage.setItem(key,f.value)
 }
 const c=card('Account recovery')
 if(profile.name.startsWith('Google:')){c.hidden=true;el(a,'p','Manage account recovery with Google.')}
 el(c,'p','Codes expire after 30 days. Keep yours private. Generating a new code invalidates the previous one.')
 const code=el(c,'strong')
 button(c,'Generate recovery code',async()=>{code.textContent=(await api('recovery-code',{})).one_time_code})
 const b=card('Workspace storage')
 button(b,'Workspace retention policy',()=>openPage(4))
 line(b,'Database',s.database);line(b,'Storage',s.temporary?'Temporary':'Persistent')
 el(b,'p','Audit history records decisions and detected categories. Uploaded documents are processed on the server.')
}
