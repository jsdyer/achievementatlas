import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {settings,systems} from "../web/config.mjs";
import {progress,compare,session,shelfRows,filter,validGame,validList} from "../web/model.mjs";
const {games,reviewed}=JSON.parse(readFileSync("web/library.json"));
const [a,b]=settings.initial.map(id=>games.find(x=>x.id===id));
test("saved sets have unique source identifiers and known systems",()=>{
  assert.equal(reviewed,"2026-12-19");
  assert.equal(games.length,91);
  assert.equal(new Set(games.map(g=>g.id)).size,91);
  assert.equal(new Set(games.map(g=>g.system)).size,8);
  for(const g of games){
    assert(validGame(g)&&systems[g.system]&&Number.isInteger(g.points)&&g.points>=0);
    assert.deepEqual(Object.keys(g).sort(),["count","id","name","points","system"]);
  }
});
test("Game Boy vs NES and reversed order",()=>{
  assert.equal(a.count,13);assert.equal(b.count,37);
  assert.equal(a.points,177);assert.equal(b.points,480);
  assert.deepEqual(compare(a,b),{delta:24,width:[1300/37,100]});
  assert.equal(compare(b,a).delta,-24);
  assert.equal(compare(a,a).delta,0);
});
test("only integer counts in range",()=>{
  for(const n of ["",null,-1,"0.2","x","14"," ",NaN,Infinity])assert.equal(progress(13,n),null);
  assert.equal(progress(13,0),13);
  assert.equal(progress(13,"5"),8);
  assert.equal(progress(13,13),0);
});
test("filters intersect, search ignores case and diacritics and sorting leaves sources intact",()=>{
  const ids=games.map(g=>g.id);
  assert.deepEqual(filter(games,{query:"tEtRiS",limit:"20",system:"4"}),[a]);
  assert(filter(games,{query:"pokemon"}).length>=2);
  assert.equal(filter(games,{sort:"short"})[0].count,11);
  assert.equal(filter(games,{sort:"long"})[0].count,214);
  assert.deepEqual(ids,games.map(g=>g.id));
});
test("remote checks preserve zero counts and reject malformed results",()=>{
  const base={fetchedAt:"2026-12-19T00:00:00Z",truncated:true};
  assert.equal(validList({...base,results:[{id:1,name:"Test",count:0}]}),true);
  for(const data of [null,"html",{...base,results:[null]},{...base,results:[{id:-1,count:7,name:"Bad"}]}, {...base,results:Array(1501).fill(a)}]){
    assert.equal(validList(data),false);
  }
});

test("session shelves and remaining counts use distinct saved IDs",()=>{
  const other={id:39001,system:4,name:"Extra",count:3};
  const progressMap=new Map([[a.id,"3"],[b.id,"35"],[other.id,"3"]]);
  const saved=[a,b,other];
  const ranked=filter(saved,{sort:"left",earned:progressMap});
  assert.deepEqual(ranked,[other,b,a]);
  assert.deepEqual(shelfRows(ranked,progressMap,"started"),{counts:{started:2,done:1},rows:[b,a]});
  assert.deepEqual(shelfRows([a,other],progressMap,"done"),{counts:{started:1,done:1},rows:[other]});
  progressMap.set(b.id,"99");
  assert.deepEqual(session(b,progressMap),{left:37,state:"new"});
  assert.equal(session({...other,count:0},new Map()).state,"new");
  assert.equal(shelfRows(saved,new Map(),"started").rows.length,0);
  assert.deepEqual(saved,[a,b,other]);
});
