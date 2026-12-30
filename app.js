"use strict";
{
if (/[?&]dentro=1/.test(location.search)) document.documentElement.classList.add("dentro"); // aberto dentro do planner
const CH = "revoada-hs:v1", $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const FER = [["p", "PARE", "--pare"], ["n", "Notificação de perigo", "--not"], ["m", "Near miss", "--nm"]];
const CURTO = { p: "PARE", n: "Notificação", m: "Near miss" };
const pl = (n, a, b) => n + " " + (n === 1 ? a : b);
const hoje = () => new Date().toLocaleDateString("pt-BR");
/* chave de mês: "2027-01" */
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const chave = (a, m) => `${a}-${String(m).padStart(2, "0")}`;
const hojeMes = () => { const d = new Date(); return chave(d.getFullYear(), d.getMonth() + 1); };
const rotMes = k => `${MESES[+k.slice(5) - 1]} de ${k.slice(0, 4)}`;
const seguinte = k => { const a = +k.slice(0, 4), m = +k.slice(5); return m === 12 ? chave(a + 1, 1) : chave(a, m + 1); };
const ehMes = k => typeof k === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(k);
function deduzMes(t) { // períodos criados antes desta versão só tinham nome
  const d = t.match(/\b\d{1,2}\/(\d{1,2})\/(\d{4})\b/), m = t.match(/(\p{L}+)\s+(?:de\s+)?(\d{4})/u), i = m ? MESES.findIndex(x => normal(x) === normal(m[1])) + 1 : 0;
  const k = i ? chave(m[2], i) : d ? chave(d[2], +d[1]) : ""; return ehMes(k) ? k : "";
}
const normal = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/* ---------- desenho do guará (as mesmas formas servem à tela e ao pôster) ---------- */
const VOO = {
  asa2: "M60 42C62 26 74 11 92 5C90 20 82 34 70 46Z", ponta2: "M92 5C84 8 78 12 74 17L88 18Q91 12 92 5Z",
  corpo: "M20 47C32 37 52 35 66 38C76 40 84 36 91 33C97 30 102 33 102 37C101 41 96 41 91 42C82 45 76 51 64 54C46 57 32 54 20 47Z",
  asa: "M46 44C36 30 24 14 6 6C6 24 18 44 40 52C50 55 60 52 62 47C58 42 52 42 46 44Z", ponta: "M6 6C6 14 8 21 12 28L25 20Q17 11 6 6Z"
};
const voando = () => `<svg viewBox="0 0 122 84" aria-hidden="true"><path d="M26 49L4 57M27 51L7 61" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><g class="asa"><path d="${VOO.asa2}" fill="currentColor" opacity=".72"/><path d="${VOO.ponta2}" fill="var(--ponta)"/></g><path d="${VOO.corpo}" fill="currentColor"/><path d="M101 35Q114 36 117 49" fill="none" stroke="var(--ponta)" stroke-width="3" stroke-linecap="round"/><circle cx="96.500" cy="35.500" r="1.500" fill="var(--ponta)"/><g class="asa"><path d="${VOO.asa}" fill="currentColor"/><path d="${VOO.asa}" fill="#000" opacity=".12"/><path d="${VOO.ponta}" fill="var(--ponta)"/></g></svg>`;
const pousado = () => `<svg viewBox="0 0 90 90" aria-hidden="true"><path d="M40 58V86M48 58V86M36 86H46M44 86H54" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/><path d="M8 58C18 44 34 38 50 40C56 40 58 34 55 27C52 18 58 11 65 13C71 15 71 21 67 25C63 30 69 40 64 50C58 62 32 66 8 58Z" fill="currentColor"/><path d="M8 58C20 50 34 48 46 52C36 60 20 62 8 58Z" fill="#000" opacity=".22"/><path d="M69 17Q80 20 81 36" fill="none" stroke="#e9d9cf" stroke-width="3" stroke-linecap="round"/><circle cx="63.500" cy="18" r="1.600" fill="#111"/></svg>`;
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ABAS = [["voo", "Revoada", '<path d="M2 9c4-3 7-1 10 4 3-5 6-7 10-4M8 19c2-2 6-2 8 0"/>'], ["reg", "Registrar", '<path d="M12 5v14M5 12h14"/>'], ["rec", "Reconhecer", '<circle cx="12" cy="9" r="6"/><path d="M8.500 14L7 22l5-3 5 3-1.500-8"/>'], ["ale", "Alertas", '<path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 22h4"/>'], ["aju", "Ajustes", '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>']];

/* ---------- dados ---------- */
const novoPer = k => ({ id: uid(), rotulo: rotMes(k), mes: k, reg: {}, fora: {}, conv: {} });
function vazio() { const p = novoPer(hojeMes()); return { app: "revoada-hs", v: 1, meta: 4, ceu: "auto", cola: "mes", visto: hojeMes(), pessoas: [], periodos: [p], atual: p.id }; }
function ordenar(l) { let k = ""; return l.map(q => [q, k = q.mes || k]).sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0).map(x => x[0]); }
const inteiro = x => Number.isInteger(x) && x >= 0 && x < 10000;
function validar(d) { // devolve cópia limpa ou lança erro
  if (!d || d.app !== "revoada-hs" || d.v !== 1 || !Array.isArray(d.pessoas) || !Array.isArray(d.periodos) || !d.periodos.length) throw Error("Este arquivo não é um backup do Revoada HS.");
  const ids = new Set(), txt = x => typeof x === "string" && x.trim().length > 0;
  const pessoas = d.pessoas.map(p => { if (!txt(p?.id) || !txt(p.nome) || ids.has(p.id)) throw Error("O arquivo tem uma pessoa sem nome ou repetida."); ids.add(p.id); return { id: p.id, nome: p.nome, curto: txt(p.curto) ? p.curto : "", equipe: txt(p.equipe) ? p.equipe : "" }; });
  const usados = new Set(d.periodos.map(q => q?.mes).filter(ehMes));
  const periodos = d.periodos.map(q => {
    if (!txt(q?.id) || !txt(q.rotulo)) throw Error("O arquivo tem um período inválido.");
    const reg = {}, fora = {}, conv = {};
    for (const i of ids) {
      const r = q.reg?.[i]; if (r) { if (![r.p, r.n, r.m].every(inteiro)) throw Error("O arquivo tem uma quantidade inválida."); reg[i] = { p: r.p, n: r.n, m: r.m }; }
      if (q.fora?.[i]) fora[i] = 1; if (txt(q.conv?.[i])) conv[i] = q.conv[i];
    }
    let mes = ehMes(q.mes) ? q.mes : ""; if (!mes) { const k = deduzMes(q.rotulo); if (k && !usados.has(k)) usados.add(mes = k); }
    return { id: q.id, rotulo: q.rotulo, mes, ...(inteiro(q.meta) && q.meta > 1 ? { meta: Math.min(99, q.meta) } : {}), reg, fora, conv };
  });
  return { app: "revoada-hs", v: 1, meta: inteiro(d.meta) ? Math.min(99, Math.max(2, d.meta)) : 4, ceu: ["auto", "manha", "tarde", "noite"].includes(d.ceu) ? d.ceu : "auto", cola: d.cola === "acum" ? "acum" : "mes", visto: ehMes(d.visto) ? d.visto : hojeMes(), pessoas, periodos: ordenar(periodos), atual: periodos.some(q => q.id === d.atual) ? d.atual : periodos.at(-1).id };
}
let S, bruto = null, falhaSalvar = false;
try { bruto = localStorage.getItem(CH); S = validar(JSON.parse(bruto)); } catch { S = null; }
if (!S) S = window.SEMENTE ? validar(window.SEMENTE) : vazio();
function gravar() { try { localStorage.setItem(CH, bruto = JSON.stringify(S)); falhaSalvar = false; } catch { if (!falhaSalvar) { falhaSalvar = true; avisar("Não foi possível salvar neste aparelho. Faça um backup em Ajustes."); } } }

let aba = "voo", vista = "mes", equipeModo = false, busca = "", equipe = "", ordem = "nome";
const per = () => S.periodos.find(q => q.id === S.atual);
const meta = (q = per()) => q.meta || S.meta;
const temReg = q => Object.values(q.reg).some(r => r.p + r.n + r.m);
const ant = () => S.periodos.slice(0, S.periodos.findIndex(q => q.id === S.atual)).findLast(temReg);
const chaveDe = q => { let k = ""; for (const x of S.periodos) { k = x.mes || k; if (x === q) break; } return k || hojeMes(); };
const anoDe = q => chaveDe(q).slice(0, 4);
const doAno = () => { const a = anoDe(per()), i = S.periodos.indexOf(per()); return S.periodos.filter((q, j) => j <= i && anoDe(q) === a); };
const reg = (i, q = per()) => q.reg[i] || { p: 0, n: 0, m: 0 };
const tot = (i, q) => { const r = reg(i, q); return r.p + r.n + r.m; };
const PART = /^(d[aeo]s?|e)$/i;
const nome = s => s.toLocaleLowerCase("pt-BR").split(/\s+/).map((w, i) => i && PART.test(w) ? w : w.replace(/^\p{L}/u, c => c.toLocaleUpperCase("pt-BR"))).join(" ");
const curto = p => { if (p.curto) return p.curto; const w = nome(p.nome).split(" "); return w.slice(0, w[1] && PART.test(w[1]) ? 3 : 2).join(" "); };
const time = () => S.pessoas.filter(p => !equipe || p.equipe === equipe);
const ativos = () => time().filter(p => !per().fora[p.id]);
/* Altura do voo: PARE e notificação contam separados; near miss não muda a altura.
   alto: as duas acima da meta | na meta: as duas na meta ou mais | mangue: as duas de 0 a 1 | baixo: o restante */
const nivel = (p, q = per()) => { if (q.fora[p.id]) return "f"; const r = reg(p.id, q), menor = Math.min(r.p, r.n), M = meta(q); return menor > M ? "a" : menor >= M ? "v" : Math.max(r.p, r.n) <= 1 ? "z" : "b"; };
const metaTxt = () => `${meta()} PARE e ${meta()} notificações`;
const NIV = { a: "▲ Voo alto", v: "✓ Na meta", b: "! Abaixo da meta", z: "○ No mangue", f: "Fora do período" };
const porTotal = (a, b) => tot(b.id) - tot(a.id) || curto(a).localeCompare(curto(b), "pt-BR");
const lista = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a.at(-1);

/* ---------- aviso com desfazer ---------- */
let tAviso;
function avisar(txt, acao, rot = "Desfazer") {
  const a = $("#aviso"); a.replaceChildren(Object.assign(document.createElement("span"), { textContent: txt }));
  if (acao) { const b = Object.assign(document.createElement("button"), { textContent: rot }); b.onclick = () => { a.hidden = true; acao(); }; a.append(b); } else a.append(Object.assign(document.createElement("span"), { textContent: " " }));
  a.hidden = false; clearTimeout(tAviso); if (rot === "Desfazer") tAviso = setTimeout(() => a.hidden = true, 6000);
}
function mudar(txt, fn, redesenha = true) {
  const antes = JSON.stringify(S); fn(); gravar(); if (redesenha) desenhar(); else menu();
  if (txt) avisar(txt, () => { S = JSON.parse(antes); gravar(); desenhar(); });
}

/* ---------- telas ---------- */
const ave = (p, i, g) => { const r = reg(p.id), X = meta() + 1, k = Math.round((Math.min(X, r.p) + Math.min(X, r.n)) / (2 * X) * 100); return `<button class="ave ${g === "z" ? "" : "voa"} ${g === "a" ? "g1" : ""}" data-ver="${esc(p.id)}" style="--k:${k}%;--d:-${(i * 0.7 % 3.4).toFixed(1)}s">${g === "z" ? pousado() : voando()}<b>${esc(curto(p))}</b><span class="num">${r.p} PARE<br>${pl(r.n, "notificação", "notificações")}</span></button>`; };
function titulo(at) {
  const ok = at.filter(p => "av".includes(nivel(p))).length;
  return `registros no período. ${ok} de ${at.length} pessoas ${ok === 1 ? "atingiu" : "atingiram"} a meta de ${metaTxt()}`;
}
function leituras(at, soma) {
  const o = [], T = soma.p + soma.n + soma.m; if (!T) return o;
  const ord = [...at].sort(porTotal); let ac = 0, k = 0; while (ac < T * .7 && k < ord.length) ac += tot(ord[k++].id);
  if (at.length > 4 && k <= at.length / 2) o.push(`<b>${Math.round(ac / T * 100)}% dos registros</b> vêm de ${pl(k, "pessoa", "pessoas")}. O resultado depende de poucos.`);
  if (soma.m === 0) o.push("<b>Nenhum near miss</b> no período. Vale perguntar no DDS se aconteceu algum e não foi relatado.");
  else if (T >= 20 && soma.m / T < .1) o.push(`<b>Só ${soma.m} near miss</b> em ${T} registros. Pode ser bom sinal ou falta de relato: vale perguntar no DDS.`);
  const z = at.filter(p => !tot(p.id)).length; if (z && !equipeModo) o.push(`<b>${pl(z, "pessoa está", "pessoas estão")} sem registro.</b> Confira férias ou afastamento antes de cobrar.`);
  const so = at.filter(p => { const r = reg(p.id); return r.p && r.n; }).length; o.push(`<b>${so} de ${at.length}</b> usaram PARE e notificação no mesmo período.`);
  return o;
}
function telaVoo() {
  const at = ativos(); if (!S.pessoas.length) return telaVazia(); if (vista === "ano") return telaAno();
  const g = { a: [], v: [], b: [], z: [] }; [...at].sort(porTotal).forEach(p => g[nivel(p)].push(p));
  const soma = { p: 0, n: 0, m: 0 }; at.forEach(p => { const r = reg(p.id); for (const k in soma) soma[k] += r[k]; });
  const T = soma.p + soma.n + soma.m, a = ant(), mx = Math.max(1, ...Object.values(soma));
  const Ta = a ? time().filter(p => !a.fora[p.id]).reduce((s, p) => s + tot(p.id, a), 0) : 0;
  const M = meta(), fx = (k, n, d) => `<section class="faixa"><p>${n}<span>${d}</span></p>${g[k].length ? `<div class="bando">${g[k].map((p, i) => ave(p, i, k)).join("")}</div>` : `<p><span>${k === "z" ? "Ninguém ficou no mangue." : "Ninguém nesta altura ainda."}</span></p>`}</section>`;
  const baixo = g.b.length + g.z.length;
  const fora = time().length - at.length;
  return `<div class="cena"><div class="in">${seletor()}<div class="placar"><span class="g num">${T}</span><h2>${titulo(at)}</h2></div>
  ${fx("a", "Voo alto", `mais de ${M} em cada ferramenta`)}${fx("v", "Na meta", metaTxt())}${equipeModo ? "" : fx("b", "Voo baixo", "2 ou mais em alguma ferramenta")}</div>
  <div class="chao"><svg class="copa" viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 26V15Q12 4 26 12Q38 0 56 11Q70 5 82 14Q98 2 118 12Q134 6 148 15Q166 3 184 11Q200 5 214 14Q230 1 250 12Q264 6 278 14Q296 3 314 11Q328 5 342 14Q360 2 378 12Q390 7 400 14V26Z"/></svg><div class="in">${equipeModo ? `<section class="faixa"><p>${baixo ? `Ainda há espaço no céu: faltam ${pl(baixo, "colega", "colegas")} para a revoada completa` : "Revoada completa: todos na meta"}</p></section>` : fx("z", "No mangue", "0 a 1 em cada ferramenta")}</div></div></div>
  <div class="pg"><div class="duo"><section class="fer"><h2>Registros por ferramenta</h2>${FER.map(([k, n, c]) => `<div class="l"><span>${n}</span><span class="num">${soma[k]}</span><span class="barra"><i style="width:${soma[k] / mx * 100}%;background:var(${c})"></i></span></div>`).join("")}${fora ? `<p class="sub">${pl(fora, "pessoa fora", "pessoas fora")} do período não entram na conta.</p>` : ""}</section>
  <section><h2>O que os números dizem</h2><ul class="leit" style="margin-top:12px">${leituras(at, soma).map(l => `<li>${l}</li>`).join("") || "<li>Sem registros neste período. Toque em Registrar para começar.</li>"}</ul></section></div>
  ${a ? (() => { const q = S.periodos.slice(0, S.periodos.indexOf(per()) + 1).filter(x => x === per() || temReg(x)).slice(-6), v = q.map(x => time().filter(p => !x.fora[p.id]).reduce((s, p) => s + tot(p.id, x), 0)), m = Math.max(1, ...v), d = T - Ta; return `<section><h2>${d === 0 ? `Mesmo total de ${esc(a.rotulo)}` : `${pl(Math.abs(d), "registro", "registros")} a ${d > 0 ? "mais" : "menos"} que ${esc(a.rotulo)}`}</h2><div class="colunas">${q.map((x, i) => `<div class="${x.id === S.atual ? "at" : ""}"><b class="num">${v[i]}</b><i style="height:${v[i] / m * 100}px"></i>${esc(x.rotulo)}</div>`).join("")}</div></section>`; })() : ""}</div>`;
}
const seletor = () => `<div class="vista" role="group" aria-label="O que mostrar"><button data-vista="mes" aria-pressed="${vista === "mes"}">Mês</button><button data-vista="ano" aria-pressed="${vista === "ano"}">Acumulado de ${anoDe(per())}</button></div>`;
/* Acumulado: do início do ano até o período aberto. Mês em que a pessoa estava fora não conta para ela. */
function acumulado() {
  const q = doAno(), comReg = q.filter(temReg);
  const l = time().map(p => { const o = { p, t: 0, na: 0, de: 0, s: { p: 0, n: 0, m: 0 } }; q.forEach(x => { if (x.fora[p.id]) return; const r = reg(p.id, x); for (const k in o.s) o.s[k] += r[k]; if (comReg.includes(x)) { o.de++; if ("av".includes(nivel(p, x))) o.na++; } }); o.t = o.s.p + o.s.n + o.s.m; return o; });
  return { q, comReg, l: l.sort((a, b) => b.t - a.t || curto(a.p).localeCompare(curto(b.p), "pt-BR")) };
}
function telaAno() {
  const mc = x => esc(x.mes ? MESES[+x.mes.slice(5) - 1].toLowerCase() : x.rotulo), { q, comReg, l } = acumulado(), T = l.reduce((s, o) => s + o.t, 0), soma = k => l.reduce((s, o) => s + o.s[k], 0), mx = Math.max(1, ...FER.map(f => soma(f[0])));
  const v = q.map(x => time().filter(p => !x.fora[p.id]).reduce((s, p) => s + tot(p.id, x), 0)), m = Math.max(1, ...v), mostra = equipeModo ? l.filter(o => o.na) : l, topo = Math.max(0, ...l.map(o => o.na)), ct = l.filter(o => topo && o.na === topo).map(o => o.p);
  return `<div class="cena"><div class="in">${seletor()}<div class="placar"><span class="g num">${T}</span><h2>registros em ${anoDe(per())}, ${q.length > 1 ? `de ${mc(q[0])} a ${mc(per())}` : `só ${esc(per().rotulo)} até agora`}</h2></div>
  <div class="colunas ano">${q.map((x, i) => `<div class="${x.id === S.atual ? "at" : ""}"><b class="num">${v[i]}</b><i style="height:${v[i] / m * 110}px"></i>${esc(x.mes ? MESES[+x.mes.slice(5) - 1].slice(0, 3) : x.rotulo)}</div>`).join("")}</div></div></div>
  <div class="pg"><section><h2>${ct.length ? `${esc(nomes(ct))}: ${topo} de ${pl(comReg.length, "mês", "meses")} na meta` : "Ninguém fechou um mês na meta ainda"}</h2>
  <table><thead><tr><th>Pessoa</th><th>PARE</th><th>Notif.</th><th>Near miss</th><th>Total</th><th>Meses na meta</th></tr></thead><tbody>${mostra.map(o => `<tr><th>${esc(curto(o.p))}</th><td>${o.s.p}</td><td>${o.s.n}</td><td>${o.s.m}</td><td><b>${o.t}</b></td><td>${o.de ? `${o.na} de ${o.de}` : "fora"}</td></tr>`).join("")}</tbody></table></section>
  <section class="fer"><h2>Acumulado por ferramenta</h2>${FER.map(([k, n, c]) => `<div class="l"><span>${n}</span><span class="num">${soma(k)}</span><span class="barra"><i style="width:${soma(k) / mx * 100}%;background:var(${c})"></i></span></div>`).join("")}</section></div>`;
}
const telaVazia = () => `<div class="cena"><div class="vazio">${voando()}<h2>Traga sua equipe para o céu</h2><p>Cole as linhas da planilha, importe o arquivo de dados ou cadastre a primeira pessoa.</p><div class="acoes" style="justify-content:center"><button class="bt p" data-a="colar">Colar da planilha</button><button class="bt" data-a="importar" style="color:var(--ink)">Importar arquivo</button><button class="bt" data-a="nova" style="color:var(--ink)">Cadastrar pessoa</button></div></div></div>`;
const linha = p => { const r = reg(p.id), f = nivel(p); return `<article class="pes" data-p="${esc(p.id)}"><button class="cab" data-ver="${esc(p.id)}"><h3>${esc(nome(p.nome))}</h3><span class="sel ${f}">${NIV[f]}</span></button><div class="tres">${FER.map(([k, n, c]) => `<div class="cont" style="--t:var(${c})"><button class="mais" data-inc="${k}" aria-label="Somar 1 ${n} para ${esc(curto(p))}"><b class="num">${r[k]}</b>+ ${CURTO[k]}</button><button class="menos" data-dec="${k}" ${r[k] ? "" : "disabled"} aria-label="Tirar 1 ${n} de ${esc(curto(p))}">−</button></div>`).join("")}</div></article>`; };
function linhas() {
  const b = normal(busca), l = time().filter(p => normal(p.nome + " " + p.curto).includes(b)).sort(ordem === "nome" ? (a, c) => a.nome.localeCompare(c.nome, "pt-BR") : ordem === "mais" ? porTotal : (a, c) => porTotal(c, a));
  return l.map(linha).join("") || `<p class="sub">Ninguém encontrado com “${esc(busca)}”.</p>`;
}
const telaReg = () => !S.pessoas.length ? telaVazia() : `<div class="pg"><h2>Toque para somar um registro</h2><div class="duo" style="gap:10px"><input id="busca" type="search" placeholder="Buscar pessoa" aria-label="Buscar pessoa" value="${esc(busca)}"><select id="ordem" aria-label="Ordenar">${[["nome", "Ordem alfabética"], ["mais", "Mais registros primeiro"], ["menos", "Menos registros primeiro"]].map(([v, t]) => `<option value="${v}" ${v === ordem ? "selected" : ""}>${t}</option>`).join("")}</select></div><div class="lista" id="linhas">${linhas()}</div><div class="acoes"><button class="bt" data-a="colar">Colar da planilha</button><button class="bt" data-a="nova">Cadastrar pessoa</button></div></div>`;
function destaques() {
  const at = ativos(), o = [], topo = (f, min = 1) => { const m = Math.max(0, ...at.map(f)); return m >= min ? [m, at.filter(p => f(p) === m)] : null; };
  const add = (t, x) => x && o.push({ t, v: x[0], q: x[1] });
  add("Mais registros no total", topo(p => tot(p.id)));
  add("Quem mais usou o PARE", topo(p => reg(p.id).p));
  add("Quem mais notificou perigos", topo(p => reg(p.id).n));
  const nm = at.filter(p => reg(p.id).m); if (nm.length) o.push({ t: "Relatou near miss", v: nm.reduce((s, p) => s + reg(p.id).m, 0), q: nm });
  const tres = at.filter(p => { const r = reg(p.id); return r.p && r.n && r.m; }); if (tres.length) o.push({ t: "Usou as três ferramentas", v: 3, q: tres });
  if (ant()) add("Maior evolução desde o último período", topo(p => ant().fora[p.id] ? 0 : tot(p.id) - tot(p.id, ant())));
  return o;
}
const naMeta = () => ativos().filter(p => "av".includes(nivel(p))).sort(porTotal);
const nomes = q => q.length > 4 ? lista(q.slice(0, 4).map(curto).concat(pl(q.length - 4, "colega", "colegas"))) : lista(q.map(curto));
function telaRec() {
  if (!S.pessoas.length) return telaVazia();
  const d = destaques(), na = naMeta();
  if (!d.length) return `<div class="pg"><h2>Ainda não há registros para reconhecer</h2><p class="sub">Os destaques aparecem no primeiro lançamento.</p></div>`;
  return `<div class="pg"><section class="heroi">${voando()}<div><span>${d[0].t}</span><strong>${esc(nomes(d[0].q))}</strong><span>${pl(d[0].v, "registro", "registros")} no período: ${esc(per().rotulo)}</span></div></section>
  <div class="acoes"><button class="bt p" data-a="poster">Gerar pôster</button><button class="bt" data-a="msgtime">Mensagem para o grupo</button></div>
  <div class="podio">${d.slice(1).map(x => `<div class="dest"><span class="n num">${x.v}</span><div><p class="sub">${x.t}</p><h3>${esc(nomes(x.q))}</h3></div></div>`).join("")}</div>
  <section><h2>Quem atingiu a meta</h2><p class="sub" style="margin:6px 0 12px">Toque no nome para enviar um agradecimento individual.</p><div class="acoes">${na.map(p => `<button class="bt" data-elogio="${esc(p.id)}">${esc(curto(p))} <b class="num">${tot(p.id)}</b></button>`).join("") || `<p>Ninguém chegou a ${metaTxt()} ainda.</p>`}</div></section></div>`;
}
const emAlerta = () => ativos().filter(p => "bz".includes(nivel(p))).sort((a, b) => nivel(b).localeCompare(nivel(a)) || porTotal(b, a));
const faltam = p => { const r = reg(p.id), a = Math.max(0, meta() - r.p), b = Math.max(0, meta() - r.n); return lista([a && `${a} PARE`, b && pl(b, "notificação", "notificações")].filter(Boolean)); };
function telaAle() {
  if (!S.pessoas.length) return telaVazia();
  const l = emAlerta(), feitas = l.filter(p => per().conv[p.id]).length, a = ant();
  return `<div class="pg"><section><h2>${l.length ? `${pl(l.length, "pessoa precisa", "pessoas precisam")} de incentivo` : "Todos atingiram a meta"}</h2><p class="sub" style="margin-top:6px">Visível só para você: some no modo equipe e não entra no pôster.${l.length ? ` Conversas feitas: ${feitas} de ${l.length}.` : ""}</p></section>
  <div class="als">${l.map(p => { const t = tot(p.id), r = reg(p.id), c = per().conv[p.id], rep = a && !a.fora[p.id] && a.reg[p.id] && "bz".includes(nivel(p, a));
    return `<article class="al"><div class="t">${t ? voando() : pousado()}<div><h3>${esc(nome(p.nome))}</h3><span class="sel ${nivel(p)}">${NIV[nivel(p)]}</span></div></div><p>${t ? `Tem ${partes(r)}.` : "Nenhum registro no período."} Para a meta: ${faltam(p)}.${rep ? " <b>Segundo período seguido abaixo da meta.</b>" : ""}</p><div class="acoes"><button class="bt p" data-msg="${esc(p.id)}">Mensagem</button><button class="bt" data-conv="${esc(p.id)}" aria-pressed="${!!c}">${c ? "✓ Conversa em " + esc(c) : "Marcar conversa"}</button><button class="bt" data-fora="${esc(p.id)}">Estava fora</button></div></article>`; }).join("")}</div></div>`;
}
const CEUS = [["auto", "Automático", "linear-gradient(90deg,#8fd0e3 50%,#0f2b2b 50%)"], ["manha", "Manhã", "linear-gradient(#8fd0e3,#fbdccb)"], ["tarde", "Entardecer", "linear-gradient(#2d1645,#a13a45)"], ["noite", "Noite", "linear-gradient(#071110,#1c4742)"]];
function telaAju() {
  const at = ativos(), md = k => at.length ? (at.reduce((s, p) => s + reg(p.id)[k], 0) / at.length).toFixed(1).replace(".", ",") : "0";
  return `<div class="pg" style="max-width:760px;gap:0"><h2 style="padding-bottom:16px">Ajustes</h2>
  <section class="seg"><h3>Meta por pessoa em cada ferramenta</h3><div class="passo"><button class="bt" data-meta="-1" aria-label="Diminuir meta">−</button><b class="num">${meta()}</b><button class="bt" data-meta="1" aria-label="Aumentar meta">+</button></div><p class="sub">Hoje: ${metaTxt()}. A média da equipe é ${md("p")} PARE e ${md("n")} notificações. Mudar a meta vale de ${esc(per().rotulo)} em diante. Near miss não muda a altura do voo.</p></section>
  <section class="seg"><h3>Céu</h3><div class="ceus">${CEUS.map(([v, t, g]) => `<button data-ceu="${v}" aria-pressed="${S.ceu === v}"><i style="background:${g}"></i>${t}</button>`).join("")}</div></section>
  <section class="seg"><h3>Mês aberto: ${esc(per().rotulo)}</h3><div class="acoes"><button class="bt p" data-a="fechar">Abrir ${esc(rotMes(seguinte(chaveDe(per()))))}</button><button class="bt" data-a="periodo">Ver todos os meses</button></div><p class="sub">Cada mês começa do zero. Os anteriores ficam guardados e somam no acumulado do ano.</p></section>
  <section class="seg"><h3>Dados</h3><div class="acoes"><button class="bt" data-a="colar">Colar da planilha</button><button class="bt" data-a="exportar">Fazer backup</button><button class="bt" data-a="importar">Importar arquivo</button></div><p class="sub">Tudo fica só neste aparelho. O backup leva os nomes: guarde em local seguro.</p></section></div>`;
}
const TELA = { voo: telaVoo, reg: telaReg, rec: telaRec, ale: telaAle, aju: telaAju };
function menu() {
  const n = emAlerta().filter(p => !per().conv[p.id]).length;
  $("#nav").innerHTML = ABAS.filter(a => !equipeModo || a[0] === "voo" || a[0] === "rec").map(([k, t, d]) => `<button data-aba="${k}" ${k === aba ? 'aria-current="page"' : ""}>${ic(d)}${t}${k === "ale" && n ? `<b class="num">${n}</b>` : ""}</button>`).join("");
}
const escuro = matchMedia("(prefers-color-scheme: dark)");
function pintar() { const v = S.ceu === "auto" ? (escuro.matches ? "noite" : "manha") : S.ceu; document.documentElement.dataset.ceu = v; $("meta[name=theme-color]").content = { manha: "#8fd0e3", tarde: "#2d1645", noite: "#071110" }[v]; }
escuro.addEventListener("change", pintar);
document.addEventListener("visibilitychange", () => { if (!document.hidden) sincronizar(); if (!document.hidden && !equipeModo && !dlg.open) virada(); });
function desenhar() {
  pintar(); const es = [...new Set(S.pessoas.map(p => p.equipe).filter(Boolean))].sort(); if (!es.includes(equipe)) equipe = "";
  const s = $("#selEquipe"); s.hidden = es.length < 2; s.innerHTML = `<option value="">Todas</option>` + es.map(e => `<option ${e === equipe ? "selected" : ""}>${esc(e)}</option>`).join("");
  $("#btPeriodo").textContent = per().rotulo; $("#btPeriodo").disabled = equipeModo; $("#btModo").textContent = equipeModo ? "Voltar ao gestor" : "Modo equipe";
  $("#tela").innerHTML = TELA[aba](); menu();
}

/* ---------- janelas ---------- */
const dlg = $("#dlg"), fechar = () => dlg.close();
function abrir(h) { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); }
const pe = (ok, id = "ok") => `<div class="acoes"><button class="bt p" id="${id}">${ok}</button><button class="bt" data-x type="button">Cancelar</button></div>`;
function confirmar(t, d, ok, fn) { abrir(`<div class="f"><h2>${esc(t)}</h2><p>${esc(d)}</p>${pe(esc(ok))}</div>`); $("#ok").onclick = () => { fechar(); fn(); }; }
function ficha(id) {
  const p = S.pessoas.find(x => x.id === id) || { id: "", nome: "", curto: "", equipe: equipe || S.pessoas[0]?.equipe || "" };
  if (equipeModo) return;
  abrir(`<form id="ff"><h2>${id ? esc(nome(p.nome)) : "Cadastrar pessoa"}</h2><label>Nome completo<input id="fn" required maxlength="80" value="${esc(p.nome)}"></label><label>Como aparece no painel<input id="fc" maxlength="24" value="${esc(p.curto)}" placeholder="${esc(p.nome ? curto({ ...p, curto: "" }) : "Opcional")}"></label><label>Equipe<input id="fe" maxlength="20" value="${esc(p.equipe)}"></label>
  <label class="ck"><input type="checkbox" id="ff0" ${per().fora[p.id] ? "checked" : ""}>Fora deste período (férias, afastamento)</label>${pe("Salvar")}${id ? `<button class="bt" type="button" id="fx">Excluir pessoa</button>` : ""}</form>`);
  $("#ff").onsubmit = e => { e.preventDefault(); const n = $("#fn").value.trim(); if (!n) return; const dup = S.pessoas.some(x => x.id !== id && normal(x.nome) === normal(n)); if (dup) { $("#fn").setCustomValidity("Já existe uma pessoa com esse nome."); $("#fn").reportValidity(); return; }
    const v = { nome: n, curto: $("#fc").value.trim(), equipe: $("#fe").value.trim() }, f = $("#ff0").checked; fechar();
    mudar("Salvo", () => { let k = id; if (id) Object.assign(S.pessoas.find(x => x.id === id), v); else S.pessoas.push({ id: k = uid(), ...v }); if (f) per().fora[k] = 1; else delete per().fora[k]; }); };
  $("#fn").oninput = () => $("#fn").setCustomValidity("");
  if (id) $("#fx").onclick = () => { fechar(); mudar(`${curto(p)} excluído do painel`, () => { S.pessoas = S.pessoas.filter(x => x.id !== id); S.periodos.forEach(q => { delete q.reg[id]; delete q.fora[id]; delete q.conv[id]; }); }); };
}
function lerPlanilha(txt) {
  const ok = [], ruim = [], vistos = new Set();
  for (const l of txt.split(/\r?\n/)) {
    if (!l.trim()) continue;
    const m = l.includes("\t") ? l.split("\t") : l.includes(";") ? l.split(";") : l.trim().replace(/\s+(\d+)\s+(\d+)\s+(\d+)$/, "\t$1\t$2\t$3").split(/\t|\s{2,}/);
    const c = m.map(x => x.trim()); while (c.length && !c.at(-1)) c.pop();
    const n3 = c.slice(-3), t = c.slice(0, -3).filter(x => /\p{L}/u.test(x));
    if (/^nome$/i.test(c.find(Boolean) || "") || (/pare/i.test(l) && !/\d/.test(l))) continue;
    if (!t.length || !n3.every(x => /^\d{1,4}$/.test(x)) || vistos.has(normal(t[0]))) { ruim.push(l.trim()); continue; }
    vistos.add(normal(t[0])); ok.push({ nome: t[0].slice(0, 80), equipe: (t[1] || "").slice(0, 20), p: +n3[0], n: +n3[1], m: +n3[2] });
  }
  return { ok, ruim };
}
function colar() {
  abrir(`<div class="f"><h2>Colar em ${esc(per().rotulo)}</h2><p>No Excel, copie as colunas nesta ordem: Nome, Equipe, PARE, Notificação de perigo, Near miss.</p><label>Os números da planilha são<select id="cm"><option value="mes">Só deste mês</option><option value="acum" ${S.cola === "acum" ? "selected" : ""}>Acumulados desde o início do ano</option></select></label><textarea id="cola" aria-label="Linhas da planilha" placeholder="Cole aqui"></textarea><p id="prev" class="sub" role="status"></p>${pe("Aplicar")}</div>`);
  const b = $("#ok"); b.disabled = true; let ok = [];
  const antes = doAno().filter(q => q !== per()), acha = n => S.pessoas.find(p => normal(p.nome) === normal(n));
  const ler = () => {
    const r = lerPlanilha($("#cola").value), menor = []; ok = r.ok;
    if ($("#cm").value === "acum") ok = r.ok.flatMap(x => { const p = acha(x.nome), o = { ...x }; if (p) for (const q of antes) { const g = reg(p.id, q); o.p -= g.p; o.n -= g.n; o.m -= g.m; } if (Math.min(o.p, o.n, o.m) < 0) { menor.push(x.nome); return []; } return [o]; });
    b.disabled = !ok.length; const nv = ok.filter(x => !acha(x.nome)).length;
    $("#prev").textContent = !$("#cola").value.trim() ? "" : (ok.length ? `${pl(ok.length, "pessoa lida", "pessoas lidas")}, ${pl(nv, "nova", "novas")}. ${pl(ok.reduce((s, x) => s + x.p + x.n + x.m, 0), "registro entra", "registros entram")} em ${per().rotulo}, no lugar dos atuais.` : "Nenhuma linha para aplicar.") + (menor.length ? ` Ficam de fora, porque têm menos do que já foi lançado nos meses anteriores: ${lista(menor.map(nome))}.` : "") + (r.ruim.length ? ` Não entendi ou está repetida: “${r.ruim[0].slice(0, 60)}”${r.ruim.length > 1 ? ` e mais ${r.ruim.length - 1}` : ""}.` : "");
  };
  $("#cola").oninput = $("#cm").onchange = ler;
  b.onclick = () => { const modo = $("#cm").value; fechar(); mudar(`${pl(ok.length, "pessoa atualizada", "pessoas atualizadas")}`, () => { S.cola = modo; ok.forEach(x => { let p = acha(x.nome); if (!p) S.pessoas.push(p = { id: uid(), nome: x.nome, curto: "", equipe: x.equipe }); else if (x.equipe) p.equipe = x.equipe; per().reg[p.id] = { p: x.p, n: x.n, m: x.m }; }); }); };
}
function garantir(k) { let q = S.periodos.find(x => x.mes === k); if (!q) { S.periodos.push(q = novoPer(k)); S.periodos = ordenar(S.periodos); } return q; }
function periodos(ano) {
  const a = +ano || +anoDe(per()), av = S.periodos.filter(q => !q.mes);
  const cel = (q, t) => { const n = q ? S.pessoas.reduce((s, p) => s + (q.fora[p.id] ? 0 : tot(p.id, q)), 0) : 0; return `${t}<small>${!q ? "criar" : temReg(q) ? pl(n, "registro", "registros") : "vazio"}</small>`; };
  abrir(`<div class="f"><div class="passo" style="justify-content:space-between"><button class="bt" id="am" aria-label="Ano anterior">‹</button><h2>${a}</h2><button class="bt" id="ap" aria-label="Próximo ano">›</button></div>
  <div class="meses">${MESES.map((m, i) => { const k = chave(a, i + 1), q = S.periodos.find(x => x.mes === k); return `<button data-k="${k}" class="${q ? "" : "nao"}" aria-pressed="${q?.id === S.atual}">${cel(q, m)}</button>`; }).join("")}</div>
  ${av.length ? `<div class="meses">${av.map(q => `<button data-q="${esc(q.id)}" aria-pressed="${q.id === S.atual}">${cel(q, esc(q.rotulo))}</button>`).join("")}</div>` : ""}
  ${MESES.some((m, i) => !S.periodos.some(x => x.mes === chave(a, i + 1))) ? `<button class="bt p" id="pg">Gerar todos os meses de ${a}</button>` : ""}
  <div class="acoes"><button class="bt" id="pr">Renomear ${esc(per().rotulo)}</button>${S.periodos.length > 1 ? `<button class="bt" id="px">Excluir ${esc(per().rotulo)}</button>` : ""}<button class="bt" data-x>Fechar</button></div></div>`);
  $("#am").onclick = () => periodos(a - 1); $("#ap").onclick = () => periodos(a + 1);
  dlg.querySelectorAll("[data-k],[data-q]").forEach(b => b.onclick = () => { fechar(); mudar("", () => { S.atual = b.dataset.k ? garantir(b.dataset.k).id : b.dataset.q; }); });
  if ($("#pg")) $("#pg").onclick = () => { mudar(`Meses de ${a} prontos`, () => { MESES.forEach((m, i) => garantir(chave(a, i + 1))); }); periodos(a); };
  $("#pr").onclick = () => { abrir(`<div class="f"><h2>Renomear</h2><label>Nome<input id="pn" maxlength="40" value="${esc(per().rotulo)}"></label>${pe("Salvar")}</div>`); $("#ok").onclick = () => { const n = $("#pn").value.trim(); if (!n) return $("#pn").focus(); fechar(); mudar("", () => { per().rotulo = n; }); }; };
  if ($("#px")) $("#px").onclick = () => { const x = per(); confirmar(`Excluir ${x.rotulo}?`, temReg(x) ? "Os registros desse mês saem do histórico e do acumulado." : "Este mês está vazio.", "Excluir", () => mudar(`${x.rotulo} excluído`, () => { const i = S.periodos.findIndex(y => y.id === x.id); S.periodos.splice(i, 1); S.atual = S.periodos[Math.max(0, i - 1)].id; })); };
}
function proximoMes() { const k = seguinte(chaveDe(per())); aba = "reg"; mudar(`${rotMes(k)} aberto`, () => { S.atual = garantir(k).id; }); scrollTo(0, 0); }
function virada() { // na troca do mês, prepara o novo e pergunta; não troca sozinho, para não lançar no mês errado
  const k = hojeMes(); if (S.visto >= k) return; S.visto = k; const q = garantir(k); gravar();
  if (q.id !== S.atual) avisar(`${rotMes(k)} está pronto`, () => { S.atual = garantir(k).id; gravar(); desenhar(); }, "Abrir");
}

/* ---------- mensagens ---------- */
function mensagem(tit, txt) {
  abrir(`<div class="f"><h2>${esc(tit)}</h2><textarea id="mt" aria-label="Texto da mensagem" style="min-height:210px">${esc(txt)}</textarea><div class="acoes"><button class="bt p" id="mc">Copiar</button>${navigator.share && !window.claude ? `<button class="bt" id="ms">Enviar</button>` : ""}<button class="bt" data-x>Fechar</button></div></div>`);
  $("#mc").onclick = async () => { try { await navigator.clipboard.writeText($("#mt").value); $("#mc").textContent = "✓ Copiado"; } catch { $("#mt").select(); $("#mc").textContent = "Selecionado: copie pelo teclado"; } };
  if ($("#ms")) $("#ms").onclick = () => navigator.share({ text: $("#mt").value }).catch(() => {});
}
const prim = p => curto(p).split(" ")[0];
const partes = r => lista([r.p && `${r.p} PARE`, r.n && pl(r.n, "notificação de perigo", "notificações de perigo"), r.m && `${r.m} near miss`].filter(Boolean));
const msgElogio = p => `${prim(p)}, obrigado pelo seu cuidado com a equipe. No período “${per().rotulo}”, você fez ${partes(reg(p.id))}. Cada registro desses dá a chance de corrigir um risco antes que alguém se machuque. Conte comigo para tratar o que você apontar.`;
const msgAlerta = p => { const t = tot(p.id); return t ? `${prim(p)}, tudo bem? Vi ${t === 1 ? "o seu registro" : `os seus ${t} registros`} no período “${per().rotulo}” (${partes(reg(p.id))}), obrigado. A nossa meta é de ${metaTxt()} por pessoa e quero ajudar você a chegar lá. Tem alguma situação na área que você viu e ainda não registrou? Podemos fazer a próxima juntos.` : `${prim(p)}, tudo bem? Ainda não encontrei registros seus de PARE, notificação de perigo ou near miss no período “${per().rotulo}”. Queria entender se faltou tempo, acesso ao sistema ou se ficou alguma dúvida. Podemos dar uma volta na área e fazer o primeiro juntos?`; };
const msgTime = () => { const at = ativos(), T = at.reduce((s, p) => s + tot(p.id), 0); return `Ferramentas de HS, ${per().rotulo}\n\nA equipe fez ${pl(T, "registro", "registros")}.\n\n${destaques().map(d => `• ${d.t}: ${nomes(d.q)}${d.t.startsWith("Usou") ? "" : ` (${d.v})`}`).join("\n")}${naMeta().length ? `\n• ${naMeta().length === 1 ? "Atingiu" : "Atingiram"} a meta de ${metaTxt()}: ${lista(naMeta().map(curto))}` : ""}\n\nParabéns e obrigado a quem parou, notificou e relatou. Viu um risco? Registre.`; };

/* ---------- pôster ---------- */
async function poster() {
  await Promise.all([800, 600, 400].map(w => document.fonts.load(`${w} 40px Gabarito`))).catch(() => {});
  const W = 1080, H = 1350, c = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = c.getContext("2d");
  const F = (w, s) => `${w} ${s}px Gabarito, sans-serif`;
  const cabe = (t, w, s, max, min = 22) => { do x.font = F(w, s); while (x.measureText(t).width > max && (s -= 2) > min); if (x.measureText(t).width > max) { while (x.measureText(t + "…").width > max) t = t.slice(0, -1); t += "…"; } return t; };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#2d1645"); g.addColorStop(.5, "#6a2055"); g.addColorStop(1, "#a13a45"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const pass = (px, py, s, cor) => { x.save(); x.translate(px, py); x.scale(s, s); const f = (d, k, o = 1) => { x.globalAlpha = o; x.fillStyle = k; x.fill(new Path2D(d)); x.globalAlpha = 1; }; x.lineCap = "round"; x.strokeStyle = cor; x.lineWidth = 2; x.stroke(new Path2D("M26 49L4 57M27 51L7 61")); f(VOO.asa2, cor, .72); f(VOO.ponta2, "#1a0a18"); f(VOO.corpo, cor); x.strokeStyle = "#1a0a18"; x.lineWidth = 3; x.stroke(new Path2D("M101 35Q114 36 117 49")); f("M98 35.500A1.500 1.500 0 1 1 95 35.500A1.500 1.500 0 1 1 98 35.500Z", "#1a0a18"); f(VOO.asa, cor); f(VOO.asa, "#000", .12); f(VOO.ponta, "#1a0a18"); x.restore(); };
  const d = destaques(), at = ativos(), T = at.reduce((s, p) => s + tot(p.id), 0);
  x.fillStyle = "#fff4ec"; x.fillText("", 0, 0); x.font = F(600, 34); x.fillText(cabe("Ferramentas de HS, " + per().rotulo, 600, 34, 960), 60, 92);
  x.font = F(800, 138); x.fillText("Parabéns!", 54, 232); x.font = F(600, 42); x.fillText("a quem fez a segurança voar", 60, 304);
  pass(748, 100, 2.25, "#ff4b3e"); pass(650, 318, 1, "#ff7a5c"); pass(850, 306, 1.2, "#ff6a50");
  x.fillStyle = "#ff4b3e"; x.beginPath(); x.roundRect(60, 420, 960, 230, 40); x.fill();
  x.fillStyle = "#2a0d1c"; x.font = F(600, 34); const um = d[0].q.length === 1; x.fillText(um ? "Parabéns, você fez mais registros!" : "Parabéns, vocês fizeram mais registros!", 100, 484); if (d[0].q.length < 3) { x.fillText(cabe(nomes(d[0].q), 800, 72, 660, 30), 100, 562); x.font = F(400, 30); x.fillText(um ? "Obrigado por cuidar da equipe." : "Obrigado por cuidarem da equipe.", 100, 614); }
  else { const n = nomes(d[0].q), c2 = d[0].q.slice(0, 2).map(curto).join(", "), resto = n.slice(c2.length).replace(/^,\s*/, "").trim(); x.fillText(cabe(c2 + (n[c2.length] === "," ? "," : ""), 800, 46, 660, 24), 100, 552); x.fillText(cabe(resto, 800, 46, 660, 24), 100, 612); } x.font = F(600, 32); x.textAlign = "center"; x.fillText(d[0].v === 1 ? "registro" : "registros", 890, 610);
  x.font = F(800, 150); x.textAlign = "center"; x.fillText(d[0].v, 890, 560); x.textAlign = "left"; 
  const num = (v, py, s) => { x.font = F(800, s); x.textAlign = "center"; x.fillStyle = "#ffd057"; x.fillText(v, 110, py); x.textAlign = "left"; };
  let y = 724; const na = naMeta();
  if (na.length) { // todos os nomes entram, quebrando em linhas
    const quebra = s => { x.font = F(700, s); const l = [""]; na.map(curto).forEach((n, i) => { const t = n + (i === na.length - 1 ? "" : i === na.length - 2 ? " e" : ","), j = (l.at(-1) + " " + t).trim(); if (l.at(-1) && x.measureText(j).width > 840) l.push(t); else l[l.length - 1] = j; }); return l; };
    let s = 44, l = quebra(s); if (l.length > 1) l = quebra(s = 38); if (l.length > 2) l = quebra(s = 30);
    x.fillStyle = "#ffd9cc"; x.font = F(400, 30); x.fillText(na.length === 1 ? "Atingiu a meta" : "Atingiram a meta", 180, y);
    x.fillStyle = "#fff"; x.font = F(700, s); l.forEach((t, i) => x.fillText(t, 180, y + 46 + i * s * 1.15)); num(na.length, y + 38, 72); y += 100 + (l.length - 1) * s * 1.15;
  }
  const resto = d.slice(1), cabem = Math.max(1, Math.floor((1204 - y) / 80)), rs = resto.slice(0, cabem), passo = Math.min(104, (1204 - y) / Math.max(1, rs.length)), ap = passo < 96;
  for (const e of rs) { x.fillStyle = "#ffd9cc"; x.font = F(400, ap ? 26 : 30); x.fillText(e.t, 180, y); x.fillStyle = "#fff"; x.fillText(cabe(nomes(e.q), 700, ap ? 36 : 44, 840), 180, y + (ap ? 38 : 48)); num(e.v, y + (ap ? 32 : 38), ap ? 58 : 72); y += passo; }
  x.fillStyle = "#1b0c22"; x.beginPath(); x.moveTo(0, H); x.lineTo(0, 1236); for (let i = 0; i < 12; i++) x.quadraticCurveTo(i * 90 + 45, 1200 + (i % 3) * 10, i * 90 + 90, 1238); x.lineTo(W, H); x.fill();
  x.fillStyle = "#fff4ec"; x.fillText(cabe(`${T} registros da equipe. Viu um risco? Registre.`, 700, 40, 960), 60, 1304);
  return new Promise(r => c.toBlob(r, "image/png"));
}
async function baixar(nomeArq, blob) {
  if (window.claude?.use) { const d = await claude.use("downloads"); if (!d) return avisar("O download não está disponível nesta visualização."); try { await d.save({ filename: nomeArq, data: blob }); } catch { avisar("Download não concluído."); } return; }
  const u = URL.createObjectURL(blob), a = Object.assign(document.createElement("a"), { href: u, download: nomeArq }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000);
}
const arq = t => normal(t).replace(/[^a-z0-9]+/g, "-");
async function abrirPoster() {
  const b = await poster(), u = URL.createObjectURL(b), n = `reconhecimento-hs-${arq(per().rotulo)}.png`, file = new File([b], n, { type: "image/png" });
  abrir(`<div class="f"><h2>Pôster de reconhecimento</h2><img alt="Pôster com os destaques do período" src="${u}"><div class="acoes"><button class="bt p" id="pb">Baixar PNG</button>${!window.claude && navigator.canShare?.({ files: [file] }) ? `<button class="bt" id="pc">Enviar</button>` : ""}<button class="bt" data-x>Fechar</button></div></div>`);
  $("#pb").onclick = () => baixar(n, b); if ($("#pc")) $("#pc").onclick = () => navigator.share({ files: [file] }).catch(() => {});
}
function importar() {
  const i = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json" });
  i.onchange = async () => { const f = i.files[0]; if (!f) return; let d; try { d = validar(JSON.parse(await f.text())); } catch (e) { return avisar(e instanceof SyntaxError ? "O arquivo não é um backup válido." : e.message); }
    const vai = () => { mudar("Dados importados", () => { S = d; }); };
    S.pessoas.length ? confirmar("Substituir os dados atuais?", `O arquivo traz ${pl(d.pessoas.length, "pessoa", "pessoas")} e ${pl(d.periodos.length, "período", "períodos")}. Tudo o que está no app será trocado.`, "Substituir", vai) : vai(); };
  i.style.display = "none"; i.id = "arqImp"; $("#arqImp")?.remove(); document.body.append(i); i.click();
}
const ACAO = { colar, nova: () => ficha(""), periodo: () => periodos(), fechar: proximoMes, importar, poster: abrirPoster, msgtime: () => mensagem("Mensagem para o grupo", msgTime()), exportar: () => baixar(`revoada-hs-backup-${hoje().split("/").reverse().join("-")}.json`, new Blob([JSON.stringify(S, null, 1)], { type: "application/json" })) };

/* O app instalado e o planner usam os mesmos dados: relê quando a outra janela grava, para uma não apagar a outra */
function sincronizar() {
  let t; try { t = localStorage.getItem(CH); } catch { return; } if (!t || t === bruto) return;
  let n; try { n = validar(JSON.parse(t)); } catch { return; }
  bruto = t; S = n; $("#aviso").hidden = true; if (dlg.open) fechar(); desenhar();
}
addEventListener("storage", e => { if (e.key === CH) sincronizar(); });
addEventListener("focus", sincronizar);

/* ---------- eventos ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset, P = i => S.pessoas.find(p => p.id === i);
  if ("x" in d) return fechar();
  if (d.aba) { aba = d.aba; desenhar(); scrollTo(0, 0); $("#tela").focus({ preventScroll: true }); return; }
  if (d.a) return ACAO[d.a]();
  if (d.vista) { vista = d.vista; desenhar(); $(`[data-vista=${vista}]`).focus({ preventScroll: true }); return; }
  if (d.ver) return ficha(d.ver);
  const k = d.inc || d.dec;
  if (k) { const c = b.closest(".pes"), id = c.dataset.p, q = P(id), s = d.inc ? 1 : -1; if (s < 0 && !reg(id)[k]) return;
    mudar(`${s > 0 ? "+1" : "−1"} ${CURTO[k]}: ${curto(q)}`, () => { const r = { ...reg(id) }; r[k] += s; per().reg[id] = r; }, false);
    const t = document.createElement("div"); t.innerHTML = linha(q); const nv = t.firstElementChild; c.replaceWith(nv); (nv.querySelector(`[data-${d.inc ? "inc" : "dec"}="${k}"]:not(:disabled)`) || nv.querySelector(`[data-inc="${k}"]`)).focus({ preventScroll: true }); return; }
  if (d.elogio) return mensagem("Agradecer " + curto(P(d.elogio)), msgElogio(P(d.elogio)));
  if (d.msg) return mensagem("Conversar com " + curto(P(d.msg)), msgAlerta(P(d.msg)));
  if (d.conv) return mudar("", () => { const c = per().conv; if (c[d.conv]) delete c[d.conv]; else c[d.conv] = hoje(); });
  if (d.fora) return mudar(`${curto(P(d.fora))} fora deste período`, () => { per().fora[d.fora] = 1; });
  if (d.meta) return mudar("", () => { const nova = Math.min(99, Math.max(2, meta() + +d.meta)), i = S.periodos.indexOf(per()); S.periodos.forEach((q, j) => { if (j < i) q.meta = meta(q); }); S.periodos.forEach((q, j) => { if (j >= i) delete q.meta; }); S.meta = nova; });
  if (d.ceu) return mudar("", () => { S.ceu = d.ceu; });
});
$("#btPeriodo").onclick = () => periodos();
$("#btModo").onclick = () => { equipeModo = !equipeModo; $("#aviso").hidden = true; if (equipeModo && aba !== "rec") aba = "voo"; desenhar(); scrollTo(0, 0); };
$("#selEquipe").onchange = e => { equipe = e.target.value; desenhar(); };
$("#tela").addEventListener("input", e => { if (e.target.id === "busca") { busca = e.target.value; $("#linhas").innerHTML = linhas(); } if (e.target.id === "ordem") { ordem = e.target.value; $("#linhas").innerHTML = linhas(); } });
$("#logo").innerHTML = voando();
window.claude?.hot?.snapshot?.(() => ({ aba, busca, cola: $("#cola")?.value || "" }));
const hot = d => { if (d?.aba && TELA[d.aba]) { aba = d.aba; busca = d.busca || ""; } desenhar(); if (d?.cola) { colar(); $("#cola").value = d.cola; $("#cola").oninput(); } virada(); };
window.claude?.hot?.ready ? window.claude.hot.ready(hot) : hot();

/* ---------- instalação e atualização ---------- */
if (!window.claude && "serviceWorker" in navigator && location.protocol !== "file:" && !window.SEMENTE) {
  const tinha = !!navigator.serviceWorker.controller; let trocou = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (tinha && !trocou) { trocou = true; location.reload(); } });
  navigator.serviceWorker.register("sw.js").then(r => {
    const nova = w => avisar("Nova versão disponível", () => w.postMessage("atualizar"), "Atualizar");
    if (r.waiting && tinha) nova(r.waiting);
    r.addEventListener("updatefound", () => { const w = r.installing; w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) nova(w); }); });
  }).catch(() => {});
}
}
