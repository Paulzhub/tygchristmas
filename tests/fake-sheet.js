/* A made-up Google Sheet that runs google-sheet/Code.gs here on the computer. Nothing in it talks to Google. */
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=(file=path.join(__dirname,'../google-sheet/Code.gs'))=>{
 const tabs={},props={};let nid=1;let cache={};const clock={now:Date.UTC(2026,11,28,12)};
 class D extends Date{constructor(...a){a.length?super(...a):super(clock.now)}static now(){return clock.now}}
 const strip=v=>typeof v==='string'&&v[0]==="'"?v.slice(1):v;
 const mk=n=>{const s={n,rows:[],id:nid++,getSheetId:()=>s.id,insertCheckboxes(){},getLastRow:()=>s.rows.length,getMaxColumns:()=>26,setName(t){delete tabs[s.n];s.n=t;tabs[t]=s},appendRow(r){s.rows.push([...r,'','','','','','','',''].slice(0,8).map(strip))},setFrozenRows(){},setColumnWidth(){},deleteRow(i){s.rows.splice(i-1,1)},
  getRange(r,c,h=1,w=1){return{setFontWeight(){},setNumberFormat(){},insertCheckboxes(){},setNumberFormat(){},insertCheckboxes(){},getValues:()=>Array.from({length:h},(_,i)=>s.rows[r-1+i].slice(c-1,c-1+w)),setValues(v){v.forEach((row,i)=>(s.rows[r-1+i]??=[],0)||row.forEach((x,j)=>s.rows[r-1+i][c-1+j]=strip(x)))}}}};return tabs[n]=s};
 const x={Date:Object.assign(D,{}),JSON,SpreadsheetApp:{getActive:()=>({getSpreadsheetTimeZone:()=>'Asia/Kolkata',getSheets:()=>Object.values(tabs),getSheetByName:n=>tabs[n]||null,insertSheet:n=>mk(n)}),flush(){}},CacheService:{getScriptCache:()=>({get:k=>cache[k]&&cache[k].t>clock.now?cache[k].v:null,put(k,v,s){if(v.length>1e5)throw 1;cache[k]={v,t:clock.now+s*1e3}},remove(k){delete cache[k]}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty(k,v){props[k]=v},getProperties:()=>({...props}),deleteProperty(k){delete props[k]}})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})}};
 x.Utilities={formatDate:(d,z)=>new Intl.DateTimeFormat('en-CA',{timeZone:z}).format(d)};vm.createContext(x);vm.runInContext(fs.readFileSync(file,'utf8'),x);
 return{props,forget:()=>x.forgetDeletedTabs(),setup:()=>x.setup(),contact:x.contact,tabs,clock,get:e=>JSON.parse(x.doGet({parameter:{event:e}})),post:b=>JSON.parse(x.doPost({postData:{contents:typeof b==='string'?b:JSON.stringify(b)}}))};
};
