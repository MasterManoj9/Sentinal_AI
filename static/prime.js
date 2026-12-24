const login=$('login'), chat=$('chatWindow')
let pending=null
function showChat(open){
 chat.classList.toggle('open',open)
 $('chatBtn').setAttribute('aria-expanded',String(open))
}
showChat(false)
matchMedia('(min-width:1890px)').addEventListener('change',()=>showChat(false))
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(chat.classList.contains('open')){showChat(false);$('chatBtn').focus()}if($('links').classList.contains('open')){$('toggleLinks').click();$('toggleLinks').focus()}}})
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
  $('google').hidden=false; $('google').replaceChildren()
  google.accounts.id.renderButton($('google'),{theme:'filled_black',size:'large',text:'signin_with',shape:'pill',width:Math.min(340,$('authForm').clientWidth)})
 }
 script.onerror=()=>{googleStarted=false;$('google').hidden=true}
 document.head.append(script)
}
function formMode(signup){
 creating=signup
 $('password').type=$('confirmPass').type='password'
 $('showPass').textContent='Show password'
 $('extraAuth').value=''
 $('extraAuth').hidden=true
 $('extraAuth').required=false
 $('confirmPass').hidden=!signup
 $('confirmPass').required=signup
 $('confirmPass').value=''
 $('strength').textContent=''
 $('google').hidden=!googleStarted||!$('google').children.length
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
 $('intent').textContent=i===undefined?'Access your Sentinel AI workspace.':'Sign in to open '+pages[i]+'.'
 login.showModal()
 setupGoogle()
 $('username').focus()
}
async function openWorkspace(i){
 workspace(true)
 configureNavigation()
 await openPage(canView(i)?i:(profile.role==='auditor'?0:1))
}
$('access').onclick=()=>enter()
$('join').onclick=()=>enter(undefined,true)
$('switchAuth').onclick=()=>formMode(!creating)
$('closeLogin').onclick=()=>login.close()
login.onclose=()=>{for(const id of ['password','confirmPass','extraAuth'])$(id).value=''}
$('showPass').onclick=()=>{
 const visible=$('password').type==='text'
 $('password').type=$('confirmPass').type=visible?'password':'text'
 $('showPass').textContent=visible?'Show password':'Hide password'
}
$('password').oninput=()=>{$('strength').textContent=creating?($('password').value.length<12?'Use at least 12 characters.':'Length accepted. Use a unique passphrase.') : ''}
for(const id of ['recover','invited'])$(id).onclick=()=>{
 formMode(true)
 creating=id
 $('extraAuth').required=true;$('extraAuth').hidden=false
 $('extraAuth').placeholder=id==='recover'?'Recovery code':'Invitation code'
 $('formTitle').textContent=$('submitAuth').textContent=id==='recover'?'Reset password':'Join workspace'
 $('intent').textContent=id==='recover'?'Use your saved recovery code and choose a new password.':'Enter your invitation code and choose your own name and password.'
 $('extraAuth').focus()
}
async function authenticate(action,data){
 if(action!=='resume'){
  const result=await api(action==='invited'?'invitations/accept':'auth/'+action,data)
  token=result.token
 }
 profile=await api('me');sessionStorage.setItem('sentinel.session',token)
 $('exit').hidden=false
 $('access').textContent='Workspace →'
 $('visitor').textContent='Signed in'
 $('join').hidden=true
 $('guestHint').textContent='Workspace request · Decisions are recorded'
 $('gateMode').textContent='Workspace protection'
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
  const data={name:$('username').value.trim(),password:$('password').value}
  if(creating&&data.password!==$('confirmPass').value)throw Error('Passwords must match.')
  if(typeof creating==='string')data.code=$('extraAuth').value.trim()
  if(creating==='recover'){
   await api('reset',data);formMode(false);$('intent').textContent='Password changed. Sign in again.';return
  }
  await authenticate(creating==='invited'?'invited':creating?'register':'login',data)
 }catch(err){$('loginError').textContent=err.message}
 finally{$('submitAuth').disabled=false}
}
const guestTopics=[
 ['redact|mask','Redaction replaces detected spans with numbered placeholders. Review the result for misses.'],
 ['local','Detection runs on the application server. Local-only requests require server-side Ollama and never fall back to cloud models.'],
 ['type|support','Rules cover names, contact details, credentials, health information, Indian identifiers and confidential text.'],
 ['retain|guest|store','Guest prompts reach the server for checks. The application creates no guest workspace history.'],
 ['mock|simulation','A simulated provider captures protected text inside the application. No external model receives the guest request.'],
 ['evaluation|benchmark','Evaluation Lab compares detectors on held-out synthetic prompts. Open Benchmarks for the stored results.'],
 ['demo|try','Choose an example in the Live Intercept Gate and select Analyze and protect. Use fictional data.'],
 ['audit|incident|account|organization','Sign in to explore authorized workspace records. This public assistant cannot read them.']
]
function publicAnswer(message){
 return guestTopics.find(([term])=>new RegExp(term,'i').test(message))?.[1]||'Sentinel AI checks prompts and applies privacy rules before AI processing. I can explain the demo, supported types and redaction.'
}
icon($('chatBtn'),paths[1])
const prompts=el($('chatMessages'),'div','','row')
for(const q of ['How does redaction work?','What is mock inference?'])action(prompts,q,()=>{$('chatInput').value=q;$('sendMessage').click()})
action(document.querySelector('.chat-header'),'Clear',()=>$('chatMessages').replaceChildren(prompts))
$('sendMessage').onclick=async()=>{
 const message=$('chatInput').value.trim()
 if(!message||$('sendMessage').disabled)return
  const log=$('chatMessages')
  $('chatInput').value=''
  $('sendMessage').disabled=true
  el(log,'div',message,'message user')
  const answer=el(log,'div','Checking…','message bot')
  try{answer.textContent=token?(await api('chat',{message})).response:publicAnswer(message)
   el(answer,'time',' · '+new Date().toLocaleTimeString())
  }
  catch(e){answer.textContent=e.message;action(answer,'Retry',()=>{$('chatInput').value=message;$('sendMessage').click()})}
  finally{$('sendMessage').disabled=false;log.scrollTop=log.scrollHeight}

}
$('chatInput').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('sendMessage').click()}
$('queryInput').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('submitBtn').click()}
api('health').then(x=>{
 $('release').textContent=x.project+' '+x.version
 health=x
 if(!token&&!login.open&&sessionStorage.getItem('sentinel.session')){
  token=sessionStorage.getItem('sentinel.session')
  authenticate('resume').catch(()=>{token='';sessionStorage.removeItem('sentinel.session')})
 }
 $('liveStatus').textContent=x.status==='ok'?'SYSTEM ONLINE':'UNAVAILABLE'
 $('gateMode').textContent='Server detection · Simulated provider'
 $('storageNotice').hidden=!x.temporary_storage
 $('join').hidden=!x.signup||!x.workspace_ready
 $('switchAuth').hidden=!x.signup
 if(login.open)setupGoogle()
 if(!x.workspace_ready)$('access').textContent='Guest mode'
}).catch(()=>{
 $('liveStatus').textContent='OFFLINE'
 $('liveStatus').parentElement.classList.add('off')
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
