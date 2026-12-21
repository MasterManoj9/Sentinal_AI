let token=''
async function send(path,data){
 const r=await fetch('http://127.0.0.1:8000/'+path,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)})
 if(!r.ok)throw Error()
 return r.json()
}
login.onclick=async()=>{try{token=(await send('auth/login',{name:nameBox.value,password:pass.value})).token;statusBox.textContent='Connected'}catch{statusBox.textContent='Connection failed'}finally{pass.value=''}}
function mask(text){return text.replace(/\S+@\S+|\d{6,}/g,'[CHECK]')}
local.onclick=()=>{preview.value=mask(promptBox.value);statusBox.textContent='Email and long numbers only'}
inspect.onclick=async()=>{preview.value='';try{const r=await send('query',{query:promptBox.value,execute:false});preview.value=r.protected;statusBox.textContent=[r.policy,r.decision,r.reason].join(' • ');if(r.spans.length){promptBox.focus();promptBox.setSelectionRange(...r.spans[0])}}catch{statusBox.textContent='Check login and server'}}
