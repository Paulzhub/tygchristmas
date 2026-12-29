/* Checks google-sheet/Code.gs against a made-up sheet: what it accepts and refuses, hearts, deleting, and lost tabs. Run: node tests/sheet.js */
const G=require('./fake-sheet');const K='a'.repeat(48);let i=0,bad=0;const nid=()=>'0000000a-0000-4000-8000-'+(i++).toString(16).padStart(12,'0');
const w=(o={})=>({event:'new-year-2027',id:nid(),from:'Ann',to:'',text:'hello',key:K,...o});
const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)bad++;ok||console.log('FAIL',n,JSON.stringify(a)+' want '+JSON.stringify(b))};
for(const set of [false,true]){let g=G();if(set)g.setup();const t=set?' (after setup)':' (before setup)';
 eq('invented name refused'+t,g.post(w({event:'rude-words-2027'})).why,'event');
 eq('__proto__/constructor names',[g.post(w({event:'__proto__'})).why,g.get('constructor').why],['event','event']);
 eq('no junk tab',Object.keys(g.tabs).filter(x=>/Rude|proto/.test(x)),[]);
 eq('real occasion saves',g.post(w()).ok,true);eq('TYG page saves',g.post(w({event:'friends-2027'})).ok,true);
 eq('finished Christmas closed'+t,g.post(w({event:'christmas-2026'})).why,'closed');
 eq('Christmas still reads',g.get('christmas-2026').ok,true);
 g.clock.now=Date.parse('2027-01-03T00:30:00+05:30');eq('half an hour after the end still saved',g.post(w()).ok,true);
 g.clock.now=Date.parse('2027-01-03T01:01:00+05:30');eq('closed after',g.post(w()).why,'closed');eq('TYG page open after',g.post(w({event:'friends-2027'})).ok,true);}
let g=G();g.setup();const L=g.tabs.Occasions.rows;eq('tab',L[0],['Occasion','Last day','Taking wishes']);
const one=w();g.post(one);eq('resent once',[g.post(one).ok,g.get(one.event).wishes.length],[true,1]);
L.push(['Easter 2027',new Date('2027-03-28T18:30:00Z'),'']);g.clock.now+=46000;eq('new row, typed loosely, real date',g.post(w({event:'easter-2027'})).ok,true);eq('tab name',!!g.tabs['Easter 2027'],true);
eq('heart',g.post({action:'heart',event:one.event,id:one.id,key:'b'.repeat(12),on:true}).hearts,1);
L.find(r=>r[0]=='new-year-2027')[2]=false;g.clock.now+=46000;
eq('paused',[g.post(w()).why,g.post({action:'heart',event:one.event,id:one.id,key:'c'.repeat(12),on:true}).why,g.get(one.event).wishes.length],['closed','closed',1]);
eq('wrong key',g.post({action:'delete',event:one.event,id:one.id,key:'b'.repeat(48)}).why,'key');eq('own delete while paused',[g.post({action:'delete',event:one.event,id:one.id,key:K}).ok,(g.clock.now+=21000,g.get(one.event).wishes.length)],[true,0]);
g=G();const a=w(),b=w();g.post(a);g.post(b);let h=0;for(let k=0;k<240;k++)h=g.post({action:'heart',event:a.event,id:a.id,key:k.toString(16).padStart(12,'0'),on:true}).hearts||h;
eq('one wish flooded with hearts',h,40);eq('others still get hearts',g.post({action:'heart',event:a.event,id:b.id,key:'b'.repeat(12),on:true}).hearts,1);
for(const d of ['__proto__','constructor','evil-00001'])eq('id '+d,g.post(w({id:d})).why,'bad');
eq('null, list, number, object',[g.post('null').why,g.post('[]').ok,g.post('5').why,g.post(w({from:{a:1}})).why],['bad',false,'bad','bad']);
for(const t of ['nine eight seven six five four three two','t.me/someone','example.com/pay','९८७६५४३२१०','9876/543/210','name (at) mail.com','987\u200b654\u200b3210','９８７６５４３２１０','a@b.com','https://x','98765 43210'])eq('stops '+JSON.stringify(t),g.post(w({text:t})).why,'bad');
g=G();for(const t of ['Happy New Year 2027! God bless you all.','Psalm 23:1-6, 103:1-5 and John 3:16, 17; 4:1','31/12/2026 was lovely','God bless you.In Jesus name','one two three, happy new year','Love and/or joy.Me too','Meet at 7.30 (at home)','👨‍👩‍👧 ❤️ 2026 to 2027','Nu leh pa\nkipaak e','See you at 10 or 11 or 12, room 45'])eq('allows '+JSON.stringify(t),[g.post(w({text:t})).ok],[true]);
eq('turned-round text cleaned',g.post(w({text:'\u202egnp.txt'})).wish.text,'gnp.txt');
/* Lost and renamed tabs */
const ev='new-year-2027',T='New Year 2027';
g=G();eq('never used: empty, not an error',g.get(ev),{ok:true,event:ev,wishes:[]});
const c=w();g.post(c);const later=()=>g.clock.now+=46000;later();eq('reads',g.get(ev).wishes.length,1);
let s=g.tabs[T];s.setName('Our New Year');later();eq('renamed tab still read',g.get(ev).wishes.length,1);eq('renamed tab still written',g.post(w()).ok,true);eq('no second tab',Object.keys(g.tabs),['Our New Year']);
delete g.tabs['Our New Year'];later();eq('deleted: list is an error',g.get(ev),{ok:false,why:'tab'});eq('deleted: new wish refused',g.post(w()).why,'tab');
eq('deleted: own delete',g.post({action:'delete',event:ev,id:c.id,key:K}).why,'tab');eq('deleted: heart',g.post({action:'heart',event:ev,id:c.id,key:'b'.repeat(12),on:true}).why,'tab');eq('others unaffected',g.post(w({event:'friends-2027'})).ok,true);
g.tabs[T]=s;s.n=T;later();eq('tab brought back',g.get(ev).wishes.length,2);
s.id=99;later();eq('brought back with another id',g.get(ev).wishes.length,2);
delete g.tabs[T];later();g.forget();eq('forgotten on purpose',g.get(ev).wishes,[]);eq('starts again',g.post(w()).ok,true);eq('forget keeps the others',!!g.props['tab friends-2027'],true);
// tabs from before this script: remembered on the first read; Wishes is still renamed
g=G();g.setup();s=g.tabs['Christmas 2026'];s.setName('Wishes');for(const k in g.props)delete g.props[k];later();eq('old Wishes tab',[g.get('christmas-2026').ok,Object.keys(g.tabs).includes('Christmas 2026'),!!g.props['tab christmas-2026']],[true,true,true]);
console.log(bad?bad+' FAILED':'The script of the sheet passed');process.exitCode=bad?1:0;
