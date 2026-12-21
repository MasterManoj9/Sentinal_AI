const login=$('login'), chat=$('chatWindow')
let pending=null
function showChat(open){
 chat.classList.toggle('open',open)
 $('chatBtn').setAttribute('aria-expanded',String(open))
}
showChat(innerWidth>=1890)
matchMedia('(min-width:1890px)').addEventListener('change',()=>showChat(false))
document.addEventListener('keydown',e=>{if(e.key==='Escape')showChat(false)})
$('chatBtn').onclick=()=>showChat(!chat.classList.contains('open'))
$('closeChat').onclick=()=>showChat(false)
function workspace(open){
 showChat(false)
 $('landing').hidden=open
 $('workspace').hidden=!open
 $('primeTheme').media=open?'not all':'all'
 $('workTheme').media=open?'all':'not all'
 window.scrollTo(0,0)
}
$('backPrime').onclick=()=>workspace(false)
let creating=false
let googleStarted=false
function setupGoogle(){
 if(!health?.google_client_id||googleStarted)return
 googleStarted=true
 const script=document.createElement('script')
 script.src='https://accounts.google.com/gsi/client'
 script.async=true
 script.onload=()=>{
  google.accounts.id.initialize({client_id:health.google_client_id,callback:async({credential})=>{
   try{await authenticate('google',{credential})}
   catch(e){$('loginError').textContent=e.message}
  }})
  $('google').replaceChildren()
  google.accounts.id.renderButton($('google'),{theme:'filled_black',size:'large',text:'signin_with',shape:'pill',width:Math.min(340,$('authForm').clientWidth)})
 }
 script.onerror=()=>{$('google').textContent='Google sign-in could not load.'}
 document.head.append(script)
}
function formMode(signup){
 creating=signup
 $('formTitle').textContent=signup?'Sign up':'Sign in'
 $('submitAuth').textContent=signup?'Create account':'Sign in'
 $('switchAuth').textContent=signup?'Already registered? Sign in':'New here? Sign up'
 $('password').autocomplete=signup?'new-password':'current-password'
 $('password').value=''
 $('loginError').textContent=''
}
function enter(i,signup=false){
 if(token)return openWorkspace(i)
 pending=i
 formMode(signup)
 $('intent').textContent=i===undefined?'Access your Sentinal AI workspace.':'Sign in to open '+pages[i]+'.'
 login.showModal()
 setupGoogle()
 $('username').focus()
}
async function openWorkspace(i){
 workspace(true)
 await openPage(i??(profile.role==='auditor'?7:1))
}
$('access').onclick=()=>enter()
$('join').onclick=()=>enter(undefined,true)
$('switchAuth').onclick=()=>formMode(!creating)
$('closeLogin').onclick=()=>login.close()
login.onclose=()=>{$('password').value=''}
async function authenticate(action,data){
 const result=await api('auth/'+action,data)
 token=result.token
 profile=await api('me')
 $('identity').textContent=profile.name+' • '+profile.role+' / '+profile.org.slice(0,6)
 $('exit').hidden=false
 $('access').textContent='Workspace →'
 $('visitor').textContent=profile.name
 $('join').hidden=true
 $('guestHint').textContent='Workspace request · Decisions are recorded'
 $('gateMode').textContent=$('mode').textContent
 $('toolsHint').textContent='Choose a tool to open your workspace.'
 $('queryInput').maxLength=10000
 $('chatMessages').replaceChildren()
 el($('chatMessages'),'div','I’m PRIME. Ask me about policies, documents or audit history.','message bot')
 $('toolList').classList.add('unlocked')
 login.close()
 await openWorkspace(pending)
}
$('authForm').onsubmit=async e=>{
 e.preventDefault()
 $('loginError').textContent='Checking…'
 $('submitAuth').disabled=true
 try{
  await authenticate(creating?'register':'login',{name:$('username').value.trim(),password:$('password').value})
 }catch(err){$('loginError').textContent=err.message}
 finally{$('submitAuth').disabled=false}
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
  try{answer.textContent=token?(await api('chat',{message})).response:'Please sign in to use PRIME.'}
  catch(e){answer.textContent=e.message}
  finally{$('sendMessage').disabled=false;log.scrollTop=log.scrollHeight}

}
$('chatInput').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('sendMessage').click()}
$('queryInput').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('submitBtn').click()}
api('health').then(x=>{
 health=x
 $('mode').textContent=x.mode+' • '+(x.mock_inference?'mock inference':'restricted')
 $('liveStatus').textContent=x.status==='ok'?'SYSTEM ONLINE':'UNAVAILABLE'
 $('gateMode').textContent='Local detection • Mock inference'
 $('storageNotice').hidden=!x.temporary_storage
 $('join').hidden=!x.signup||!x.workspace_ready
 $('switchAuth').hidden=!x.signup
 if(login.open)setupGoogle()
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
 el(tile,'small',String(i+1).padStart(2,'0')+'  /  WORKSPACE')
 el(tile,'strong',name)
 el(tile,'span',descriptions[i])
 tile.onclick=()=>enter(i)
})
