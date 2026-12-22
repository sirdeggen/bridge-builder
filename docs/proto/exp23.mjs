import { cross, legal } from './truss.mjs';
import { TRAINS } from './puzzles.mjs';
const r=(a,c)=>({kind:'rope',a,b:c});
const mk=(rowFn)=>{ const pegs=[{id:'L',x:0,y:0,fix:'pin',deck:true},{id:'R',x:8,y:0,fix:'pin',deck:true},{id:'P1',x:1,y:3,fix:'pin'},{id:'P2',x:7,y:3,fix:'pin'},{id:'D1',x:1,y:0,fix:'pin',deck:true},{id:'D7',x:7,y:0,fix:'pin',deck:true}];
 for(let i=2;i<=6;i++){ pegs.push({id:'D'+i,x:i,y:0,deck:true}); } return pegs; };
const ids=['L','D1','D2','D3','D4','D5','D6','D7','R']; const road=ids.slice(1).map((b,i)=>({kind:'plank',a:ids[i],b}));
for (const [name,fn] of [['shallow 2.3/0.7',x=>2.3+0.7*((x-4)/3)**2],['mid 1.6/1.4',x=>1.6+1.4*((x-4)/3)**2],['deep 1.0/2.0',x=>1.0+2.0*((x-4)/3)**2],['deeper 0.6/2.4',x=>0.6+2.4*((x-4)/3)**2]]) {
 const pegs=mk(); const cy=(x)=>+fn(x).toFixed(2); for(let i=2;i<=6;i++) pegs.push({id:'C'+i,x:i,y:cy(i)});
 const cable=[r('P1','C2'),r('C2','C3'),r('C3','C4'),r('C4','C5'),r('C5','C6'),r('C6','P2')]; const hang=[2,3,4,5,6].map(i=>r('C'+i,'D'+i));
 for (const tr of ['light','cart']) { const pz={pegs,start:'L',end:'R',train:TRAINS[tr],grade:.5,pile:{},sagLimit:9}; const x=cross(pz,[...road,...cable,...hang],{},0.25); console.log(name.padEnd(18),tr.padEnd(6),'sag',x.sag.toFixed(3),'use',x.worstUse.toFixed(2)); } }
