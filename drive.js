// El client OAuth és públic. El testimoni es conserva durant la sessió de la pestanya.
const clientId='329006886288-r957u9qtmjna50dlifn50fbcvjc2ktcf.apps.googleusercontent.com'
const endpoint='https://www.googleapis.com/drive/v3/files'
const filename='Compàs - Subscripcions.json'
const statusLine=document.querySelector('#syncStatus')
const connectButton=document.querySelector('#connect')
let lastBase=localStorage.compasBase||'{"items":[],"groups":[]}'
let token='', remoteId='', busy=false, retry=false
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
  const byId=new Map(data.items.map(x=>[x.id,x]))
  for(const x of data.items){
    if(x.parentId===undefined)continue
    const parent=byId.get(x.parentId)
    if(x.type!=='expense'||parent?.type!=='expense'||parent.parentId!==undefined||byId.size!==data.items.length)
      throw Error('Vincle de subcartera no vàlid: '+x.name)
  }
  return data
}
async function request(url,method='GET',body,headers={}){
  const response=await fetch(url,{method,body,cache:'no-store',headers:{Authorization:'Bearer '+token,...headers},signal:AbortSignal.timeout(20000)})
  if(response.status===401)resetConnection()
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
  if(busy||!token||modal.open||document.hidden){retry=true;return}
  if(!navigator.onLine)return offline()
  retry=false
  busy=true
  connectButton.disabled=true
  report('Drive · Sincronitzant…')
  try{
    if(!remoteId){
      const query=encodeURIComponent("trashed=false and 'me' in owners and name='"+filename+"'")
      const {files}=await (await request(endpoint+'?q='+query+'&fields=files(id)')).json()
      if(files.length>1)throw Error('Hi ha fitxers duplicats a Drive. Revisa’ls abans de continuar.')
      if(!files.length){
        if(localStorage.compasFile)throw Error('No es troba el fitxer vinculat. Revisa el compte i la paperera.')
        if(!confirm('Vols crear «'+filename+'» al teu Drive amb les dades locals d’aquest navegador?'))throw Error('Connexió cancel·lada.')
        const boundary=crypto.randomUUID()
        const type='application/json'
        const body=[JSON.stringify({name:filename,mimeType:type}),serialize()].map(part=>'--'+boundary+'\r\nContent-Type: '+type+'; charset=UTF-8\r\n\r\n'+part+'\r\n').join('')+'--'+boundary+'--'
        const created=await request(endpoint.replace('/drive/','/upload/drive/')+'?uploadType=multipart','POST',body,{'Content-Type':'multipart/related; boundary='+boundary})
        remoteId=(await created.json()).id
      }else remoteId=files[0].id
    }
    if(localStorage.compasFile&&remoteId!==localStorage.compasFile){
      resetConnection()
      throw Error('Fitxer diferent. Connecta el compte original.')
    }
    const {data,etag}=await readRemote()
    if(modal.open){retry=true;return}
    const base=JSON.parse(lastBase)
    const merged=mergeData(base,db,data)
    const result=JSON.stringify(merged)
    localStorage.compasFile=remoteId
    if(result!==JSON.stringify(data)){
      if(!etag&&JSON.stringify((await readRemote()).data)!==JSON.stringify(data)){
        retry=true
        return
      }
      await request(endpoint.replace('/drive/','/upload/drive/')+'/'+remoteId+'?uploadType=media','PATCH',result,{'Content-Type':'application/json',...(etag?{'If-Match':etag}:{})})
    }
    if(modal.open||retry){retry=true;return}
    localStorage.compas=result
    localStorage.compasBase=lastBase=result
    if(result!==serialize())replaceData(merged)
    report('Drive · Sincronitzat a les '+new Date().toLocaleTimeString('ca-ES'),'ok')
  }catch(error){
    if(!remoteId&&error.name==='Error')resetConnection()
    report(error.message+' · Sense sincronitzar','pending')
  }finally{
    busy=false
    connectButton.disabled=false
    if(retry){
      report('Drive · Pendent','pending')
      if(!modal.open&&!document.hidden)setTimeout(refreshDrive,300)
    }
  }
}
function report(message,state=''){
  statusLine.textContent=message
  statusLine.dataset.state=state
}
function offline(){
  report('Sense xarxa · Canvis locals','pending')
}
function persistChanges(){
  try{localStorage.compas=serialize()}
  catch{alert('No s’ha pogut desar al dispositiu. Exporta una còpia ara.')}
  report(token?'Drive · Canvis pendents':'Només al dispositiu · Sense sincronitzar','pending')
  if(token)sync()
}
function mergeData(base,local,cloud){
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const describe=x=>!x?'Esborrada':x.prices?
    [x.name,'Depèn de: '+(x.parentId||'Cartera principal'),x.type==='income'?'Ingrés':'Despesa',x.start,x.every+' '+x.unit,x.prices.map(p=>p.date+': '+euro(p.amount)).join(', '),'Fi: '+(x.end||'—'),'Pauses: '+JSON.stringify(x.breaks),'Etiquetes: '+x.tags.join(', ')].join(' · '):
    x.name+': '+x.values.map(v=>v.name).join(', ')
  function collection(key){
    const [before,here,there]=[base,local,cloud].map(source=>new Map(source[key].map(x=>[x.id,x])))
    const list=[]
    for(const id of new Set([...here.keys(),...there.keys()])){
      const a=before.get(id),b=here.get(id),c=there.get(id)
      let chosen
      if(same(b,c)||same(c,a))chosen=b
      else if(same(b,a))chosen=c
      else{
        const answer=prompt('Canvis incompatibles: '+(a||b||c).name+'\n1 · Dispositiu: '+describe(b)+'\n2 · Drive: '+describe(c)+'\nEscriu 1 o 2 per conservar la versió corresponent. Cancel·la per ajornar.')
        if(answer!=='1'&&answer!=='2')throw Error('Conflicte pendent.')
        chosen=answer==='1'?b:c
      }
      if(chosen)list.push(chosen)
    }
    return list
  }
  return validate({items:collection('items'),groups:collection('groups')})
}
function resetConnection(){
  token=remoteId=''
  sessionStorage.removeItem('compasAuth')
  connectButton.hidden=false
  connectButton.textContent='Connecta Drive'
  document.querySelector('#disconnect').hidden=true
}
function disconnect(){
  if(busy)return
  resetConnection()
  report('Només al dispositiu · Drive desconnectat','pending')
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
      sessionStorage.compasAuth=JSON.stringify({token,until:Date.now()+r.expires_in*1000})
      connected()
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
    if(!busy&&!modal.open&&confirm('Afegeix les dades del fitxer? Si hi ha conflictes, la segona versió és la del fitxer.')){
      replaceData(mergeData({items:[],groups:[]},db,data))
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
function connected(){
  connectButton.hidden=true
  document.querySelector('#disconnect').hidden=false
  sync()
}
window.addEventListener('online',()=>{
  if(!globalThis.google?.accounts?.oauth2){
    const script=document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    document.head.append(script)
  }
  if(token)refreshDrive()
  else report('Només al dispositiu · Connecta Drive','pending')
})
window.addEventListener('offline',offline)
modal.addEventListener('close',()=>{if(retry)refreshDrive()})
const auth=JSON.parse(sessionStorage.compasAuth||'null')
if(auth?.until>Date.now()){
  token=auth.token
  connected()
}else if(localStorage.compasFile)report('Drive desconnectat · Torna a connectar','pending')
