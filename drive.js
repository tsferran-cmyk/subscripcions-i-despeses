// El client OAuth és públic. El testimoni només es manté en memòria.
const clientId='329006886288-r957u9qtmjna50dlifn50fbcvjc2ktcf.apps.googleusercontent.com'
const endpoint='https://www.googleapis.com/drive/v3/files'
const filename='Compàs - Subscripcions.json'
const statusLine=document.querySelector('#syncStatus')
const connectButton=document.querySelector('#connect')
let token='', remoteId='', snapshot='', busy=false
const serialize=()=>JSON.stringify(db)
function validate(data){
  const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9-]+$/.test(s)
  const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))
  if(!Array.isArray(data.groups)||!Array.isArray(data.items)||
    !data.groups.every(g=>validId(g.id)&&typeof g.name==='string'&&g.values.every(v=>validId(v.id)&&typeof v.name==='string'))||
    !data.items.every(x=>validId(x.id)&&typeof x.name==='string'&&date(x.start)&&(!x.end||date(x.end))&&
      ['income','expense'].includes(x.type)&&['','dies','setmanes','mesos','anys'].includes(x.unit)&&
      Number.isSafeInteger(x.every)&&x.every>0&&x.tags.every(validId)&&
      x.prices.length&&x.prices.every(p=>date(p.date)&&Number.isSafeInteger(p.amount))&&
      x.breaks.every(b=>date(b.start)&&(!b.end||date(b.end)))))throw Error('Format de dades no vàlid.')
  return data
}
async function request(url,method='GET',body,headers={}){
  const response=await fetch(url,{method,body,cache:'no-store',headers:{Authorization:'Bearer '+token,...headers},signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw Error(response.status===401?'Sessió caducada. Torna a connectar.':response.status===412?'Conflicte entre dispositius.':'Error de Drive: '+response.status)
  return response
}
async function readRemote(){
  const response=await request(endpoint+'/'+remoteId+'?alt=media')
  return {data:validate(await response.json()),etag:response.headers.get('etag')}
}
function replaceData(data){
  db=data
  filter=''
  render()
}
async function sync(mode){
  if(busy||!token||modal.open)return
  busy=true
  main.inert=document.querySelector('header').inert=true
  statusLine.textContent='Sincronitzant…'
  try{
    if(mode==='connect'){
      const query=encodeURIComponent("trashed=false and 'me' in owners and name='"+filename+"'")
      const {files}=await (await request(endpoint+'?q='+query+'&fields=files(id)')).json()
      if(files.length>1)throw Error('Hi ha fitxers duplicats a Drive. Revisa’ls abans de continuar.')
      if(!files.length){
        if(!confirm('Vols crear «'+filename+'» al teu Drive amb les dades locals d’aquest navegador?'))throw Error('Connexió cancel·lada.')
        const boundary=crypto.randomUUID()
        const type='application/json'
        const body=[JSON.stringify({name:filename,mimeType:type}),serialize()].map(part=>'--'+boundary+'\r\nContent-Type: '+type+'; charset=UTF-8\r\n\r\n'+part+'\r\n').join('')+'--'+boundary+'--'
        const created=await request(endpoint.replace('/drive/','/upload/drive/')+'?uploadType=multipart','POST',body,{'Content-Type':'multipart/related; boundary='+boundary})
        remoteId=(await created.json()).id
      }else remoteId=files[0].id
    }
    const {data,etag}=await readRemote()
    const current=JSON.stringify(data)
    if(mode==='save'&&current!==snapshot&&current!==serialize()){
      throw Error('Un altre dispositiu ha fet canvis. No s’ha sobreescrit Drive.')
    }
    if(mode==='save'&&current!==serialize()){
      await request(endpoint.replace('/drive/','/upload/drive/')+'/'+remoteId+'?uploadType=media','PATCH',serialize(),{'Content-Type':'application/json',...(etag?{'If-Match':etag}:{})})
    }else{
      if(mode==='connect'&&current!==serialize()&&(db.items.length||db.groups.length)&&!confirm('Les dades de Drive són diferents. Vols veure les de Drive? Les locals es conservaran per separat.'))throw Error('Connexió cancel·lada.')
      replaceData(data)
    }
    snapshot=serialize()
    connectButton.textContent='Actualitza'
    document.querySelector('#disconnect').hidden=false
    statusLine.textContent='Drive · '+new Date().toLocaleTimeString('ca-ES')
  }catch(error){
    if(mode!=='connect')localStorage.compas=serialize()
    resetConnection()
    statusLine.textContent=error.message+' Mode local.'
  }finally{
    busy=false
    main.inert=document.querySelector('header').inert=false
  }
}
function resetConnection(){
  token=remoteId=snapshot=''
  connectButton.textContent='Connecta Drive'
  document.querySelector('#disconnect').hidden=true
}
function disconnect(){
  if(busy)return
  resetConnection()
  replaceData(JSON.parse(localStorage.compas||'{"items":[],"groups":[]}'))
  statusLine.textContent='Mode local'
}
function connect(){
  if(token)return sync('refresh')
  if(location.protocol==='file:'){
    statusLine.textContent='Per connectar Drive, obre la versió web HTTPS. Pots exportar les dades locals aquí.'
    return
  }
  if(!globalThis.google?.accounts?.oauth2){
    statusLine.textContent='No s’ha carregat Google. Revisa la connexió i torna-ho a provar.'
    return
  }
  google.accounts.oauth2.initTokenClient({client_id:clientId,scope:'https://www.googleapis.com/auth/drive.file',
    include_granted_scopes:false,callback:r=>{
      if(!r.access_token){statusLine.textContent='Accés no concedit';return}
      token=r.access_token
      sync('connect')
    },error_callback:()=>statusLine.textContent='Connexió cancel·lada'
  }).requestAccessToken({prompt:'select_account'})
}
function exportData(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}))
  a.download='compas-'+today+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function importData(input){
  try{
    const file=input.files[0]
    if(!file)return
    const data=validate(JSON.parse(await file.text()))
    if(!busy&&confirm('Substitueix les dades '+(token?'de Drive':'locals')+' per les del fitxer?')){
      replaceData(data)
      save()
    }
  }catch{alert('No s’ha pogut importar el fitxer.')}
  finally{input.value=''}
}
function refreshDrive(){
  if(token&&!document.hidden&&!modal.open&&!busy)sync('refresh')
}
document.addEventListener('visibilitychange',refreshDrive)
setInterval(refreshDrive,60000)
