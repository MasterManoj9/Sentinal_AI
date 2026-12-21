const $=id=>document.getElementById(id), view=$('view'), nav=document.querySelector('nav')
let token='',profile,health
const pages=['Overview','Secure AI Playground','Live Request Monitor','Document Inspector','Policy Studio','Model Management','Incident Center','Audit Explorer','Evaluation Lab','Users and Roles','Integrations','Settings']
const samples=['Explain how solar power works.','Prepare an email for employee Example Person.','password=fictional-demo','Confidential internal roadmap','Possibly sensitive file','Send to demo@example.org','PAN ABCDE0000Z','నా పేరు ఉదాహరణ','मेरा नाम उदाहरण']
function el(parent,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n}
function card(title,wide=false){const c=el(view,'div','','card'+(wide?' wide':''));el(c,'h3',title);return c}
function field(c,label,type='text'){let n=el(c,'input');n.placeholder=label;n.type=type;n.setAttribute('aria-label',label);return n}
function choice(c,items){const s=el(c,'select');items.forEach(x=>el(s,'option',x));return s}
function button(c,label,fn,cls=''){const b=el(c,'button',label,cls);b.onclick=async()=>{b.disabled=true;$('notice').textContent='Working…';try{await fn();if($('notice').textContent==='Working…')$('notice').textContent=''}catch(e){$('notice').textContent=e.message}finally{b.disabled=false}};return b}
async function api(path,data){
 const form=data instanceof FormData
 const r=await fetch('/'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,...form?{}:{'Content-Type':'application/json'}},body:form?data:JSON.stringify(data)})
 if(r.status===401 && token){location.reload();throw Error('Session expired.')}
 if(!r.ok && path==='inspect'){
  const detail=await r.json().catch(()=>({}))
  throw Error(({413:'Choose a file of 5 MB or less.',422:detail.detail||'This file could not be read.',403:'Your account cannot inspect documents.',503:'Inspection is temporarily unavailable. Retry after a moment.'})[r.status]||'Unable to inspect the file. Try again.')
 }
 if(!r.ok)throw Error(({401:'Check your name and password.',429:'Too many attempts. Try again in a minute.',403:'Your role cannot perform this action.',422:'Check the input or file format.',409:'That name is taken. Choose a different name.'})[r.status]||'Service unavailable • '+r.status)
 return r.json()
}
function show(c,x){return el(c,'pre',x)}
function playground(){
 const c=card('01   /   Compose'),out=card('02   /   Protection report')
 const s=choice(c,samples),q=el(c,'textarea');q.value=s.value;s.onchange=()=>q.value=s.value
 const model=choice(c,['Policy default','ollama/llama3.1','groq/openai-gpt-oss-120b'])
 const row=el(c,'p','','row')
 el(out,'p','Analyze a prompt to compare the original and protected text here.')
 async function run(execute){
 out.replaceChildren()
 const text=q.value,r=await api('query',{query:text,execute,requested_model:model.selectedIndex?model.value:null})
 el(out,'strong',r.decision,r.decision);el(out,'p',[r.policy,r.risk,r.status,r.latency_ms+' ms'].join(' • '))
 el(out,'div',r.reason);el(out,'p',r.categories.join(' · '))
 el(out,'small','ORIGINAL');let box=el(out,'pre')
 Array.from(text).forEach((ch,i)=>el(box,r.spans.some(([a,b])=>i>=a&&i<b)?'mark':'span',ch))
 el(out,'small','PROTECTED');show(out,r.protected||'Withheld')
 if(r.payload){el(out,'small','TEXT RECEIVED BY MOCK PROVIDER');show(out,r.payload.prompt);el(out,'p',r.payload.prompt===r.protected?'Payload matches protected text':'Mismatch')}
 el(out,'small','RESULT');show(out,r.response);el(out,'p','Local scan → '+r.state+' → '+r.status+' · '+r.model_used)
 }
 button(row,'Analyze',()=>run(false));button(row,'Process →',()=>run(true),'primary')
 el(c,'p','Mock mode captures an in-process HTTP request. Local-only requests require Ollama.')
 const faq=field(c,'Ask PRIME about privacy');button(c,'Ask PRIME',async()=>show(c,(await api('chat',{message:faq.value})).response))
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
$('exit').onclick=async()=>{try{await api('logout',{})}finally{location.reload()}}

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
let revision=0
async function openPage(i){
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
 const routes=['audit/stats',null,'audit/recent','workspace/status','policies','workspace/status',null,'audit/recent','evaluation','members','workspace/status','workspace/status']
 const panel=[overview,playground,events,inspector,policies,models,cases,events,evaluation,members,integrations,settings][i]
 $('notice').textContent='Loading…'
 try{
  const data=i===6?await Promise.all(['incidents','review_requests'].map(k=>api('cases/'+k))):routes[i]?await api(routes[i]):null
  if(request!==revision)return
  $('notice').textContent=''
  panel(data,i)
 }catch(e){if(request===revision){$('notice').textContent=e.message;button(card('Unable to load '+pages[i]),'Retry',()=>openPage(i))}}
}
function overview(d){
 const numbers=el(view,'div','','metrics wide')
 for(const [label,n] of Object.entries({'Total events':d.total_events,'Sensitive requests':d.sensitive,'Blocked':d.decisions.BLOCK||0,'Average time':d.mean_ms.toFixed(1)+' ms'})){
  const c=el(numbers,'div','','card');el(c,'span',label);el(c,'strong',n)
 }
 const c=card('Decisions'),f=card('Detected categories')
 for(const key of ['ALLOW','REDACT','BLOCK','LOCAL_ONLY','REVIEW'])line(c,pretty(key),d.decisions[key]||0,key)
 if(!Object.keys(d.entities).length)empty(f,'No findings yet. Try a synthetic prompt in the Playground.')
 for(const [k,v] of Object.entries(d.entities)){line(f,pretty(k),v);const m=el(f,'meter');m.max=d.total_events;m.value=v}
 if(d.recommendations.length){
  const r=card('Suggested reviews',true)
  for(const x of d.recommendations)el(r,'p',x.replaceAll('_',' '))
 }
}
function events(data,i){
 const c=card(i===2?'Recent requests':'Audit history',true),tools=el(c,'div','','row')
 button(tools,'Refresh',()=>openPage(i))
 if(i===7){
  const status=el(c,'p')
  button(tools,'Check integrity',async()=>{const r=await api('audit/verify');status.textContent=r.verified?'Integrity check passed. The stored signatures match.':'Integrity check failed. Review the audit history.'})
 }
 const list=data.entries.filter(x=>i!==2||x.decision!=='POLICY')
 if(!list.length)empty(c,'No activity yet.')
 for(const x of list){
  const row=el(c,'details','','record'),title=el(row,'summary')
  badge(title,x.decision);el(title,'span',x.categories.map(pretty).join(', ')||x.reason||'Policy update');el(title,'time',date(x.timestamp))
  el(row,'p',x.reason||'Saved policy version '+x.version)
  if(x.status)line(row,'Processing',pretty(x.status))
  if(x.latency_ms!=null)line(row,'Duration',x.latency_ms+' ms')
  if(i===7&&x.audit_id)line(row,'Audit reference',x.audit_id)
 }
}
function inspector(status){
 const c=card('Upload a document',true)
 const drop=el(c,'label','','drop')
 icon(drop,'M12 16V3 M6 9l6-6 6 6 M3 15v6h18v-6')
 const label=el(drop,'b','Drop a file here or browse files')
 const note=el(drop,'span','PDF, DOCX, TXT, CSV, PNG or JPG · Up to 5 MB')
 const f=field(drop,'Choose document','file');f.accept='.pdf,.docx,.txt,.csv,.png,.jpg,.jpeg'
 const info=el(c,'p','The server checks extracted text without sending the file to an AI model. Use synthetic files. '+(status.ocr?'Image recognition is available.':'Image recognition is unavailable on this server.'))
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
 const run=button(c,'Inspect document',async()=>{
  f.disabled=true;error.textContent='';run.textContent='Inspecting…';result.hidden=true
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
    el(part,'p',x.reason)
    if(x.protected)show(part,x.protected)
   }
   if(rows.length&&rows.every(x=>x.protected&&['ALLOW','REDACT'].includes(x.decision))){
    el(result,'p','Review the extracted text for missed details. The original document is unchanged.')
    button(result,'Download protected text',()=>{
     const a=document.createElement('a')
     a.href=URL.createObjectURL(new Blob([rows.map(x=>x.protected).join('\n')],{type:'text/plain'}))
     a.download='protected.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    },'primary')
   }else empty(result,'Export withheld because at least one section requires restricted handling.')
   result.scrollIntoView({block:'nearest'})
  }catch(e){error.textContent=e.message}
  finally{f.disabled=false;run.textContent='Inspect document'}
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
 const entities=['email','employee','student','secret','diagnosis','upi','salary','pan','phone','ssn','aadhaar','confidential']
 function add(x={}){
  const row=el(rules,'div','','row rule')
  const entity=select(row,'Detection',Object.fromEntries([...new Set([...entities,x.entity].filter(Boolean))].map(k=>[k,pretty(k)])),x.entity)
  const action=select(row,'Action',{REVIEW:'Review',BLOCK:'Block',REDACT:'Redact',LOCAL_ONLY:'Local only'},x.decision)
  const role=select(row,'Applies to',{'*':'Everyone',owner:roles.owner,admin:roles.admin,employee:roles.employee,analyst:roles.analyst},x.role)
  const priority=field(el(row,'label','Priority','control'),'Priority','number');priority.value=x.priority??1
  row.read=()=>({entity:entity.value,role:role.value,decision:action.value,priority:Number(priority.value)})
  if(edit)button(row,'Remove',()=>row.remove())
  else for(const n of [entity,action,role,priority])n.disabled=true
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
    const result=await api('policies/'+action,{days:Number(days.value),rules:Array.from(rules.children,r=>r.read())})
    if(action!=='simulate')return openPage(4)
    output.replaceChildren();el(output,'h3','Employee simulation')
    result.forEach((x,i)=>line(output,['Employee ID','Email','Confidential memo','Student number','Salary','UPI address'][i],pretty(x.decision),x.decision))
   },action==='publish'?'primary':'')
  }
  el(c,'p','Higher priorities run first. Publishing replaces the active rules and prunes older decision history.')
 }
 const history=card('Version history',true)
 if(!data.length)empty(history,'No saved versions yet. Default protections apply.')
 for(const v of data){
  const row=line(history,'Version '+v.id,v===current?'Active':v.published?'Previous':'Draft')
  button(row,'View rules',()=>{loadVersion(v);c.scrollIntoView()})
 }
}
function models(s){
 const c=card('Approved models')
 for(const name of s.models)line(c,name.split('/').slice(1).join('/')||name,pretty(name.split('/')[0]))
 const r=card('Routing')
 line(r,'Inference',s.mock?'Simulation':'Provider mode')
 line(r,'CascadeFlow',s.cascade?'Enabled':'Off')
 el(r,'p','Local-only requests require Ollama. Provider availability is checked when a request runs.')
}
function cases(groups){
 groups.forEach((items,i)=>{
  const c=card(i?'Review requests':'Incidents')
  if(!items.length)empty(c,i?'No requests to review.':'No incidents recorded.')
  for(const x of items){
   const row=el(c,'details','','record'),h=el(row,'summary')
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
 const c=card('600 held-out synthetic prompts',true)
 el(c,'p','These scores measure performance on synthetic templates. Real-world accuracy may vary.')
 for(const [key,label] of Object.entries({baseline:'Original patterns',context_rules:'Context rules',hybrid:'Hybrid detection'})){
  const v=report.test[key]
  line(c,label,(100*v.recall).toFixed(1)+'% recall · '+(100*v.precision).toFixed(1)+'% precision · '+v.p95_ms.toFixed(2)+' ms p95')
  const m=el(c,'meter');m.max=1;m.value=v.recall;m.setAttribute('aria-label',label+' recall')
 }
}
function members(list){
 const c=card('Workspace members')
 for(const x of list)line(c,x.name.startsWith('Google:')?'Google account':x.name,roles[x.role])
 if(profile.role!=='owner')return
 const a=card('Add member'),n=field(a,'Name'),p=field(a,'Password','password'),r=select(a,'Access',roles,'employee')
 r.querySelector('[value=owner]').remove()
 button(a,'Add member',async()=>{await api('members/'+r.value,{name:n.value,password:p.value});await openPage(9)},'primary')
}
function integrations(s){
 const c=card('Connected services')
 line(c,'Google sign-in',s.google?'Configured':'Off')
 line(c,'Text recognition',s.ocr?'Available':'Unavailable')
 line(c,'Database',s.database)
 const b=card('Browser extension')
 el(b,'p','The optional browser extension checks text before submission. Install it manually from the project repository.')
}
function settings(s){
 const c=card('Account recovery')
 el(c,'p','Keep your code in a private place. Generating a new code invalidates the previous one.')
 const code=el(c,'strong')
 button(c,'Generate recovery code',async()=>{code.textContent=(await api('recovery-code',{})).one_time_code})
 const b=card('Workspace storage')
 line(b,'Database',s.database);line(b,'Storage',s.temporary?'Temporary':'Persistent')
 el(b,'p','Audit history records decisions and detected categories. Uploaded documents are processed on the server.')
}
