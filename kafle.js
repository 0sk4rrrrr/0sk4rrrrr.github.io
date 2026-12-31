// Działające kafle. Liczą tak samo jak pełne wersje (dostawa, sprzedaż, wycena, płytki).
{
const $k = id => document.querySelector(`#bib li[data-id="${id}"] .scena`);
const zl = n => Math.round(n).toLocaleString('pl') + ' zł';
const wcisniety = (grupa, b) => grupa.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
const guzik = (tekst, klik, p = {}, atr = {}) => {
  const b = Object.assign(document.createElement('button'), {type: 'button', textContent: tekst, ...p});
  Object.entries(atr).forEach(([k, v]) => b.setAttribute(k, v));
  b.onclick = () => klik(b);
  return b;
};
const kolka = (nazwy, kolory, start, wybor) => nazwy.map((n, i) => {
  const b = guzik('', x => { wcisniety(x.parentNode, x); wybor(i) }, {className: 'kolor', title: n}, {'aria-label': n, 'aria-pressed': i === start});
  b.style.setProperty('--c', kolory[i]);
  return b;
});

/* 1. dostawa: mapa OpenStreetMap, lokal na środku, skala jak zoom 11 */
{
  const el = $k('dostawa'), LOKAL = [52.2297, 21.0122], W = 600, H = 440;
  const STREFY = [{km: 3, cena: 0, min: 40, kolor: '#12824a'}, {km: 6, cena: 8, min: 60, kolor: '#2867e0'}, {km: 10, cena: 15, min: 100, kolor: '#8a4fd3'}];
  const ADRESY = {'Nowy Świat 15': [52.2319993, 21.0200097], 'Grochowska 200': [52.2458576, 21.0874263], 'Puławska 300': [52.1470158, 21.0170161], 'Modlińska 310': [52.3439946, 20.952057]};
  const skala = 2 ** 11 * 256 / 360;                       // px na stopień długości
  const merk = lat => Math.asinh(Math.tan(lat * Math.PI / 180)) * 180 / Math.PI;
  const naPx = ([lat, lon]) => [W / 2 + (lon - LOKAL[1]) * skala, H / 2 - (merk(lat) - merk(LOKAL[0])) * skala];
  const naGeo = (x, y) => {
    const m = (merk(LOKAL[0]) - (y - H / 2) / skala) * Math.PI / 180;
    return [Math.atan(Math.sinh(m)) * 180 / Math.PI, LOKAL[1] + (x - W / 2) / skala];
  };
  const km = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)) };
  const pxNaKm = 1000 / (156543.03392 * Math.cos(LOKAL[0] * Math.PI / 180) / 2 ** 11);
  console.assert(Math.abs(km(LOKAL, naGeo(W / 2 + 6 * pxNaKm, H / 2)) - 6) < .05);
  el.innerHTML = `<svg class="mapa" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa Warszawy ze strefami dostawy. Kliknij, żeby policzyć cenę, albo wybierz adres pod mapą.">
    <image href="img/mapa-kafel.jpg" width="${W}" height="${H}"/>
    ${STREFY.map(s => `<circle cx="${W / 2}" cy="${H / 2}" r="${s.km * pxNaKm}" fill="${s.kolor}" fill-opacity=".06" stroke="${s.kolor}" stroke-width="3"/>`).join('')}
    <path class="droga" stroke="#17181c" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${W / 2}" cy="${H / 2}" r="9" fill="#ffd23f" stroke="#17181c" stroke-width="4"/>
    <g class="pinezka"><circle r="11" stroke="#fff" stroke-width="4"/></g>
    <rect x="${W - 176}" y="${H - 24}" width="176" height="24" fill="#fff" opacity=".9"/><text x="${W - 6}" y="${H - 7}" text-anchor="end" font-size="16" fill="#17181c">© OpenStreetMap</text></svg>
    <div class="legenda">${STREFY.map(s => `<span style="--c:${s.kolor}">do ${s.km} km ${s.cena ? s.cena + ' zł' : 'gratis'}</span>`).join('')}</div>
    <div class="wynik" role="status"><strong></strong><span></span></div><div class="rzad adresy"></div>`;
  const svg = el.querySelector('svg'), rzad = el.querySelector('.adresy');
  const licz = geo => {
    const d = km(LOKAL, geo), s = STREFY.find(z => d <= z.km), [x, y] = naPx(geo);
    el.querySelector('.droga').setAttribute('d', `M${W / 2} ${H / 2}L${x} ${y}`);
    el.querySelector('.pinezka').style.transform = `translate(${x}px,${y}px)`;
    el.querySelector('.pinezka circle').setAttribute('fill', s ? s.kolor : '#b3261e');
    el.querySelector('.wynik strong').textContent = s ? (s.cena ? `Dostawa ${s.cena} zł` : 'Dostawa gratis') : 'Tu nie dowozimy';
    el.querySelector('.wynik span').textContent = `${d.toFixed(1).replace('.', ',')} km od lokalu` + (s ? `, zamówienie od ${s.min} zł` : ', dowozimy do 10 km');
  };
  svg.onclick = e => {
    const r = svg.getBoundingClientRect();
    wcisniety(rzad, null);
    const b = 2; // ramka mapy nie należy do rysunku
    licz(naGeo((e.clientX - r.left - b) / (r.width - 2 * b) * W, (e.clientY - r.top - b) / (r.height - 2 * b) * H));
  };
  rzad.append(...Object.entries(ADRESY).map(([n, g]) => guzik(n, b => { wcisniety(rzad, b); licz(g) }, {}, {'aria-pressed': false})));
  rzad.children[1].click();
}

/* 2. rezerwacje: trzy najbliższe dni robocze, tylko wolne godziny */
{
  const el = $k('rezerwacje'), dni = [];
  const SWIETA = ['1-1', '1-6', '5-1', '5-3', '8-15', '11-1', '11-11', '12-24', '12-25', '12-26'];   // ta sama lista co w rezerwacje.html
  for (const d = new Date(); dni.length < 3;) { d.setDate(d.getDate() + 1); if (d.getDay() && !SWIETA.includes(`${d.getMonth() + 1}-${d.getDate()}`)) dni.push(new Date(d)) }
  const hh = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  // jak w pełnej wersji: te same usługi i zajęte terminy, sobota 9-13
  const USLUGI = [['Konsultacja', 30, 120], ['Masaż leczniczy', 45, 150], ['Terapia', 60, 190]];
  const wolne = (d, czas) => {
    const s = d.getDate() * 7 + d.getMonth() * 3, zajete = [[570 + s % 4 * 30, 60], [690 + s % 3 * 30, 45], [840 + s % 5 * 15, 90]];
    const koniec = d.getDay() === 6 ? 780 : 1020, w = [];
    for (let g = 540; g + czas <= koniec; g += 15) if (!zajete.some(([a, c]) => g < a + c && a < g + czas)) w.push(g);
    return w.length > 12 ? Array.from({length: 12}, (_, i) => w[Math.round(i * (w.length - 1) / 11)]) : w;
  };
  const moje = new Map();
  el.innerHTML = '<div class="uslugi"></div><div class="rzad dni"></div><div class="godziny"></div><div class="wynik" role="status"></div>';
  const [lista, rzad, siatka, info] = el.children;
  let u = 1, dzien = dni.find(d => d.getDay() !== 6);
  const nazwa = d => d.toLocaleDateString('pl', {weekday: 'short', day: 'numeric', month: 'short'});
  const rysuj = () => {
    const [usluga, czas, cena] = USLUGI[u], klucz = `${u} ${dzien.toDateString()}`, wybrana = moje.get(klucz);
    siatka.replaceChildren(...wolne(dzien, czas).map(g => guzik(hh(g), () => { moje.set(klucz, g); rysuj(); siatka.querySelector('[aria-pressed=true]').focus({preventScroll: true}) }, {}, {'aria-pressed': g === wybrana})));
    const t = document.createElement('span');
    t.textContent = wybrana ? `${usluga}: ${nazwa(dzien)}, ${hh(wybrana)}, ${zl(cena)}` : 'Kliknij godzinę, żeby zarezerwować.';
    info.replaceChildren(t);
    if (wybrana) info.append(guzik('Cofnij', () => { moje.delete(klucz); rysuj() }));
  };
  lista.append(...USLUGI.map(([n, czas, cena], i) => {
    const b = guzik('', x => { u = i; wcisniety(lista, x); rysuj() }, {}, {'aria-pressed': i === u});
    b.append(Object.assign(document.createElement('span'), {textContent: `${n}, ${czas} min`}), Object.assign(document.createElement('b'), {textContent: zl(cena)}));
    return b;
  }));
  rzad.append(...dni.map(d => guzik(nazwa(d), b => { dzien = d; wcisniety(rzad, b); rysuj() }, {}, {'aria-pressed': d === dzien})));
  rysuj();
}

/* 3. sprzedaż: te same przykładowe dane co w pełnej wersji */
{
  const el = $k('sprzedaz');
  const P = [[14, 79], [18, 32], [9, 45], [3, 189], [16, 19]];   // [sztuki, cena]
  const miesiace = [5, 4, 3, 2, 1, 0].map(m => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1 - m);
    let suma = 0;
    P.forEach(([b, c], i) => { for (const x of [4, 17]) suma += c * Math.round(b * (1 + (5 - m) * (i === 0 ? .13 : i === 2 ? -.07 : .03)) + ((m * 7 + i * 5 + x) % 5) - 2) });
    return {suma, krotko: d.toLocaleDateString('pl', {month: 'short'}), pelna: d.toLocaleDateString('pl', {month: 'long'})};
  });
  const max = Math.max(...miesiace.map(m => m.suma)), razem = miesiace.reduce((a, m) => a + m.suma, 0);
  el.innerHTML = '<div class="wynik" role="status"><strong></strong><span></span></div><div class="slupki"></div><div class="wynik"><span></span><span></span></div>';
  const [info, slupki, dol] = el.children;
  dol.firstChild.textContent = `Pół roku razem: ${zl(razem)}`;
  dol.lastChild.textContent = `Średnio w miesiącu: ${zl(razem / 6)}`;
  const pokaz = (i, b) => {
    wcisniety(slupki, b);
    const m = miesiace[i], zm = i ? Math.round((m.suma / miesiace[i - 1].suma - 1) * 100) : null;
    info.firstChild.textContent = zl(m.suma);
    info.lastChild.textContent = m.pelna + (zm === null ? ', początek okresu' : `, ${zm >= 0 ? '+' : ''}${zm}% do poprzedniego`);
  };
  slupki.append(...miesiace.map((m, i) => {
    const b = guzik('', x => pokaz(i, x), {}, {'aria-label': `${m.pelna}: ${zl(m.suma)}`});
    const s = document.createElement('i'); s.style.setProperty('--h', `${Math.round(m.suma / max * 100)}%`);
    const k = Object.assign(document.createElement('span'), {className: 'slup'});
    k.style.cssText = 'flex:1;display:flex;align-items:flex-end;width:100%';
    k.append(s);
    b.append(k, Object.assign(document.createElement('b'), {textContent: m.krotko}));
    return b;
  }));
  pokaz(5, slupki.lastChild);
}

/* 4. wycena szafy: ten sam cennik co w pełnej wersji (bez drzwi) */
{
  const el = $k('wycena');
  const NAZWY = ['Biały', 'Dąb', 'Orzech', 'Grafit', 'Szałwia'], KOL = ['#f7f7f4', '#c99a5f', '#7b4b2c', '#43474f', '#93a58c'];
  const koszt = (w, h, s, p) => { const k = Math.round(w * h / 1e4 * 390) + s * 145 + p * 48; return k + Math.round(k * .12) };
  console.assert(koszt(200, 250, 2, 3) === Math.round((1950 + 290 + 144) * .12) + 1950 + 290 + 144);
  const suwak = (id, nazwa, min, max, step, v) => `<label><span></span><input type="range" data-k="${id}" data-n="${nazwa}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  el.innerHTML = `<svg viewBox="0 0 360 300" role="img" aria-label="Rysunek szafy"></svg>
    <div class="suwaki">${suwak('w', 'Szerokość', 100, 320, 5, 240)}${suwak('h', 'Wysokość', 200, 280, 5, 250)}${suwak('s', 'Szuflady', 0, 5, 1, 3)}${suwak('p', 'Półki', 0, 10, 1, 5)}</div>
    <div class="rzad kolory"></div><div class="wynik" role="status"><strong></strong><span>z montażem, bez drzwi</span></div>`;
  let ko = 1;
  const rysuj = () => {
    const v = {};
    el.querySelectorAll('input').forEach(i => { v[i.dataset.k] = +i.value; i.previousElementSibling.textContent = `${i.dataset.n}: ${i.value}${'wh'.includes(i.dataset.k) ? ' cm' : ''}` });
    const {w, h, s, p} = v, c = KOL[ko], X = (360 - w) / 2, Y = 290 - h, n = Math.max(2, Math.round(w / 80)), m = w / n;
    let g = `<path d="M0 292H360" stroke="#c5cad3" stroke-width="3"/><rect x="${X}" y="${Y}" width="${w}" height="${h}" fill="${c}" stroke="#17181c" stroke-width="3"/>`;
    for (let i = 1; i < n; i++) g += `<path d="M${X + i * m} ${Y}V290" stroke="#17181c" stroke-width="2"/>`;
    for (let i = 0; i < s; i++) g += `<rect x="${X + 3}" y="${290 - (i + 1) * 24}" width="${m - 6}" height="21" fill="${c}" stroke="#17181c" stroke-width="1.5"/><path d="M${X + m / 2 - 8} ${290 - i * 24 - 14}h16" stroke="#17181c" stroke-width="2.5"/>`;
    const mod = n > 2 ? n - 2 : 1, ile = Array.from({length: mod}, (_, i) => Math.floor(p / mod) + (i < p % mod ? 1 : 0));
    ile.forEach((q, i) => { const k = i + 1, dol = 290; for (let j = 1; j <= q; j++) g += `<path d="M${X + k * m} ${Y + (dol - Y) * j / (q + 1)}h${m}" stroke="#17181c" stroke-width="3"/>` });
    // ostatni moduł: drążek z ubraniami (przy dwóch modułach półki są w pierwszym)
    const o = X + (n > 2 ? n - 1 : 0) * m, dl = Math.min(95, h - (n > 2 ? 0 : s * 24) - 55);
    g += `<path d="M${o + 5} ${Y + 24}h${m - 10}" stroke="#17181c" stroke-width="4"/>`;
    ['#1f3fa8', '#c4262e', '#1d7a5f'].forEach((f, i) => { const x = o + m * (i + 1) / 4, a = m / 9; g += `<path d="M${x} ${Y + 24}v7l${a} 10v${dl - i * dl / 7}h${-2 * a}v${-(dl - i * dl / 7)}l${a} -10" fill="${f}" stroke="#17181c" stroke-width="1.5" stroke-linejoin="round"/>` });
    el.querySelector('svg').innerHTML = g;
    el.querySelector('.wynik strong').textContent = zl(koszt(w, h, s, p));
  };
  el.querySelector('.kolory').append(...kolka(NAZWY, KOL, ko, i => { ko = i; rysuj() }));
  el.querySelectorAll('input').forEach(i => i.oninput = rysuj);
  rysuj();
}

/* 5. grafika meczowa */
{
  const el = $k('grafika-meczowa');
  const BARWY = [['#c4262e', '#fff'], ['#12305e', '#fff'], ['#12824a', '#fff'], ['#ffd23f', '#17181c']];
  el.innerHTML = `<div class="plakat"><svg viewBox="0 0 400 380" role="img"><rect class="tlo" width="400" height="380"/>
    <path d="M250 0h70L220 380h-70z" fill="#000" opacity=".16"/><path d="M345 0h22L267 380h-22z" fill="#fff" opacity=".18"/>
    <g class="napisy"><text class="haslo" x="200" y="64" font-size="30"></text><text class="w" x="200" y="232" font-size="150"></text>
    <text x="105" y="306" font-size="28">ORŁY</text><text x="295" y="306" font-size="28">WZÓR</text>
    <text x="200" y="354" font-size="15">KOLEJKA 14 · SOBOTA</text></g></svg></div>
    <div class="stery"></div><div class="rzad barwy"><span class="druzyna">Barwy:</span></div>`;
  const wynik = [3, 1], svg = el.querySelector('svg');
  const rysuj = () => {
    const [a, b] = wynik, haslo = a > b ? 'WYGRANA!' : a < b ? 'WALCZYMY DALEJ' : 'REMIS';
    el.querySelector('.haslo').textContent = haslo;
    el.querySelector('.w').textContent = `${a}:${b}`;
    svg.setAttribute('aria-label', `${haslo} Orły ${a}, Wzór ${b}`);
  };
  const barwa = i => { el.querySelector('.tlo').setAttribute('fill', BARWY[i][0]); el.querySelector('.napisy').setAttribute('fill', BARWY[i][1]) };
  el.querySelector('.stery').append(...['Orły', 'Wzór'].map((n, i) => {
    const d = document.createElement('div'); d.className = 'rzad';
    const zmien = o => () => { wynik[i] = Math.max(0, Math.min(99, wynik[i] + o)); rysuj() };
    d.append(Object.assign(document.createElement('span'), {className: 'druzyna', textContent: n}),
      guzik('−', zmien(-1), {className: 'licz'}, {'aria-label': `Mniej goli: ${n}`}), guzik('+', zmien(1), {className: 'licz'}, {'aria-label': `Gol dla: ${n}`}));
    return d;
  }));
  el.querySelector('.barwy').append(...kolka(['Czerwone', 'Granatowe', 'Zielone', 'Żółte'], BARWY.map(b => b[0]), 0, barwa));
  barwa(0); rysuj();
}

/* 6. łazienki: ściana z płytek */
{
  const el = $k('lazienki'), W = 400, H = 380, F = 4, PODLOGA = 334;
  const KOL = [['Kobalt', 226, 68, 40], ['Butelkowa zieleń', 160, 62, 30], ['Terakota', 17, 56, 50], ['Puder', 352, 52, 76]];
  const UKLAD = {Prosty: [50, 50, 0], 'Cegiełka': [80, 34, .5], Pionowy: [32, 96, 0]};
  const los = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x) };
  el.innerHTML = `<div class="sciana"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Łazienka z wanną na tle płytek"><rect width="${W}" height="${H}" fill="#e9ebf0"/><g></g>
    <rect y="${PODLOGA}" width="${W}" height="${H - PODLOGA}" fill="#d8d3c8"/><path d="M0 ${PODLOGA}H${W}" stroke="#17181c" stroke-width="3"/>
    <path d="M300 212V140c0-32-52-32-52 0v14" fill="none" stroke="#17181c" stroke-width="10" stroke-linecap="round"/>
    <path d="M100 310l-14 24M300 310l14 24" stroke="#17181c" stroke-width="12" stroke-linecap="round"/>
    <path d="M56 222H344C344 286 312 314 270 314H130C88 314 56 286 56 222Z" fill="#fff" stroke="#17181c" stroke-width="3"/>
    <rect x="40" y="210" width="320" height="20" rx="10" fill="#fff" stroke="#17181c" stroke-width="3"/></svg></div>
    <div class="rzad uklady"></div><div class="rzad kolory"></div>`;
  const g = el.querySelector('g');
  let ko = 0, uk = 'Prosty';
  const maluj = () => g.querySelectorAll('.t').forEach((r, i) => { const [, h, s, l] = KOL[ko]; r.style.fill = `hsl(${h} ${s}% ${(l + (los(i + 1) - .5) * 7).toFixed(1)}%)` });
  const sciana = () => {
    const [w, h, o] = UKLAD[uk]; let t = '';
    for (let y = 0, r = 0; y < PODLOGA; y += h, r++) for (let x = -(r % 2) * o * w; x < W; x += w) t += `<rect class="t" x="${x + F / 2}" y="${y + F / 2}" width="${w - F}" height="${h - F}" rx="2"/>`;
    g.innerHTML = t; maluj();
  };
  el.querySelector('.kolory').append(...kolka(KOL.map(k => k[0]), KOL.map(([, h, s, l]) => `hsl(${h} ${s}% ${l}%)`), 0, i => { ko = i; maluj() }));
  el.querySelector('.uklady').append(...Object.keys(UKLAD).map(n => guzik(n, b => { uk = n; wcisniety(b.parentNode, b); sciana() }, {}, {'aria-pressed': n === uk})));
  sciana();
}
}

/* wejście kafli i słupków, gdy pojawią się na ekranie */
if ('IntersectionObserver' in window) {
  const w = new IntersectionObserver(e => e.forEach(x => { if (x.isIntersecting) { x.target.classList.remove('czeka'); w.unobserve(x.target) } }), {threshold: .08});
  document.querySelectorAll('#bib li').forEach(l => { if (l.getBoundingClientRect().top > innerHeight) { l.classList.add('czeka'); w.observe(l) } });
}

// „Chcę takie u siebie”: projekt i pasująca usługa trafiają do formularza
{
const USLUGA = {dostawa: 1, rezerwacje: 1, sprzedaz: 3, wycena: 1, 'grafika-meczowa': 3, lazienki: 2, menu: 1, platnosci: 3, sklep: 2, zamowienia: 3, wzory: 3, crm: 4, seo: 0, sms: 3, dane: 5, karty: 5};
const znak = document.getElementById('wybor');
const dopasuj = id => {
  const li = document.querySelector(`#bib li[data-id="${CSS.escape(id || '')}"]`);
  if (!li) return;
  wybrany = li.querySelector('h3').textContent;
  document.querySelector(`[name=co][value="${USLUGA[id]}"]`).checked = true;
  znak.textContent = 'Wybrany projekt: ' + wybrany;
  znak.hidden = false;
  odswiez();
};
dopasuj(PAR.get('projekt'));
document.querySelectorAll('#bib .chce').forEach(a => a.onclick = e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  dopasuj(a.closest('li').dataset.id);
  document.getElementById('kontakt').scrollIntoView();
  document.getElementById('opis').focus({preventScroll: true});
});
}
