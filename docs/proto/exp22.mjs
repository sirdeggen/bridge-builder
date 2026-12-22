import { cross, legal } from './truss.mjs';
import { TRAINS } from './puzzles.mjs';
import { PUZZLES } from './puzzles.mjs';
const raw=PUZZLES.find(p=>p.id==='the-vine-road'); const pz={...raw,train:TRAINS.cart,sagLimit:0.3};
const road=raw.solutions[0].filter(m=>m.kind==='plank');
const r=(a,c)=>({kind:'rope',a,b:c});
const cable=[r('P1','C2'),r('C2','C3'),r('C3','C4'),r('C4','C5'),r('C5','C6'),r('C6','P2')]; const hang=[2,3,4,5,6].map(i=>r('C'+i,'D'+i));
const diag=[['C2','D3'],['C3','D2'],['C3','D4'],['C4','D3'],['C4','D5'],['C5','D4'],['C5','D6'],['C6','D5']].map(([a,c])=>r(a,c));
const sets={'susp':[...cable,...hang],'susp+X all 8':[...cable,...hang,...diag],'susp + 4 diag (C2-D3,C3-D4? )':[...cable,...hang,diag[0],diag[2],diag[5],diag[7]],'susp+ C3-D4,C5-D4':[...cable,...hang,diag[2],diag[5]],'susp + C2D3 C6D5':[...cable,...hang,diag[0],diag[7]],'susp+C4D3,C4D5':[...cable,...hang,diag[3],diag[4]],'susp+ C3D2 C3D4 C5D4 C5D6':[...cable,...hang,diag[1],diag[2],diag[5],diag[6]]};
for(const [k,ms] of Object.entries(sets)){ const bad=ms.filter(m=>!legal(pz,m)); const x=cross(pz,[...road,...ms],{},0.25); console.log(k.padEnd(36),x.ok?'OK  ':'FAIL',x.reason.padEnd(6),'sag',x.sag.toFixed(3),'use',x.worstUse.toFixed(2),'ropes',ms.length,bad.length?'ILLEGAL '+bad.map(m=>m.a+'-'+m.b):''); }
