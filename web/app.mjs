import {compare,progress,session,shelfRows,filter,validList,validGame} from "./model.mjs";
import {settings,systems} from "./config.mjs";

const $=id=>document.getElementById(id);
const el=(tag,text,className)=>{
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(className)node.className=className;
  return node;
};
const href=id=>"https://retroachievements.org/game/"+id;
const title=game=>game.name+" · "+systems[game.system];
const errors={
  missing:"The console service is not configured yet.",
  rejected:"RetroAchievements declined the service credential.",
  quota:"The service has reached its request limit.",
  limited:"Too many requests. Please try again later.",
  invalid:"The returned list could not be verified.",
  upstream:"RetroAchievements did not respond.",
  bad_request:"The system number was declined."
};
function setup({reviewed,games}){
  if(!games?.length||!games.every(g=>validGame(g)&&systems[g.system]&&Number.isSafeInteger(g.points)))throw Error("Bad library");
  const earned=new Map();
  const sides=["A","B"];
  const saved=new Map(games.map(r=>[String(r.id),r]));
  const selected=k=>saved.get($(k.toLowerCase()).value);
  const hash=new URLSearchParams(location.hash.slice(1));
  const sorted=filter(games);
  for(const [i,k] of sides.entries()){
    const id=k.toLowerCase(),sel=$(id),param=hash.get(id);
    for(const game of sorted)sel.add(new Option(title(game),game.id));
    sel.value=saved.has(param)?param:String(settings.initial[i]);
    sel.onchange=()=>{draw();list("keep")};
    $("earned"+k).oninput=()=>{
      const game=selected(k),value=$("earned"+k).value;
      const remaining=progress(game.count,value);
      if(remaining!==null)earned.set(game.id,value);
      else earned.delete(game.id);
      showProgress(k);
      if(selected("A")===selected("B")){
        const other=k==="A"?"B":"A";
        $("earned"+other).value=value;
        showProgress(other);
      }
      list("keep");
    };
  }
  function showProgress(k){
    const total=selected(k).count,field=$("earned"+k);
    const left=progress(total,field.value);
    field.setAttribute("aria-invalid",String(left===null));
    $("rest"+k).textContent=left===null?"Enter 0–"+total:left+" left";
  }
  function draw(){
    const a=selected("A"),b=selected("B"),{width,delta}=compare(a,b);
    $("delta").textContent=a===b?"Same game selected":delta===0?"Equal set sizes":(delta>0?"B":"A")+" has "+Math.abs(delta)+" more";
    $("link").href="#"+new URLSearchParams({a:a.id,b:b.id});
    sides.forEach((k,i)=>{
      const game=selected(k),field=$("earned"+k),link=$("link"+k);
      link.textContent=title(game)+" →";link.href=href(game.id);
      $("total"+k).textContent=game.count;
      $("points"+k).textContent=game.points+" pts";
      $("bar"+k).style.width=width[i]+"%";
      field.max=game.count;
      field.value=earned.get(game.id)??"0";
      showProgress(k);
    });
  }
  $("clear").onclick=()=>{earned.clear();draw();list("keep")};
  const all=Object.entries(systems).sort((a,b)=>a[1].localeCompare(b[1],"en"));
  const coverage=new Set(games.map(g=>g.system));
  for(const [id,name] of all){
    $("console").add(new Option(name,id));
    if(coverage.has(Number(id)))$("system").add(new Option(name,id));
  }
  $("console").value="1";
  $("edition").textContent=games.length+" games · "+coverage.size+" systems · Reviewed "+reviewed;
  let pageSize=settings.pageSize, shelf="all", previous;
  $("browse").onclick=()=>{
    $("search").focus({preventScroll:true});
    $("collection").scrollIntoView({block:"start"});
  };
  $("back").onclick=()=>{
    const pick=$("list").querySelector('[data-game="'+previous.id+'"] button.'+previous.side);
    if(!pick){$("browse").click();return;}
    pick.focus({preventScroll:true});
    pick.scrollIntoView({block:"center"});
  };
  function choose(k,g){
    $(k.toLowerCase()).value=String(g.id);
    previous={id:g.id,side:k.toLowerCase()};
    $("back").hidden=false;
    draw();
    list("keep");
    $("match").focus({preventScroll:true});
    $("match").scrollIntoView({block:"start"});
  }
  function row(g){
    const box=el("div",null,"game"),info=el("div");
    box.dataset.game=g.id;
    const a=el("a",g.name+" →");a.href=href(g.id);
    info.append(a,el("small",systems[g.system]));
    const stats=el("div",null,"stats");
    stats.append(el("b",g.count+" achievements"));
    stats.append(el("small",g.points+" pts"));
    const {state,left}=session(g,earned);
    if(state!=="new"){
      info.append(el("small",state==="done"?"Set complete":(g.count-left)+" earned · "+left+" left","personal "+state));
    }
    box.append(info,stats);
    const controls=el("div",null,"picks");
    for(const k of sides){
      const btn=el("button",k,k.toLowerCase());
      btn.setAttribute("aria-label","Choose "+title(g)+" for "+k);
      if(g===selected(k)){
        btn.setAttribute("aria-current","true");
        btn.setAttribute("aria-label",title(g)+" selected for "+k+". Return to comparison");
      }
      btn.onclick=()=>choose(k,g);
      controls.append(btn);
    }
    box.append(controls);
    return box;
  }
  const tabs=$("shelf").querySelectorAll("button");
  for(const tab of tabs)tab.onclick=()=>{shelf=tab.value;list()};
  function list(mode="reset"){
    const matches=filter(games,{query:$("search").value,system:$("system").value,limit:$("cap").value,sort:$("order").value,earned});
    const {counts,rows}=shelfRows(matches,earned,shelf);
    for(const tab of tabs){
      tab.setAttribute("aria-pressed",String(tab.value===shelf));
      if(tab.value!=="all")$(tab.value).textContent=counts[tab.value];
    }
    if(mode==="more")pageSize+=settings.pageSize;
    else if(mode==="reset")pageSize=settings.pageSize;
    const shown=rows.slice(0,pageSize);
    let note="No matches. Try a different title or reset the filters.";
    if(rows.length)note="Showing "+shown.length+" of "+rows.length+" matches";
    else if(shelf!=="all" && matches.length)note=shelf==="started"?
      "No games in progress here. Enter an earned count above or reset the filters.":
      "No completed sets here. Enter all achievements earned for a set above or reset the filters.";
    if($("count").textContent!==note)$("count").textContent=note;
    $("list").replaceChildren(...shown.map(g=>row(g)));
    $("back").textContent=shown.some(g=>g.id===previous?.id)?"Back to game list ↓":"Back to filters ↓";
    $("more").hidden=shown.length===rows.length;
    if(mode==="more")$("list").children[pageSize-settings.pageSize]?.querySelector("a").focus();
  }
  for(const id of ["search","system","cap","order"])$(id).oninput=()=>list();
  $("more").onclick=()=>list("more");
  $("reset").onclick=()=>{
    shelf="all";
    $("search").value="";
    for(const id of ["system","cap","order"])$(id).selectedIndex=0;
    list();
  };
  draw();list();lookup();
  $("loading").hidden=true;$("atlas").hidden=false;
}
function lookup(){
  let results=[],request,limit=0;
  function render(more=false){
    limit=more?limit+settings.pageSize:settings.pageSize;
    const filtered=filter(results,{query:$("query").value});
    const shown=filtered.slice(0,limit);
    $("found").textContent=filtered.length?"Showing "+shown.length+" of "+filtered.length+" matches":"No returned titles match.";
    $("live").replaceChildren(...shown.map(g=>{
      const box=el("div",null,"game"),a=el("a",g.name+" →");
      a.href=href(g.id);box.append(a,el("b",g.count+" achievements"));return box;
    }));
    $("next").hidden=shown.length===filtered.length;
    if(more)$("live").children[limit-settings.pageSize]?.querySelector("a").focus();
  }
  function clear(){
    request?.abort();request=null;
    $("status").textContent="";$("query").value="";
    results=[];$("live").replaceChildren();$("remote").hidden=true;
  }
  $("console").onchange=clear;
  $("next").onclick=()=>render(true);
  $("query").oninput=()=>render();
  $("fetch").onclick=async()=>{
    clear();
    const controller=new AbortController();request=controller;
    const system=$("console").value;
    const label=systems[system]+" · ";
    $("status").textContent=label+"Loading console list…";
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(settings.endpoint+"?console="+encodeURIComponent(system),{
        signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"
      });
      const data=await response.json();
      if(request!==controller)return;
      if(controller.signal.aborted)throw Error("Timeout");
      if(!response.ok||!validList(data)){
        const key=data?.error?.code;
        $("status").textContent=label+(Object.hasOwn(errors,key)?errors[key]:errors.invalid)+" Saved games remain available.";
        return;
      }
      results=data.results;
      $("status").textContent=label+results.length+" titles · Fetched "+data.fetchedAt+(data.truncated?" · Partial list":"");
      $("remote").hidden=false;render();
    }catch{
      if(request===controller)$("status").textContent=label+"Console list unavailable. Saved games remain available.";
    }finally{clearTimeout(timer)}
  };
}
fetch("./library.json").then(r=>r.json()).then(setup).catch(()=>{
  $("loading").textContent="The saved games could not be opened. Reload the page or visit RetroAchievements below.";
});
