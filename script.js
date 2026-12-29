"use strict";

// В архива пазим предметите, оценките и настройките на симулатора.
const KEY = "srochnik-v1";
const $ = selector => document.querySelector(selector);
const number = value => value === null ? "—" : value.toFixed(2).replace(".", ",");
const names = ["Слаб", "Среден", "Добър", "Мн. добър", "Отличен"];
const term = value => Math.floor(Math.round(value * 100) / 100 + 0.5);
const termName = value => value === null ? "Без оценки" : names[term(value) - 2] + " (" + term(value) + ")";
const safe = value => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const uid = () => crypto.randomUUID();
const styles = [["math","#b29af2"],["globe","#64cfa0"],["language","#7ba9fa"],["code","#efa36e"],["book","#e9c168"]];
const paths = {
  cap:'<path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v5q6 5 12 0v-5m4-2v7"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  book:'<path d="M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M20 15a9 9 0 0 1-11-12 9 9 0 1 0 11 12Z"/>',
  database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
  down:'<path d="m7 10 5 5 5-5"/>',plus:'<path d="M12 5v14M5 12h14"/>',
  chart:'<path d="M3 20h18M6 16v-5m6 5V4m6 12V8"/>',trend:'<path d="m3 17 6-7 4 4 8-9m-6 0h6v6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',record:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',calculator:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 7h8m-8 5h1m5 0h1m-7 5h1m5 0h1"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',math:'<path d="m2 13 3-1 3 6 4-14h10m-9 13 6-7m-6 0 6 7"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  language:'<path d="M2 6h13M8 3v3m4 0c-1 6-5 10-10 12m3-9c2 4 4 6 8 8m1 4 4-11 4 11m-7-3h6"/>',
  code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-4-14-3 18"/>',dots:'<path d="M5 12h.1m6.9 0h.1m6.9 0h.1" stroke-width="3.5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',trash:'<path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15m-9 4v7m4-7v7"/>'
};
function icon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[key]+'</svg>';}
document.querySelectorAll("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon));
function newSubject(name, style) {
  return {id:uid(), name, style, grades:[], target:"5.50", custom:"5.50", future:6, pending:false, entryPending:false};
}
function initialData() {
  const subjects = ["Математика","География","Английски език","Програмиране"].map(newSubject);
  const samples = [[6,5,5,4,6],[5,6,6,5],[6,5,6,6,5],[5,4,5,6]];
  subjects.forEach((s,i) => s.grades = samples[i].map((value,j) => ({value, entered:j !== samples[i].length-1})));
  return {version:1, subjects, projected:false, light:false};
}
// При импорт проверяваме целия файл преди подмяна на текущите данни.
function readData(raw) {
  const d = JSON.parse(raw);
  if (!d || d.version !== 1 || !Array.isArray(d.subjects)) throw Error();
  const ids = new Set();
  for (const s of d.subjects) {
    if (!s || typeof s.id !== "string" || !/^[\w-]+$/.test(s.id) || ids.has(s.id) ||
        typeof s.name !== "string" || !s.name.trim() || !Array.isArray(s.grades) ||
        !s.grades.every(g => g && Number.isInteger(g.value) && g.value >= 2 && g.value <= 6 && typeof g.entered === "boolean")) throw Error();
    ids.add(s.id);
    if (!styles[s.style] || !Number.isInteger(s.style)) s.style = 0;
    if (!["5.50","4.50","3.50","2.50","custom"].includes(s.target)) s.target = "5.50";
    s.custom = typeof s.custom === "string" ? s.custom : "5.50";
    s.future = s.future === 5 ? 5 : 6;
    s.pending = s.pending === true;
    s.entryPending = s.entryPending === true;
  }
  return {...d, light:d.light === true, projected:d.projected === true};
}
let data;
let loadError = false;
try {
  const raw = localStorage.getItem(KEY);
  data = raw === null ? initialData() : readData(raw);
} catch {
  data = {version:1,subjects:[],projected:false,light:false};
  loadError = true;
}
function save() {
  if (window.saveAccountBook?.()) return;
  try {localStorage.setItem(KEY, JSON.stringify(data));}
  catch {$("#save-status").textContent = "Записът не успя. Запази архив чрез „Експорт“.";}
}
let timer;
function notify(message) {
  $("#notice").textContent = message;
  $("#notice").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => $("#notice").hidden = true, 4500);
}
// Всеки предмет има еднаква тежест в общия успех.
function average(grades, includePending) {
  const selected = grades.filter(g => includePending || g.entered);
  return selected.length ? selected.reduce((sum,g) => sum + g.value,0) / selected.length : null;
}
const countGrades = n => n + (n === 1 ? " оценка" : " оценки");
function chip(g) {
  const status = g.entered ? "Вписана" : "Невписана";
  return '<span class="chip g'+g.value+(g.entered?'':' pending')+'" title="'+status+'" aria-label="'+status+' оценка '+g.value+'">'+g.value+'</span>';
}
function averages(s) {
  return '<div class="averages"><div><small>Официален успех</small><b>'+number(average(s.grades,false))+'</b></div><div class="forecast"><small>Прогнозен успех</small><b>'+number(average(s.grades,true))+'</b></div></div>';
}
function card(s) {
  const [symbol,color] = styles[s.style];
  return `<article class="subject" data-id="${s.id}"><div class="card-title"><span class="subject-icon" style="--color:${color}">${icon(symbol)}</span><div><h3>${safe(s.name)}</h3><small>${countGrades(s.grades.length)}</small></div><button class="iconbtn" data-action="edit" aria-label="Редактирай ${safe(s.name)}" title="Редактирай предмета">${icon("dots")}</button></div>
  ${averages(s)}<div class="grade-list">${s.grades.slice(-6).map(chip).join("") || '<small class="more">Все още няма оценки</small>'}${s.grades.length>6?'<small class="more">+'+(s.grades.length-6)+'</small>':''}</div>
  <div class="card-footer"><small>Срочна · ${termName(average(s.grades,data.projected))}</small><button data-action="open">Отвори ${icon("arrow")}</button></div></article>`;
}
function stat(label,value,note,symbol,color,extra="") {
  return `<div class="stat ${extra?'main-stat':''}"><div class="stat-title"><span class="stat-icon" style="--color:${color}">${icon(symbol)}</span>${label}</div><strong>${value}</strong><small>${note}</small>${extra}</div>`;
}
function render() {
  document.documentElement.classList.toggle("light",data.light);
  $("#theme").innerHTML=icon(data.light?"moon":"sun");
  $("#theme").title = data.light ? "Тъмна тема" : "Светла тема";
  $("#theme").setAttribute("aria-label",$("#theme").title);
  const grades = data.subjects.flatMap(s=>s.grades);
  const entered = grades.filter(g=>g.entered).length;
  const avgs = data.subjects.map(s=>average(s.grades,data.projected)).filter(v=>v!==null);
  const overall = avgs.length ? avgs.reduce((a,b)=>a+b,0)/avgs.length : null;
  const spark = '<svg class="spark" viewBox="0 0 100 48" aria-hidden="true"><path d="m1 43 14-13 12 5 15-16 12 6 13-14 11 4L98 2v46H1Z" fill="currentColor" opacity=".09"/><path d="m1 43 14-13 12 5 15-16 12 6 13-14 11 4L98 2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/></svg>';
  $("#stats").innerHTML = stat("Общ успех",number(overall),termName(overall),"trend","var(--accent)",spark)
    +stat("Вписани оценки",entered,"В официалния дневник","record","#64cfa0")
    +stat("Невписани оценки",grades.length-entered,"В очакване на вписване","clock","#e9bd73")
    +stat("Предмети",data.subjects.length,"За текущия срок","book","#83aafa");
  $("#subject-count").textContent = data.subjects.length;
  $("#cards").innerHTML = data.subjects.map(card).join("") || '<p class="empty">Добави първия си предмет, за да започнеш.</p>';
  for (const [id,on] of [["official",!data.projected],["projected",data.projected]]) {
    $("#"+id).classList.toggle("on",on);
    $("#"+id).setAttribute("aria-pressed",on);
  }
  const included = grades.filter(g=>data.projected || g.entered);
  $("#chart-caption").textContent = (data.projected?"Всички оценки":"Само вписани оценки")+" · "+included.length;
  $("#bars").innerHTML = [6,5,4,3,2].map(n=>{
    const total = included.filter(g=>g.value===n).length;
    return `<div class="bar-row g${n}"><span class="chip">${n}</span><div class="track"><div class="fill" style="width:${100*total/(included.length||1)}%"></div></div><b>${total}</b></div>`;
  }).join("");
}

// Общият диалог служи за бързо въвеждане, редактиране и симулация.
const dialog = $("#dialog");
let currentId;
let tab = "grades";
const current = () => data.subjects.find(s=>s.id===currentId);
function show(title,html) {
  $("#dialog-body").innerHTML = '<div class="dialog-head"><h2 id="modal-title">'+safe(title)+'</h2><button class="iconbtn" data-close aria-label="Затвори">'+icon("close")+'</button></div>'+html;
  dialog.setAttribute("aria-labelledby","modal-title");
  if (!dialog.open) dialog.showModal();
  $("[data-close]").onclick = () => dialog.close();
}
function changed() {save(); render();}
function confirmAction(title,message,action,accept) {
  show(title,'<p>'+message+'</p><div class="dialog-actions"><button id="cancel">Отказ</button><button class="primary" id="accept">'+action+'</button></div>');
  $("#cancel").onclick = ()=>dialog.close();
  $("#accept").onclick = ()=>{accept();dialog.close();changed();};
}
const subjectCatalog = [
  "Български език и литература",
  "Английски език",
  "Немски език",
  "Испански език",
  "Френски език",
  "Италиански език",
  "Руски език",
  "Математика",
  "Родинознание",
  "Компютърно моделиране",
  "Човекът и обществото",
  "Философия",
  "Човекът и природата",
  "Информационни технологии",
  "Информатика",
  "Компютърно моделиране и информационни технологии",
  "История и цивилизации",
  "География и икономика",
  "Икономика",
  "Биология и здравно образование",
  "Физика и астрономия",
  "Химия и опазване на околната среда",
  "Музика",
  "Изобразително изкуство",
  "Технологии и предприемачество",
  "Гражданско образование",
  "Околен свят"
];

function subjectForm(s) {
  const picker = s ? "" : `<label class="field">Предмет
    <select id="subject-choice" required>
      <option value="" disabled selected>Избери предмет</option>
      <option value="custom">Друг предмет…</option>
      ${subjectCatalog.map(name => `<option>${safe(name)}</option>`).join("")}
    </select></label>`;
  show(s ? "Редактиране на предмет" : "Нов предмет", `<form id="subject-form">
    ${picker}
    <label class="field" id="subject-name-field" ${s ? "" : "hidden"}>Име на предмета
      <input id="subject-name" required maxlength="100" value="${safe(s?.name || "")}" ${s ? "" : "disabled"}>
    </label>
    <div class="row">${s?'<button type="button" class="danger" id="remove">Изтрий предмета</button>':'<span></span>'}<button class="primary">Запази</button></div></form>`);
  const input = $("#subject-name");
  const choice = $("#subject-choice");
  if (choice) {
    choice.focus();
    choice.onchange = () => {
      const custom = choice.value === "custom";
      $("#subject-name-field").hidden = !custom;
      input.disabled = !custom;
      if (custom) input.focus();
    };
  } else {
    input.focus();
  }
  input.oninput = () => input.setCustomValidity("");
  $("#subject-form").onsubmit = e=>{
    e.preventDefault();
    const name = input.disabled ? choice.value : input.value.trim();
    if (!name) {input.setCustomValidity("Въведи име на предмета.");input.reportValidity();return;}
    if (s) s.name = name;
    else data.subjects.push(newSubject(name,data.subjects.length%styles.length));
    changed();dialog.close();
  };
  if (s) $("#remove").onclick = ()=>confirmAction("Изтриване на предмет","Да изтрия ли „"+safe(s.name)+"“ и всички оценки по предмета?","Изтрий",()=>{
    data.subjects = data.subjects.filter(other=>other.id!==s.id);
  });
}
function openSubject(s,section="grades") {
  currentId=s.id; tab=section;
  const tabs='<div class="dialog-tabs"><button id="grades-tab" class="'+(tab==="grades"?"on":"")+'">Оценки</button><button id="sim-tab" class="'+(tab==="sim"?"on":"")+'">Какво ми трябва?</button></div>';
  show(s.name,tabs+'<div id="detail"></div>');
  $("#grades-tab").onclick = ()=>openSubject(s);
  $("#sim-tab").onclick = ()=>openSubject(s,"sim");
  if(tab==="sim") buildSimulator(s);
  else buildGrades(s);
}
function buildGrades(s) {
  $("#detail").innerHTML = averages(s)+'<h3>Добави оценка</h3><label class="check"><input id="entry-pending" type="checkbox"> Невписана оценка</label><div class="grade-list">'+
  [2,3,4,5,6].map(n=>`<button class="pick g${n}" data-add="${n}" aria-label="Добави оценка ${n}">${n}</button>`).join("")+'</div><h3 style="margin-top:20px">Оценки по предмета</h3>'+
  s.grades.map((g,i)=>`<div class="row grade">${chip(g)}<button class="textbtn" data-toggle="${i}" title="Промени статуса">${g.entered?"Вписана":"Невписана"}</button><button class="iconbtn" data-delete="${i}" aria-label="Изтрий оценка ${g.value}">${icon("trash")}</button></div>`).reverse().join("")+
  (s.grades.length?"":'<p>Все още няма оценки.</p>');
  $("#entry-pending").checked = s.entryPending;
  $("#entry-pending").onchange = e=>{s.entryPending=e.target.checked;save();};
  $("#detail").onclick = e=>{
    const button=e.target.closest("button");
    if (!button) return;
    const {add,toggle,delete:index}=button.dataset;
    if(add) s.grades.push({value:Number(add),entered:!s.entryPending});
    else if(toggle!==undefined) s.grades[toggle].entered=!s.grades[toggle].entered;
    else if(index!==undefined) s.grades.splice(Number(index),1);
    else return;
    changed();buildGrades(s);
  };
}
// Пробваме последователно от 1 до 20 бъдещи оценки. Сравняваме в
// стотни чрез цели числа, за да избегнем грешки на границата на целта.
function prediction(s) {
  const raw = s.target==="custom"?s.custom.trim().replace(",","."):s.target;
  const target=Number(raw);
  if (!/^\d(?:\.\d{1,2})?$/.test(raw) || target<2 || target>6) return "Въведи цел между 2 и 6 с до два знака след запетаята.";
  const selected=s.grades.filter(g=>s.pending||g.entered);
  const sum=selected.reduce((total,g)=>total+g.value,0);
  const cents=Math.round(target*100);
  if(selected.length && sum*100>=cents*selected.length) return "Вече е постигнато!";
  const plural=s.future===6?"шестици":"петици";
  for(let n=1;n<=20;n++) {
    if((sum+n*s.future)*100 >= cents*(selected.length+n)) {
      const needed=n===1?(s.future===6?"една шестица":"една петица"):n+" "+plural;
      return "За да стигнеш "+number(target)+" ("+term(target)+"), ти "+(n===1?"трябва":"трябват")+" още "+needed+".";
    }
  }
  return "Дори с 20 поредни "+plural+" целта не е достижима.";
}
function buildSimulator(s) {
  $("#detail").innerHTML=`<label class="field">Предмет<select id="sim-subject">${data.subjects.map(other=>'<option value="'+other.id+'">'+safe(other.name)+'</option>').join("")}</select></label>
  <label class="field">Целеви среден успех<select id="target"><option value="5.50">5,50 за Отличен (6)</option><option value="4.50">4,50 за Мн. добър (5)</option><option value="3.50">3,50 за Добър (4)</option><option value="2.50">2,50 за Среден (3)</option><option value="custom">Друга цел</option></select></label>
  <label id="custom-field" class="field">Желан успех<input id="custom" inputmode="decimal" value="${safe(s.custom)}"></label>
  <label class="field">Бъдещи оценки<select id="future"><option value="6">Шестици</option><option value="5">Петици</option></select></label><label class="check"><input type="checkbox" id="pending"> Включи невписаните оценки</label><div id="result" class="result" role="status"></div>`;
  $("#sim-subject").value=s.id;
  $("#sim-subject").onchange=e=>openSubject(data.subjects.find(other=>other.id===e.target.value),"sim");
  $("#target").value=s.target;
  $("#future").value=s.future;
  $("#pending").checked=s.pending;
  function update() {
    s.target=$("#target").value;s.custom=$("#custom").value;
    s.future=Number($("#future").value);s.pending=$("#pending").checked;
    $("#custom-field").hidden=s.target!=="custom";
    $("#result").textContent=prediction(s);
    save();
  }
  $("#detail").oninput=update;
  update();
}
$("#cards").onclick=e=>{
  const button=e.target.closest("[data-action]");
  if (!button) return;
  const s=data.subjects.find(item=>item.id===button.closest("article").dataset.id);
  if(button.dataset.action==="edit") subjectForm(s);
  else openSubject(s);
};
$("#add").onclick=()=>subjectForm();
$("#simulate").onclick=()=>data.subjects.length?openSubject(current()||data.subjects[0],"sim"):subjectForm();
$("#theme").onclick=()=>{data.light=!data.light;changed();};
$("#official").onclick=()=>{data.projected=false;changed();};
$("#projected").onclick=()=>{data.projected=true;changed();};
document.querySelectorAll("nav a").forEach(a=>a.onclick=()=>{
  document.querySelectorAll("nav a").forEach(link=>link.classList.toggle("active",link===a));
});
function menu(open) {
  $("#data-menu").hidden=!open;
  $("#data-btn").setAttribute("aria-expanded",open);
}
$("#data-btn").onclick=()=>menu($("#data-menu").hidden);
document.addEventListener("click",e=>{if(!e.target.closest("#data-btn")) menu(false);});
document.addEventListener("keydown",e=>{if(e.key==="Escape") menu(false);});
$("#clear").onclick=()=>confirmAction("Изтриване на всички данни","Всички предмети и оценки ще бъдат изтрити. Искаш ли да продължиш?","Изтрий",()=>{
  data={version:1,subjects:[],projected:false,light:false};
});
function downloadBook(book) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:"application/json"}));
  const link=document.createElement("a");
  link.href=url;link.download="GradeCalc.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("#export").onclick=()=>downloadBook(data);
$("#import").onclick=()=>$("#file").click();
$("#file").onchange=async e=>{
  const file=e.target.files[0];
  if(!file) return;
  try {
    const imported=readData(await file.text());
    confirmAction("Импорт на архив","Текущите данни ще бъдат заменени. Предмети в архива: "+imported.subjects.length+".","Възстанови",()=>{data=imported;});
  } catch {notify("Невалиден архив. Избери JSON файл, експортиран от GradeCalc.");}
  e.target.value="";
};
render();
if(loadError) notify("Данните не бяха заредени. Ако имаш архив, използвай „Импорт“.");
else save();

