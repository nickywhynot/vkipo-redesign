'use strict';
(() => {
  const data = window.KIPO_PROGRAMS;
  if (!Array.isArray(data)) return;
  const $ = (id) => document.getElementById(id);
  const fields = $('filters');
  const query = $('query');
  const direction = $('direction');
  const rows = new Map([...document.querySelectorAll('.program')].map(e => [e.dataset.slug, e]));
  const picked = new Set();
  const alias = {
    'meditsinskaya-optika':'оптика оптик оптометрия очки линзы',
    'razrabotku-i-upravlenie-programmnym-obespecheniem':'ит it программист программирование разработчик компьютеры код',
    'yurisprudentsiya':'юрист юридический право',
    'sestrinskoe-delo':'медсестра медбрат',
    'lechebnoe-delo':'медицина фельдшер',
    'farmatsiya':'аптека провизор лекарство',
    'prepodavanie-v-nachalnykh-klassakh-uchitel-nachalnykh-klassov':'педагог учитель начальных классов школа',
  };
  const norm = s => s.toLowerCase().replace(/ё/g, 'е').trim();
  const findGrade = () => fields.elements.grade.value;
  const params = new URLSearchParams(location.search);
  const initialGrade = params.get('grade') || '';
  if (['', '9', '11'].includes(initialGrade)) fields.elements.grade.value = initialGrade;
  query.value = (params.get('q') || '').slice(0, 100);
  if ([...direction.options].some(o => o.value === params.get('direction'))) direction.value = params.get('direction');
  const end = n => n % 100 > 10 && n % 100 < 15 ? 'специальностей' : n % 10 === 1 ? 'специальность' : n % 10 >= 2 && n % 10 <= 4 ? 'специальности' : 'специальностей';
  const base = k => 'После ' + k + ' класса';
  function textTerms(p, grade) {
    return Object.entries(p.terms)
      .filter(([k]) => !grade || k === grade)
      .flatMap(([k, forms]) => Object.entries(forms).map(([form, terms]) => base(k) + ' · ' + form.toLowerCase() + ' · ' + terms[0]));
  }
  function apply(update = true) {
    const grade = findGrade(), words = norm(query.value).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const p of data) {
      const row = rows.get(p.slug), term = row.querySelector('.program-term');
      const match = (!grade || p.terms[grade]) && (!direction.value || p.group === direction.value) && words.every(w => norm([p.name,p.role,alias[p.slug]||''].join(' ')).includes(w));
      row.hidden = !match;
      if (!match) row.open = false;
      if (match) count++;
      term.textContent = grade && p.terms[grade] ? Object.values(p.terms[grade]).map(v => v[0]).join(' / ') : Object.keys(p.terms).map(base).join(' / ');
      row.querySelector('[data-terms]').replaceChildren(...textTerms(p, grade).map(t => {const e=document.createElement('div');e.textContent=t;return e;}));
    }
    $('results').textContent = count + ' ' + end(count);
    $('empty').hidden = count !== 0;
    $('reset').hidden = !(grade || words.length || direction.value);
    if (update) {
      const p = new URLSearchParams();
      if (grade) p.set('grade', grade);
      if (query.value.trim()) p.set('q', query.value.trim());
      if (direction.value) p.set('direction', direction.value);
      const h = rows.get(location.hash.slice(1));
      history.replaceState(null, '', location.pathname + (p.size ? '?' + p : '') + (h && !h.hidden ? location.hash : ''));
    }
  }
  function reset() {fields.reset(); query.value='';direction.value=''; fields.elements.grade.value='';apply();query.focus();}
  function sync() {
    for (const [slug, row] of rows) {
      const b=row.querySelector('.pin'), on=picked.has(slug);
      b.setAttribute('aria-pressed',String(on));
      b.textContent = on ? '✓ В сравнении' : '＋ К сравнению';
      b.disabled = !on && picked.size >= 3;
    }
    $('comparebar').hidden = picked.size === 0;
    $('selected').textContent = 'Для сравнения: ' + picked.size + ' из 3';
    $('comparebtn').disabled = picked.size < 2;
  }
  for (const [slug, row] of rows) {
    const b = row.querySelector('.pin');
    b.hidden = false;
    b.addEventListener('click', () => {if (picked.has(slug)) picked.delete(slug); else if (picked.size<3) picked.add(slug);sync();});
  }
  fields.hidden = false;
  fields.addEventListener('submit',e=>e.preventDefault());
  fields.addEventListener('input',()=>apply());
  $('reset').addEventListener('click',reset);
  $('empty-reset').addEventListener('click',reset);
  $('clearcompare').addEventListener('click',() => {picked.clear();sync();query.focus();});
  $('comparebtn').addEventListener('click', () => {
    if(picked.size < 2)return;
    $('compareresults').replaceChildren(...[...picked].map(slug => {
      const p=data.find(x=>x.slug===slug), card=document.createElement('article');
      const h=document.createElement('h3');h.textContent=p.name;
      const role=document.createElement('p');role.textContent=p.role;
      card.append(h,role);
      for(const s of textTerms(p, '')) {const line=document.createElement('p');line.textContent=s;card.append(line);}
      const a = document.createElement('a');a.textContent='Официальная программа ↗︎';a.href='https://www.vkipo.ru/incoming/specialties/'+p.slug+'/';a.target='_blank';a.rel='noopener';card.append(a);
      return card;
    }));
    $('compare').showModal();
  });
  const deepLink=()=> {const active=rows.get(location.hash.slice(1));if(active&&!active.hidden){active.open=true;active.scrollIntoView({block:'nearest'});}};
  apply(false);
  sync();
  if (location.hash) requestAnimationFrame(deepLink);
  addEventListener('hashchange',deepLink);
})();
