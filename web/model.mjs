export function progress(total,earned) {
  if(!Number.isSafeInteger(total)||total<0||!/^\d+$/.test(String(earned))||Number(earned)>total)return null;
  return total-Number(earned);
}
export function compare(a,b){
  const max=Math.max(a.count,b.count,1);
  return {width:[a.count*100/max,b.count*100/max],delta:b.count-a.count};
}
const terms=text=>text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9\p{L}]+/gu," ").trim();
export function session(game, earned) {
  const left=progress(game.count,earned.get(game.id)) ?? game.count;
  const state=left===game.count ? "new" : left===0 ? "done" : "started";
  return {left,state};
}
export function shelfRows(games, earned, shelf) {
  const counts={started:0,done:0};
  const rows=games.filter(game=>{
    const {state}=session(game,earned);
    if(state!=="new")counts[state]++;
    return shelf==="all"||shelf===state;
  });
  return {counts,rows};
}
export function filter(rows,{query="",system="",limit="",sort="name",earned=new Map()}={}){
  const words=terms(query).split(/\s+/);
  const list=rows.filter(r=>(!system||r.system===Number(system))&&(!limit||r.count<=Number(limit))&&words.every(w=>terms(r.name).includes(w)));
  const ranking={
    name:()=>0,left:(x,y)=>session(x,earned).left-session(y,earned).left,short:(x,y)=>x.count-y.count,long:(x,y)=>y.count-x.count,points:(x,y)=>y.points-x.points
  }[sort];
  return list.sort((x,y)=>ranking(x,y)||x.name.localeCompare(y.name,"en")||x.id-y.id);
}
export function validGame(r){
  return Number.isSafeInteger(r?.id)&&r.id>0&&typeof r.name==="string"&&r.name.trim().length>0&&Number.isSafeInteger(r.count)&&r.count>=0;
}
export function validList(data){
  return Number.isFinite(Date.parse(data?.fetchedAt))&&Array.isArray(data.results)&&data.results.length<=1500&&
    data.results.every(validGame)&&typeof data.truncated==="boolean";
}
