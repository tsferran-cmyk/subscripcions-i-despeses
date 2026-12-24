const iso = d => d.toISOString().slice(0,10)
const at = (item,date) => item.prices.filter(p=>p.date<=date).at(-1)?.amount
const paused = (item,date) => item.breaks.some(b=>b.start<=date && (!b.end || date<b.end))

function occurrence(item,i){
  const d=new Date(item.start), n=i*item.every
  if(item.unit==='dies'||item.unit==='setmanes'){
    d.setUTCDate(d.getUTCDate()+n*(item.unit==='dies'?1:7))
  }else{
    const day=d.getUTCDate()
    d.setUTCMonth(d.getUTCMonth()+n*(item.unit==='anys'?12:1),1)
    const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0))
    d.setUTCDate(Math.min(day,last.getUTCDate()))
  }
  return isFinite(d)&&d.getUTCFullYear()<10000?iso(d):'~'
}

function schedule(items,year){
  const months=Array.from({length:12},()=>({income:0,expense:0,rows:[]}))
  for(const item of items){
    let i=0
    if(item.unit && item.start<year+'-01-01'){
      const days=(Date.parse(year+'-01-01')-Date.parse(item.start))/86400000
      i=Math.floor(days/item.every/({dies:1,setmanes:7,mesos:31,anys:366}[item.unit]))
    }
    for(;;i++){
      const date=occurrence(item,i)
      if(date>year+'-12-31'||(item.end && date>=item.end))break
      if(date>=year+'-01-01'&&!paused(item,date)){
        const month=months[Number(date.slice(5,7))-1],amount=at(item,date)
        month[item.type]+=amount
        month.rows.push({item,date,amount})
      }
      if(!item.unit)break
    }
  }
  months.forEach(m=>m.rows.sort((a,b)=>a.date.localeCompare(b.date)))
  return months
}
