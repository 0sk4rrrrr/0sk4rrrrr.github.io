const $=i=>document.getElementById(i),el=(t,p={},...k)=>{const n=Object.assign(document.createElement(t),p);n.append(...k);return n};
const zl=n=>new Intl.NumberFormat('pl-PL',{style:'currency',currency:'PLN',minimumFractionDigits:Number.isInteger(n)?0:2}).format(n);
const lm=(n,a,b,c)=>n+' '+({one:a,few:b}[new Intl.PluralRules('pl').select(n)]||c);
const iso=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const dni=(n,d=new Date())=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const plDate=s=>s.split('-').reverse().join('.');
const liczba=t=>{t=String(t).replace(/[\s\u00a0]|zł|pln/gi,'');if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');return t&&!isNaN(t)?+t:NaN};
const zapisz=(blob,nazwa)=>{const u=URL.createObjectURL(blob);el('a',{href:u,download:nazwa}).click();setTimeout(()=>URL.revokeObjectURL(u),2e3)};
// średnik i BOM dla polskiego Excela; apostrof blokuje wklejone formuły
const csv=(w,nazwa)=>zapisz(new Blob(['\ufeff'+w.map(r=>r.map(t=>'"'+String(t).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"').join(';')).join('\r\n')],{type:'text/csv'}),nazwa);
const przyciski=(box,lista,wybrany,fn)=>{const r=i=>{[...box.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j))};box.replaceChildren(...lista.map((t,i)=>el('button',{type:'button',className:'chip',textContent:t,onclick(){r(i);fn(i)}})));r(wybrany)};
console.assert(liczba('1 234,50 zł')===1234.5&&liczba('1.234,50')===1234.5&&liczba('12.5')===12.5&&isNaN(liczba('abc')));
