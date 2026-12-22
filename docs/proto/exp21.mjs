import { cross, legal } from './truss.mjs';
import { TRAINS } from './puzzles.mjs';
const pegs=[{id:'L',x:0,y:0,fix:'pin',deck:true},{id:'R',x:8,y:0,fix:'pin',deck:true},{id:'m',x:4,y:-2.2,fix:'pin'}];
for(let i=1;i<=7;i++) pegs.push({id:'D'+i,x:i,y:0,deck:true});
pegs.push({id:'T1',x:1,y:1.2},{id:'T7',x:7,y:1.2},{id:'T4',x:4,y:2.6});
const ids=['L','D1','D2','D3','D4','D5','D6','D7','R']; const road=ids.slice(1).map((b,i)=>({kind:'plank',a:ids[i],b}));
const b=(a,c)=>({kind:'beam',a,b:c}), r=(a,c)=>({kind:'rope',a,b:c});
const pz={pegs,start:'L',end:'R',train:TRAINS.lanterns,grade:.5,pile:{},sagLimit:0.2};
const brL=[b('L','T1'),b('T1','D1'),b('T1','D2')], brR=[b('R','T7'),b('T7','D7'),b('T7','D6')];
const T={
 'F1 pier3 + 2 brackets':[b('m','D3'),b('m','D4'),b('m','D5'),...brL,...brR],
 'F1b pier D4 only + brackets':[b('m','D4'),...brL,...brR],
 'F1c pier V(D3,D5)+brackets':[b('m','D3'),b('m','D5'),...brL,...brR],
 'F2 mast T4 + 4 ropes + pier D4 + brackets':[b('m','D4'),b('D4','T4'),r('T4','D2'),r('T4','D3'),r('T4','D5'),r('T4','D6'),...brL,...brR],
 'F3 mast, no pier, ropes':[b('D4','T4'),r('T4','D2'),r('T4','D3'),r('T4','D5'),r('T4','D6'),...brL,...brR],
 'F4 brackets+mast ropes+pier V':[b('m','D3'),b('m','D5'),b('D4','T4'),r('T4','D4'),...brL,...brR],
 'brackets only':[...brL,...brR],
 'pier3 + brackets, top chord ropes T1-T4-T7':[b('m','D3'),b('m','D4'),b('m','D5'),...brL,...brR,r('T1','T4'),r('T4','T7')],
};
for (const [k,ms] of Object.entries(T)) { const bad=ms.filter(m=>!legal(pz,m)); const x=cross(pz,[...road,...ms],{},0.25); console.log(k.padEnd(44),x.ok?'OK  ':'FAIL',x.reason.padEnd(6),'sag',x.sag.toFixed(3),'use',x.worstUse.toFixed(2),'b',ms.filter(m=>m.kind=='beam').length,'r',ms.filter(m=>m.kind=='rope').length,bad.length?'ILLEGAL '+JSON.stringify(bad):''); }
