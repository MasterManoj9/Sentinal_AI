const login=$('login'), chat=$('chatWindow')
let pending=null
function showChat(open){
 chat.classList.toggle('open',open)
 $('chatBtn').setAttribute('aria-expanded',String(open))
}
showChat(innerWidth>=1890)
$('chatBtn').onclick=()=>showChat(!chat.classList.contains('open'))
$('closeChat').onclick=()=>showChat(false)
function workspace(open){
 $('landing').hidden=open
 $('workspace').hidden=!open
 $('primeTheme').media=open?'not all':'all'
 $('workTheme').media=open?'all':'not all'
 window.scrollTo(0,0)
}
$('backPrime').onclick=()=>workspace(false)
function protect(action,description){
 if(token)return action()
 pending=action
 $('intent').textContent=description
 $('loginError').textContent=''
 login.showModal()
 $('username').focus()
}
$('closeLogin').onclick=()=>login.close()
login.onclose=()=>{$('password').value='';$('code').value=''}
function enter(i){
 if(health?.workspace_ready===false){
  $('intent').textContent='This server is in guest mode. Organization tools require a configured audit key.'
  $('authForm').hidden=true
  login.showModal()
  return
 }
 protect(async()=>{
 workspace(true)
 $('gateMode').textContent=$('mode').textContent
 $('guestHint').textContent='Workspace request · Decisions are recorded'
 $('queryInput').maxLength=10000
 await openPage(i??(profile.role==='auditor'?7:1))
},'Sign in or create an organization to open the workspace.')
}
$('access').onclick=()=>enter()
$('authForm').onsubmit=async e=>{
 e.preventDefault()
 const action=e.submitter.value
 const data={name:$('username').value,password:$('password').value}
 $('loginError').textContent='Checking…'
 e.submitter.disabled=true
 try{
  if(action==='reset'){
   await api('reset',{...data,code:$('code').value})
   $('loginError').textContent='Password updated. Sign in to continue.'
   return
  }
  token=(await api('auth/'+action,data)).token
  profile=await api('me')
  $('identity').textContent=profile.name+' • '+profile.role+' / '+profile.org.slice(0,6)
  $('exit').hidden=false
  $('access').textContent='Open workspace →'
  login.close()
  await pending()
 }catch(err){$('loginError').textContent=err.message}
 finally{e.submitter.disabled=false}
}
$('example').onchange=e=>{
 $('queryInput').value=samples[e.target.selectedIndex-1]||''
 $('resultArea').classList.remove('active')
 $('queryInput').focus()
}
$('queryInput').oninput=()=>{$('resultArea').classList.remove('active');$('example').selectedIndex=0}
$('submitBtn').onclick=async()=>{
 const query=$('queryInput').value.trim()
 if(!query){$('queryInput').focus();return}
  $('submitBtn').disabled=true
  $('btnText').textContent='Checking prompt…';$('highlights').replaceChildren()
  $('resultArea').classList.remove('active')
  try{
   const r=await api(token?'query':'guest/query',{query})
   const highlights=$('highlights')
   highlights.replaceChildren()
   if(r.spans.length){
    el(highlights,'small',r.categories.join(' · ')+' / '+r.risk+' risk')
    const chars=Array.from(query)
    let pos=0
    const excerpt=el(highlights,'p')
    for(const [a,b] of r.spans){
     if(b<=pos)continue
     if(a>pos)excerpt.append(chars.slice(pos,a).join(''))
     el(excerpt,'mark',chars.slice(Math.max(pos,a),b).join(''))
     pos=b
    }
    excerpt.append(chars.slice(pos).join(''))
   }
   $('decisionBadge').className='badge '+r.decision
   $('decisionBadge').textContent=r.decision
   $('latencyMetric').textContent=r.latency_ms+' ms'
   $('terminalOutput').textContent=[r.reason,r.protected&&'Protected text\n'+r.protected,r.payload&&'Captured mock request\n'+JSON.stringify(r.payload),r.status+' • '+r.response,r.audit_id?'Audit ID  '+r.audit_id:'Guest preview · No audit record created'].filter(Boolean).join('\n\n')
  }catch(e){
   $('decisionBadge').textContent='ERROR'
   $('latencyMetric').textContent=''
   $('terminalOutput').textContent=e.message
  }finally{
   $('resultArea').classList.add('active')
   $('submitBtn').disabled=false
   $('btnText').textContent='Execute Query'
   $('resultArea').scrollIntoView({block:'nearest'})
  }

}
$('sendMessage').onclick=async()=>{
 const message=$('chatInput').value.trim()
 if(!message||$('sendMessage').disabled)return
  const log=$('chatMessages')
  $('chatInput').value=''
  $('sendMessage').disabled=true
  el(log,'div',message,'message user')
  const answer=el(log,'div','Checking…','message bot')
  try{answer.textContent=(await (token?api('chat',{message}):api('guest/query',{query:message,support:true}))).response}
  catch(e){answer.textContent=e.message}
  finally{$('sendMessage').disabled=false;log.scrollTop=log.scrollHeight}

}
$('chatInput').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('sendMessage').click()}
$('queryInput').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('submitBtn').click()}
api('health').then(x=>{
 health=x
 $('mode').textContent=x.mode+' • '+(x.mode==='production'?'restricted':'mock')
 $('liveStatus').textContent=x.status==='ok'?'SYSTEM ONLINE':'UNAVAILABLE'
 $('gateMode').textContent='Local detection • Mock inference'
 $('register').hidden=!x.signup
 if(!x.workspace_ready)$('access').textContent='Guest mode'
}).catch(()=>{
 $('liveStatus').textContent='OFFLINE'
 $('liveStatus').parentElement.classList.add('off')
 $('mode').textContent='Offline'
})

const descriptions=[
 'Track decisions, latency and frequent findings.',
 'Compare raw prompts with protected requests.',
 'Review the latest activity in your organization.',
 'Scan extracted text and export protected copies.',
 'Simulate, publish and revisit rule versions.',
 'Check routing and inference configuration.',
 'Investigate blocks and review pending requests.',
 'Inspect decision records and verify integrity.',
 'Compare detectors on synthetic test cases.',
 'Manage workspace membership and permissions.',
 'View configured services and connection limits.',
 'Manage account recovery and workspace details.'
]
pages.forEach((name,i)=>{
 const tile=el($('toolList'),'button','','tool')
 el(tile,'small',i===8?'PUBLIC BENCHMARK ↗':('0'+(i+1)).slice(-2)+'  /  WORKSPACE')
 el(tile,'strong',name)
 el(tile,'span',descriptions[i])
 tile.onclick=async()=>{
  if(i!==8)return enter(i)
  const panel=$('lab')
  panel.hidden=false
  panel.textContent='Loading evaluation…'
  try{
   const report=await api('assets/results.json')
   panel.replaceChildren()
   el(panel,'h3','Evaluation Lab')
   el(panel,'p','600 held-out synthetic prompts. Narrow templates limit what these scores tell us about real prompts.')
   for(const [key,label] of [['baseline','Original patterns'],['context_rules','Context rules'],['hybrid','Hybrid detection']]){
    const v=report.test[key], row=el(panel,'div','','score')
    el(row,'b',label)
    const meter=el(row,'progress')
    meter.max=1;meter.value=v.recall;meter.setAttribute('aria-label',label+' recall')
    el(row,'span',(100*v.recall).toFixed(1)+'% recall')
   }
   el(panel,'p',report.test.hybrid.exposed+' full sensitive labels found in '+report.test.hybrid.mock_requests+' captured hybrid mock requests.')
  }catch{panel.textContent='Evaluation unavailable.'}
  panel.scrollIntoView({block:'nearest'})
 }
})
