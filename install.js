const installButton=document.querySelector('#install')
let installPrompt
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  installPrompt=event
})
installButton.onclick=async()=>{
  if(installPrompt){
    await installPrompt.prompt()
    installPrompt=null
  }else alert('iPhone o iPad: a Safari, prem Comparteix → Afegeix a la pantalla d’inici. Android o ordinador: obre el menú de Chrome o Edge → Instal·la l’aplicació. Cal obrir el web HTTPS.')
}
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)installButton.hidden=true
window.addEventListener('appinstalled',()=>installButton.hidden=true)
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js')