// pasek z powrotem do portfolio; znika, gdy strona jest osadzona w ramce
(()=>{if(window.top!==window)return;
const id=location.pathname.split('/').pop().replace('.html',''),s=document.createElement('style'),n=document.createElement('nav'),p=getComputedStyle(document.body);
s.textContent='.pasek{background:#17181c;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:10px 24px;font:700 17px/1.2 Gabarito,"Segoe UI",sans-serif}.pasek a{color:#fff;text-underline-offset:4px}.pasek a:last-child{background:#ffd23f;color:#17181c;text-decoration:none;padding:11px 18px;border-radius:6px}.pasek a:last-child:hover{background:#ffe07a}.pasek a:focus-visible{outline:3px solid #fff;outline-offset:2px}';
n.className='pasek';n.setAttribute('aria-label','Portfolio');n.style.margin=`-${p.paddingTop} -${p.paddingRight} ${p.paddingTop} -${p.paddingLeft}`;
for(const [t,h] of [['Wszystkie projekty','index.html#biblioteka'],['Chcę coś takiego',`index.html?projekt=${id}#kontakt`]])n.append(Object.assign(document.createElement('a'),{textContent:t,href:h}));
document.head.append(s);document.body.prepend(n)})();
