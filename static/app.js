const $=id=>document.getElementById(id), view=$('view'), nav=document.querySelector('nav')
let token='',profile,health
const pages=['Overview','Secure AI Playground','Live Request Monitor','Document Inspector','Policy Studio','Model Management','Incident Center','Audit Explorer','Evaluation Lab','Users and Roles','Integrations','Settings']
const samples=['Explain how solar power works.','Prepare an email for employee Example Person.','password=fictional-demo','Confidential internal roadmap','Possibly sensitive file','Send to demo@example.org','PAN ABCDE0000Z','నా పేరు ఉదాహరణ','मेरा नाम उदाहरण']
function el(parent,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n}
function card(title,wide=false){const c=el(view,'div','','card'+(wide?' wide':''));el(c,'h3',title);return c}
function field(c,label,type='text'){let n=el(c,'input');n.placeholder=label;n.type=type;n.setAttribute('aria-label',label);return n}
function choice(c,items){const s=el(c,'select');items.forEach(x=>el(s,'option',x));return s}
function button(c,label,fn,cls=''){const b=el(c,'button',label,cls);b.onclick=async()=>{b.disabled=true;$('notice').textContent='Working…';try{await fn();$('notice').textContent=''}catch(e){$('notice').textContent=e.message}finally{b.disabled=false}};return b}
async function api(path,data){
 const form=data instanceof FormData
 const r=await fetch('/'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,...form?{}:{'Content-Type':'application/json'}},body:form?data:JSON.stringify(data)})
 if(r.status===401 && token){location.reload();throw Error('Session expired.')}
 if(!r.ok)throw Error(({401:'Check your name and password.',429:'Too many attempts. Try again in a minute.',403:'Your role cannot perform this action.',422:'Check the input or file format.',409:'That name is taken. Choose a different name.'})[r.status]||'Service unavailable • '+r.status)
 return r.json()
}
function show(c,x){return el(c,'pre',typeof x==='string'?x:JSON.stringify(x,null,2))}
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
 if(r.payload){el(out,'small','CAPTURED MOCK HTTP BODY');show(out,r.payload);el(out,'p',r.payload.prompt===r.protected?'Payload matches protected text':'Mismatch')}
 el(out,'small','RESULT');show(out,r.response);el(out,'p','Local scan → '+r.state+' → '+r.status+' · '+r.model_used+' · '+r.audit_id)
 }
 button(row,'Analyze',()=>run(false));button(row,'Process →',()=>run(true),'primary')
 el(c,'p','Mock mode captures an in-process HTTP request. Local-only requests require Ollama.')
 const faq=field(c,'Ask PRIME about privacy');button(c,'Ask PRIME',async()=>show(c,(await api('chat',{message:faq.value})).response))
}
async function openPage(i){
 if(!token)throw Error('Sign in first.')
 view.replaceChildren();$('title').textContent=pages[i];Array.from(nav.children).forEach((n,j)=>n.classList.toggle('active',j===i))
 if(compact.matches)setMenu(false)
 window.scrollTo(0,0)
 if(i===1)return playground()
 if(i===0){
 const d=await api('audit/stats')
 for(const [label,n] of Object.entries({'Events':d.total_events,'Sensitive':d.sensitive,'Mean latency (ms)':d.mean_ms.toFixed(2),...d.decisions}))el(card(label),'strong',n,label)
 if(d.recommendations.length)show(card('Suggested reviews'),d.recommendations)
 let c=card('Entity distribution',true);if(!Object.keys(d.entities).length)el(c,'p','No findings yet.')
 for(const [k,v] of Object.entries(d.entities)){el(c,'div',k+' • '+v);let m=el(c,'meter');m.max=d.total_events;m.value=v}
 }
 if(i===2||i===7){
 let c=card('Latest events',true);button(c,'Refresh',()=>openPage(i));button(c,'Verify integrity',async()=>show(c,await api('audit/verify')))
 let data=(await api('audit/recent')).entries
 if(!data.length)el(c,'p','No events yet.')
 for(const x of data){el(c,'hr');el(c,'b',x.decision+'   '+new Date(x.timestamp*1000).toLocaleString(),x.decision);el(c,'p',x.reason||'Policy change');el(c,'code',x.audit_id||x.version)}
 }
 if(i===3){
 const c=card('Extract locally • text exports only',true),f=field(c,'Document','file')
 el(c,'p','PDF, DOCX, CSV, TXT and images under 1.9 MB. Check extraction manually. Images require server OCR.')
 button(c,'Inspect',async()=>{const data=new FormData();data.append('file',f.files[0]);const rows=await api('inspect',data)
 show(c,rows.map(x=>[x.page,x.decision,x.protected]));if(rows.every(x=>x.protected))button(c,'Download protected text',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(x=>x.protected).join('\n')]));a.download='protected.txt';a.click();URL.revokeObjectURL(a.href)})})
 }
 if(i===4){
 const c=card('Organization rules',true),templates={'Healthcare':'diagnosis','Indian SME':'employee','Education':'student','Software':'secret','Finance':'upi','Custom':'email'},s=choice(c,Object.keys(templates)),t=el(c,'textarea')
 const fill=p=>t.value=JSON.stringify(p,null,2)
 s.onchange=()=>fill({days:7,rules:[{entity:templates[s.value],decision:'REVIEW',priority:1}]});s.onchange()
 for(const a of ['simulate','draft','publish'])button(c,a,async()=>{let x=await api('policies/'+a,JSON.parse(t.value));if(a==='simulate')show(c,x);else await openPage(i)})
 for(const v of await api('policies')){el(c,'hr');button(c,'Load v'+v.id+(v.published?' • published':' • draft'),()=>fill({days:v.days,rules:v.rules}))}
 }
 if(i===6)for(const table of ['incidents','review_requests']){
 const c=card(table.replace('_',' ')),list=await api('cases/'+table)
 if(!list.length)el(c,'p','Queue empty')
 for(const x of list){el(c,'hr');el(c,'b',x.risk+' • '+x.resolution);el(c,'p',x.reason);if(x.timeline)show(c,x.timeline)
 if(['PENDING','INVESTIGATING'].includes(x.resolution)){const note=choice(c,['verified','false positive','restricted','pending evidence'])
 for(const status of table==='incidents'?['INVESTIGATING','RESOLVED']:['APPROVED','REJECTED'])button(c,status,async()=>{await api('cases/'+table+'/'+x.id,{status,note:note.value});await openPage(i)})}}
 }
 if(i===8){
 const report=await api('evaluation')
 const panel=card('Evaluation Lab · 600 held-out synthetic prompts',true)
 el(panel,'p','These scores reflect narrow synthetic templates. They do not predict real-world accuracy.')
 for(const [key,label] of [['baseline','Original patterns'],['context_rules','Context rules'],['hybrid','Hybrid detection']]){
  const v=report.test[key]
  el(panel,'h3',label)
  el(panel,'p',[(100*v.recall).toFixed(1)+'% recall',(100*v.precision).toFixed(1)+'% precision',v.p95_ms.toFixed(2)+' ms p95'].join(' · '))
  const bar=el(panel,'meter');bar.max=1;bar.value=v.recall;bar.setAttribute('aria-label',label+' recall')
 }
}
 if(i===9){let c=card('Members');show(c,await api('members'));const n=field(c,'Username'),p=field(c,'Temporary password','password'),r=choice(c,['employee','analyst','admin','auditor']);button(c,'Add member',async()=>{await api('members/'+r.value,{name:n.value,password:p.value});await openPage(i)})}
 if(i===11){const c=card('Recovery');button(c,'Generate replacement recovery code',async()=>{const r=await api('recovery-code',{});show(c,r.one_time_code)})}
 if([5,10,11].includes(i)){show(card('Server configuration • read only'),health);el(card('Workspace'),'p','One organization per account. Local Ollama uses loopback. CascadeFlow requires explicit server activation. Provider connectivity unverified. Manual extension available in browser-extension/.')}
}
const compact=matchMedia('(max-width: 1024px)')
function setMenu(open){
 const drawer=compact.matches && open
 document.body.classList.toggle('fold',compact.matches?open:!open)
 $('menu').setAttribute('aria-expanded',String(open))
 $('shade').hidden=!drawer
 document.querySelector('main').inert=drawer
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
pages.forEach((p,i)=>button(nav,p,()=>openPage(i)))
$('search').oninput=e=>Array.from(nav.children).forEach(n=>n.hidden=!n.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
