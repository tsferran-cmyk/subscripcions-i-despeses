const main=document.querySelector('main'), modal=document.querySelector('dialog')
const today=new Date().toLocaleDateString('sv-SE')
const names='Gener Febrer Març Abril Maig Juny Juliol Agost Setembre Octubre Novembre Desembre'.split(' ')
let month=0, page=0, filter=''
let margin=Number(localStorage.compasMargin??5)
let db=JSON.parse(localStorage.compas||'{"items":[],"groups":[]}')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const euro=n=>(n/100).toLocaleString('ca-ES',{style:'currency',currency:'EUR'})
const fmt=d=>d.split('-').reverse().join('/')
const id=()=>crypto.randomUUID()
const btn=(label,action)=>`<button onclick="${action}">${label}</button>`
const options=(list,current)=>list.map(([v,l])=>`<option value="${v}" ${v===current?'selected':''}>${esc(l)}</option>`).join('')
const tags=()=>db.groups.flatMap(g=>g.values.map(v=>[v.id,g.name+': '+v.name]))
function save(){
  modal.close()
  render()
  persistChanges()
}
function go(n){page=n;render()}
const dependents=key=>db.items.filter(x=>x.parentId===key)
function wallets(year,start,label){
  const parents=db.items.filter(x=>dependents(x.id).length)
  const period=new Date(year,start+month,1)
  const picker=`<select aria-label="Mes de la subcartera" onchange="month=+this.value;render()">${options(Array.from({length:12},(_,i)=>[i,label(i)]),month)}</select>`
  main.innerHTML='<div class="line"><h1>Subcarteres</h1>'+picker+'</div>'+
    '<p class="muted">El resum només compta el pressupost de cada subcartera. Aquí veus les despeses previstes per al mes seleccionat.</p>'+
    (parents.map(x=>{
      const children=dependents(x.id)
      const movements=schedule([x,...children],period.getFullYear())[period.getMonth()].rows
      const amounts=new Map()
      for(const {item,amount} of movements)amounts.set(item,(amounts.get(item)||0)+amount)
      const budget=amounts.get(x)||0
      const used=children.reduce((sum,y)=>sum+(amounts.get(y)||0),0)
      const free=budget-used
      const percent=budget?' · '+(Math.abs(free)/budget).toLocaleString('ca-ES',{style:'percent',maximumFractionDigits:2}):''
      return `<section class="card wallet">
        <div class="line"><h2>${esc(x.name)} · ${euro(budget)}</h2>${btn('Edita',`edit('${x.id}')`)}</div>
        ${budget?`<progress aria-label="Pressupost utilitzat" max="${budget}" value="${Math.min(used,budget)}"></progress>`:'<p>Sense pressupost aquest mes.</p>'}
        <div class="line"><small>Assignat: ${euro(used)}</small>
        <b class="${free<0?'danger':'green'}">${free<0?'Excés':'Disponible'}: ${euro(Math.abs(free))}${percent}</b></div>
        ${children.map(y=>row(y,null,amounts.get(y)||0)).join('')}
        ${btn('＋ Nova despesa vinculada',`edit(null,'${x.id}')`)}
      </section>`
    }).join('')||'<section class="card"><h2>Crea la primera subcartera</h2><p>Crea una despesa amb el pressupost, per exemple «Coses de casa». Després, en crear o editar una altra despesa, tria «Coses de casa» a «Depèn de».</p>'+btn('Ves a Entrades','go(1)')+'</section>')
}
function row(x,date,amount,pastExpense=false){
  const income=x.type==='income'
  const parent=x.parentId&&db.items.find(y=>y.id===x.parentId)
  const state=x.end<=today&&x.end?'Finalitzada':paused(x,today)?'En pausa':today<x.start?'Programada':!x.unit&&today>x.start?'Completada':'Activa'
  return `<button class="row${pastExpense?' past-expense':''}" onclick="edit('${x.id}')">
    <small>${date?fmt(date):state}</small><span>${esc(x.name)}<br>
    <small>${x.unit?'Cada '+x.every+' '+x.unit:'Una vegada'}</small>
    ${page===1&&parent?'<span class="tag">↳ '+esc(parent.name)+'</span>':''}
    ${tags().filter(([key])=>x.tags.includes(key)).map(([,label])=>'<span class="tag">'+esc(label)+'</span>').join('')}</span>
    <b class="${income?'green':''}">${income?'+':'−'}${euro(amount??at(x,today)??x.prices[0].amount)}</b> ›</button>`
}
function priceHistory(items,selector){
  const groups=items.map(item=>{
    const changes=[]
    item.prices.forEach(({date,amount},i)=>{
      if(!i || (item.end && date>=item.end))return
      const before=item.prices[i-1].amount
      if(amount!==before)changes.push({date,before,amount})
    })
    return {item,changes:changes.reverse()}
  }).filter(g=>g.changes.length).sort((a,b)=>b.changes[0].date.localeCompare(a.changes[0].date))
  main.innerHTML=`<div class="line"><h1>Historial de preus</h1>${selector}</div>`+
    (groups.map(({item,changes})=>`<section class="card prices">
      <div class="line"><h2>${esc(item.name)}</h2>${btn('Edita',`edit('${item.id}')`)}</div>
      ${changes.map(({date,before,amount})=>{
        const diff=amount-before
        return `<div class="change"><small>${fmt(date)}${date>today?' · Previst':''}</small>
          <span>${euro(before)} → <b>${euro(amount)}</b></span>
          <b class="${diff>0?'rise':'green'}">${diff>0?'+':''}${euro(diff)}</b></div>`
      }).join('')}</section>`).join('')||'<p class="muted">No hi ha canvis de preu. Quan canviïs l’import d’una entrada, aquí en veuràs l’evolució.</p>')
}
function render(){
  document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===page))
  const items=db.items.filter(x=>(page!==0||!x.parentId)&&(!filter||x.tags.includes(filter)))
  const selector=`<select aria-label="Filtra per etiqueta" onchange="filter=this.value;render()">${options([['','Totes les etiquetes'],...tags()],filter)}</select>`
  if(page===4)return priceHistory(items,selector)
  if(page===3){
    main.innerHTML='<div class="line"><h1>Etiquetes</h1>'+btn('＋ Nou grup','group()')+'</div>'+
    db.groups.map(g=>`<section class="card"><div class="line"><h2>${esc(g.name)}</h2>${btn('Edita',`group('${g.id}')`)}</div>${g.values.map(v=>'<span class="tag">'+esc(v.name)+'</span>').join('')}</section>`).join('')+
    (!db.groups.length?'Crea un grup com «Mètode de pagament» i afegeix-hi valors com «Visa» o «Efectiu».':'')
    return
  }
  if(page===1){
    main.innerHTML='<div class="line"><h1>Entrades</h1>'+selector+'</div><section class="card">'+(items.map(x=>row(x)).join('')||'No hi ha entrades.')+'</section>'
    return
  }
  const now=new Date(), year=now.getFullYear(), start=now.getMonth()
  const currentDate=now.toLocaleDateString('sv-SE')
  const label=i=>names[(start+i)%12]+' '+(year+Math.floor((start+i)/12))
  if(page===2)return wallets(year,start,label)
  const ms=schedule(items,year).slice(start).concat(schedule(items,year+1).slice(0,start)), m=ms[month]
  const max=Math.max(1,...ms.flatMap(x=>[x.expense,x.income]))
  const avg=ms.reduce((s,x)=>s+x.expense,0)/12
  const total=ms.reduce((s,x)=>s+x.expense,0)
  const bands=[[],[],[]]
  ms.forEach((x,i)=>{
    const delta=x.expense*12-total
    bands[Math.abs(delta)*100<=total*margin?1:delta>0?0:2].push(label(i))
  })
  const card=(title,value)=>`<section class="card">${title}<div class="amount">${euro(value)}</div></section>`
  main.innerHTML=`<div class="line"><h1>Previsió</h1><small>${label(0)} – ${label(11)}</small></div>
  <div class="grid">${card('Mitjana mensual',avg)}${card('Despeses · '+label(month),m.expense)}${card('Ingressos · '+label(month),m.income)}</div>
  <section class="card"><div class="line"><h2>12 mesos</h2><small><span class="out"></span>Despeses <span class="in"></span>Ingressos</small>${selector}</div>
  <details class="analysis"><summary>Comparació amb la mitjana</summary><div class="bands">${['Per sobre','Al voltant','Per sota'].map((label,i)=>`<details><summary><b>${bands[i].length}</b> ${label}</summary><small>${bands[i].join(', ')||'Cap mes'}</small></details>`).join('')}</div>
  <div class="line"><small>Mesos segons la despesa mitjana</small><label class="margin">Marge ± <input type="number" min="0" max="100" step="1" value="${margin}" onchange="if(this.value && this.checkValidity()){margin=+this.value;localStorage.compasMargin=margin}render()"> %</label></div></details>
  ${!items.length?'<p class="muted">Afegeix la primera entrada per veure la previsió. Selecciona un mes per consultar-ne el detall.</p>':''}<div class="chart">${ms.map((x,i)=>`<button class="bar ${i===month?'active':''}" onclick="month=${i};render()" title="${label(i)} · Despeses: ${euro(x.expense)} · Ingressos: ${euro(x.income)}"><span class="total">${euro(x.expense)}</span><span class="pair"><span class="out" style="height:${100*x.expense/max}%"></span><span class="in" style="height:${100*x.income/max}%"></span></span>${label(i).slice(0,3)}</button>`).join('')}</div></section>
  <section class="card"><div class="line"><h2>${label(month)}</h2><b>Saldo: ${euro(m.income-m.expense)}</b></div>
  ${m.rows.map(r=>row(r.item,r.date,r.amount,month===0&&r.item.type==='expense'&&r.date<currentDate)).join('')||'<p class="muted">No hi ha moviments previstos aquest mes.</p>'+btn('＋ Nova entrada','edit()')}</section>`
}
function form(title,body,submit){
  modal.innerHTML=`<div class="line"><h2>${esc(title)}</h2>${btn('Tanca','modal.close()')}</div><form>${body}<button class="primary">Desa</button></form>`
  modal.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const f=new FormData(e.target)
    submit(Object.fromEntries(f),f)
  }
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
const field=(label,key,value='',type='text',attrs='')=>`<label>${label}<input required name="${key}" type="${type}" value="${esc(value)}" ${attrs}></label>`
function group(key){
  const g=db.groups.find(g=>g.id===key)||{id:id(),values:[]}
  form('Grup d’etiquetes',field('Nom del grup','label',g.name)+g.values.map(v=>field('Valor',v.id,v.name)).join('')+'<label>Nous valors, separats per comes<input name="extra"></label>',f=>{
    if(!f.label.trim())return
    g.name=f.label.trim()
    g.values.forEach(v=>v.name=f[v.id].trim()||v.name)
    for(const name of f.extra.split(',').map(s=>s.trim()).filter(Boolean)){
      if(!g.values.some(v=>v.name===name))g.values.push({id:id(),name})
    }
    if(!key)db.groups.push(g)
    save()
  })
}
const money=()=>field('Import (€)','price','','number','min="0" step="0.01"')
const dateField=(start)=>field('Data d’efecte','date',start>today?start:today,'date','min="'+start+'"')
function edit(key,parentId){
  const x=db.items.find(x=>x.id===key)||{id:id(),tags:[],prices:[],breaks:[]}
  const parents=db.items.filter(y=>y.type==='expense'&&!y.parentId&&y.id!==x.id)
  const link=x.type==='income'?'':dependents(x.id).length?
    '<p>Aquesta despesa és una subcartera. Desvincula les despeses abans de moure-la o esborrar-la.</p>':
    `<label id="walletLink">Depèn de<select name="parentId">${options([['','Cartera principal'],...parents.map(y=>[y.id,y.name+' · '+fmt(y.start)])],x.parentId||parentId||'')}</select>
    <small>Una despesa vinculada no se suma al resum principal.</small></label>`
  const labels=db.groups.map(g=>`<fieldset><legend>${esc(g.name)}</legend>${g.values.map(v=>`<label><input type="checkbox" name="tags" value="${v.id}" ${x.tags.includes(v.id)?'checked':''}>${esc(v.name)}</label>`).join('')}</fieldset>`).join('')
  const action=(l,k)=>btn(l,`changeEntry('${key}','${k}')`)
  const history=key?`<button type="button" class="danger" onclick="removeEntry('${key}')">Esborra ${x.type==='expense'?'la despesa':'l’ingrés'}</button><p>Inici: ${fmt(x.start)} · ${x.type==='expense'?'Despesa':'Ingrés'} · ${x.unit?'Cada '+x.every+' '+x.unit:'Una vegada'}</p>
  <b>Historial d’imports</b>${x.prices.map(p=>'<p>Des del '+fmt(p.date)+' · '+euro(p.amount)+'</p>').join('')}
  ${x.breaks.map(b=>'<p>Pausa: '+fmt(b.start)+(b.end?' → represa: '+fmt(b.end):'')).join('')}
  ${x.end?'<p>Fi: '+fmt(x.end)+'</p>':'<div class="tools">'+action('Canvia l’import','price')+(x.breaks.at(-1)&&!x.breaks.at(-1).end?action('Reprèn','resume'):action('Pausa','pause'))+action('Finalitza','end')+'</div>'}`:''
  form(key?x.name:'Nova entrada',history+field('Nom','label',x.name)+(key?'':`
    <label>Tipus<select name="kind" onchange="document.getElementById('walletLink').hidden=this.value==='income'"><option value="expense">Despesa</option><option value="income">Ingrés</option></select></label>
    ${money()}${field('Primera data','start',today,'date','min="1000-01-01" max="9999-12-31"')}
    <div class="tools">${field('Cada','every',1,'number','min="1" max="99999"')}<label>Freqüència<select name="unit">${options([['dies','Dies'],['setmanes','Setmanes'],['mesos','Mesos'],['anys','Anys'],['','Una vegada']],'mesos')}</select></label></div>`)+link+labels,(f,data)=>{
      if(!f.label.trim())return
      x.name=f.label.trim()
      x.tags=data.getAll('tags')
      if(!key){
        Object.assign(x,{type:f.kind,start:f.start,every:+f.every,unit:f.unit,prices:[{date:f.start,amount:Math.round(f.price*100)}]})
        db.items.push(x)
        const offset=(+x.start.slice(0,4)-new Date().getFullYear())*12 + Number(x.start.slice(5,7))-1-new Date().getMonth()
        month=offset>=0&&offset<12?offset:0
      }
      if(x.type==='expense'&&f.parentId)x.parentId=f.parentId
      else delete x.parentId
      if(!x.tags.includes(filter))filter=''
      save()
    })
}
function changeEntry(key,kind){
  const x=db.items.find(x=>x.id===key),last=x.breaks.at(-1)
  const min=kind==='price'?x.start:last?.end||last?.start||x.start
  form(({price:'Nou import',pause:'Pausa',resume:'Represa',end:'Finalització'})[kind],
    dateField(min)+(kind==='price'?money():'<p>El canvi inclou el dia indicat. Es manté el calendari original.</p>'),f=>{
    if(kind==='price'){
      if(x.prices.some(p=>p.date===f.date))return alert('Ja hi ha un import per a aquesta data.')
      x.prices.push({date:f.date,amount:Math.round(f.price*100)})
      x.prices.sort((a,b)=>a.date.localeCompare(b.date))
    }else if(kind==='pause')x.breaks.push({start:f.date})
    else if(kind==='resume'){
      if(f.date<=last.start)return alert('Tria una data posterior a la pausa.')
      last.end=f.date
    }else x.end=f.date
    save()
  })
}
render()
function removeEntry(key){
  if(dependents(key).length)return alert('Desvincula primer les despeses de la subcartera des d’Entrades.')
  const entry=db.items.find(x=>x.id===key)
  if(!entry||!confirm('Esborra «'+entry.name+'», inclosos l’historial i totes les repeticions? Per conservar el passat, tria Finalitza.'))return
  db.items=db.items.filter(x=>x.id!==key)
  save()
}
