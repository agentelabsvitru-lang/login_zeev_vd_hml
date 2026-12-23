/* Gestão de acessos Zeev · v0.7 · Automação de Processos Vitru
   Arquivo para o GitHub Pages, chamado pelo Código customizado da Zeev:
     <script src="https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/gestao-acessos.js?v=2" defer></script>
   Como abrir:
     - Menu Acesso > "Gestão de acessos" (o item só aparece para o grupo Administradores e para superadministrador);
     - ou pelo endereço, em qualquer tela da Zeev: .../my/services#acessos
   Regras:
   - Usa a sessão de quem está logado. Nenhum token fica no código; o arquivo é público, os dados não.
   - Quem grava ou recusa é a própria Zeev: a checagem de grupo aqui só organiza a tela.
   - Gravação (incluir/remover vínculo) só em homologação. Em produção a tela consulta, mas não grava.
   - A auditoria deste teste fica guardada só no navegador de quem aplicou (localStorage). */
(function () {
  "use strict";
  if (window.VitruAcessos) return;            // já carregado nesta página
  if (window.top !== window.self) return;     // não roda dentro de iframes da Zeev
  var ROTA = "#acessos";

  var HML = /hml/i.test(location.host);
  var AMB = HML ? "Homologação" : "Produção";
  var PODE_GRAVAR = HML;
  var CH = "vitru-acessos:" + location.host + ":";
  var GRUPO_ADMIN = "Administradores";
  var AST = "https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/vitru-asterisco.png";
  var MIN_BUSCA = 2;
  var XLSX_CDN = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";

  var S = {
    aba: "pessoas", busca: "", buscaF: "", sel: null, multi: [], pend: [], rev: false, protocolo: "", res: null, aplicando: false,
    fSel: null, tSel: null, eu: null, perfil: null, erro: "", carregando: true, msg: "Lendo seu perfil na Zeev…",
    users: [], uMap: {}, pos: [], pMap: {}, times: [], tMap: {}, vinc: {}, idxFeito: 0, idxTotal: 0,
    apps: {}, appsMsg: "", toast: "", audBusca: "", audOp: "", audDe: "", audAte: "", menu: null, copiaQ: "", gUser: "", gOutro: "", outraF: "", outraT: ""
  };
  var raiz = null;

  // ---------------- utilitários ----------------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sem(x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function plural(n, a, b) { return n + " " + (n === 1 ? a : b); }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function dois(n) { return (n < 10 ? "0" : "") + n; }
  function agora() { var d = new Date(); return dois(d.getDate()) + "/" + dois(d.getMonth() + 1) + "/" + d.getFullYear() + " " + dois(d.getHours()) + ":" + dois(d.getMinutes()) + ":" + dois(d.getSeconds()); }
  function aviso(t) { S.toast = t; desenhar(); clearTimeout(aviso._t); aviso._t = setTimeout(function () { S.toast = ""; desenhar(); }, 4000); }

  async function api(metodo, url, corpo) {
    for (var t = 0; t < 5; t++) {
      var op = { method: metodo, credentials: "same-origin", headers: { Accept: "application/json" } };
      if (corpo !== undefined) { op.headers["Content-Type"] = "application/json"; op.body = JSON.stringify(corpo); }
      var r = await fetch(url, op);
      if (r.status === 429) { await espera(1500 * (t + 1)); continue; }
      var txt = await r.text(), j = null;
      try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
      if (!r.ok) {
        var m = (j && j.error && (j.error.message || j.error.key)) || txt.slice(0, 160) || ("HTTP " + r.status);
        var err = new Error(r.status === 401 ? "Sessão expirada: entre de novo na Zeev." : r.status === 403 ? "A Zeev recusou: sem permissão para esta operação." : m);
        err.status = r.status; throw err;
      }
      return j;
    }
    var e2 = new Error("A Zeev respondeu 429 (muitas chamadas) várias vezes. Aguarde um pouco e tente de novo."); e2.status = 429; throw e2;
  }
  async function emLotes(lista, tam, fn) {
    for (var i = 0; i < lista.length; i += tam) { await Promise.all(lista.slice(i, i + tam).map(fn)); await espera(120); }
  }

  // ---------------- carga ----------------
  async function carregarPerfil() {
    var tk = await api("GET", "/api/2/tokens");
    var eu = await api("GET", "/api/2/users/" + tk.userId);
    S.eu = eu;
    var admin = (eu.groups || []).some(function (g) { return sem(g.name) === sem(GRUPO_ADMIN); });
    S.perfil = eu.isSuperAdmin ? "super" : admin ? "admin" : "nenhum";
  }
  async function carregarBase() {
    S.msg = "Lendo pessoas, funções e times…"; desenhar();
    var us = [];
    for (var pg = 1; pg <= 200; pg++) {
      var l = await api("GET", "/api/2/users?pageNumber=" + pg + "&recordsPerPage=100");
      if (!Array.isArray(l) || !l.length) break;
      us = us.concat(l);
      S.msg = "Lendo pessoas… " + us.length; desenhar();
      if (l.length < 100) break;
    }
    S.users = us.filter(function (u) { return u.isActive !== false; }).sort(function (a, b) { return a.name.localeCompare(b.name, "pt-BR"); });
    S.uMap = {}; S.users.forEach(function (u) { S.uMap[u.id] = u; });
    S.pos = (await api("GET", "/api/2/positions")) || [];
    S.pMap = {}; S.pos.forEach(function (p) { S.pMap[p.id] = p; });
    S.times = (await api("GET", "/api/2/teams")) || [];
    S.tMap = {}; S.times.forEach(function (t) { S.tMap[t.id] = t; });
    S.carregando = false; desenhar();
    indexarVinculos();
    carregarApps();
  }
  function normVinc(lst) {
    return (lst || []).filter(function (v) { return v && v.position && v.team; }).map(function (v) {
      return { pid: v.position.id, pnome: v.position.name, pcode: v.position.code, tid: v.team.id, tnome: v.team.name, tcode: v.team.code };
    });
  }
  async function lerVinculos(uid) { S.vinc[uid] = normVinc(await api("GET", "/api/2/users/" + uid + "/positions")); return S.vinc[uid]; }
  async function indexarVinculos() {
    var falta = S.users.filter(function (u) { return !S.vinc[u.id]; });
    S.idxTotal = S.users.length; S.idxFeito = S.users.length - falta.length;
    var ult = 0;
    await emLotes(falta, 5, async function (u) {
      try { await lerVinculos(u.id); } catch (e) { S.vinc[u.id] = S.vinc[u.id] || []; }
      S.idxFeito++;
      if (Date.now() - ult > 700) { ult = Date.now(); desenhar(); }
    });
    desenhar();
  }
  // Aplicativos publicados e as tarefas em que cada função é responsável (raia = prefixo do nome da tarefa)
  async function carregarApps() {
    var chave = CH + "apps";
    try { var c = JSON.parse(localStorage.getItem(chave) || "null"); if (c && Date.now() - c.em < 12 * 3600000) { S.apps = c.m; S.appsMsg = ""; desenhar(); return; } } catch (e) {}
    try {
      var fl = ((await api("GET", "/api/2/flows/edit")) || []).filter(function (f) { return f.deploy; });
      var m = {}, feito = 0;
      await emLotes(fl, 4, async function (f) {
        try {
          var el = (await api("GET", "/api/2/flows/" + f.flowId + "/design/elements")) || [];
          el.forEach(function (e) {
            var resp = String(e.responsible || ""), mm = resp.match(/fun[cç][aã]o\s+"([^"]+)"/i);
            if (!mm) return;
            var k = sem(mm[1]), tit = String(e.title || ""), p = tit.indexOf(" - ");
            var tm = resp.match(/time\s+"([^"]+)"/i);
            (m[k] = m[k] || []).push({ app: f.flowName, ver: f.flowVersion, raia: p > -1 ? tit.slice(0, p) : "", atv: p > -1 ? tit.slice(p + 3) : tit, time: tm ? tm[1] : "" });
          });
        } catch (e) {}
        feito++; S.appsMsg = "Lendo aplicativos publicados… " + feito + " de " + fl.length;
        if (feito % 8 === 0) desenhar();
      });
      S.apps = m; S.appsMsg = "";
      try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), m: m })); } catch (e) {}
    } catch (e) { S.appsMsg = "Não consegui ler os aplicativos: " + e.message; }
    desenhar();
  }
  function appsDaFuncao(nome) { return S.apps[sem(nome)] || []; }
  function appsResumo(nome) {
    var l = appsDaFuncao(nome), vis = {};
    return l.filter(function (a) { var k = a.app + "|" + a.raia; if (vis[k]) return false; vis[k] = 1; return true; }).map(function (a) { return a.app + (a.raia ? " (raia " + a.raia + ")" : ""); }).join(", ");
  }

  // ---------------- regras de pendências ----------------
  function tem(uid, pid, tid) { return (S.vinc[uid] || []).some(function (v) { return v.pid === pid && v.tid === tid; }); }
  function pendDe(op, uid, pid, tid) { return S.pend.some(function (x) { return x.op === op && x.u === uid && x.p === pid && x.t === tid; }); }
  function addPend(lst) {
    lst.forEach(function (x) { if (!pendDe(x.op, x.u, x.p, x.t)) S.pend.push(x); });
    S.res = null; desenhar();
  }
  function tirarPend(f) { S.pend = S.pend.filter(function (x) { return !f(x); }); S.res = null; desenhar(); }
  function pares() {
    var m = {};
    Object.keys(S.vinc).forEach(function (uid) { S.vinc[uid].forEach(function (v) { var k = v.pid + "|" + v.tid; (m[k] = m[k] || { pid: v.pid, tid: v.tid, pnome: v.pnome, tnome: v.tnome, n: 0 }).n++; }); });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function nomePos(pid) { return (S.pMap[pid] || {}).name || ("Função " + pid); }
  function nomeTime(tid) { return (S.tMap[tid] || {}).name || ("Time " + tid); }
  function nomeUser(uid) { return (S.uMap[uid] || {}).name || ("Pessoa " + uid); }

  // ---------------- auditoria (teste: neste navegador) ----------------
  function logs() { try { return JSON.parse(localStorage.getItem(CH + "auditoria") || "[]"); } catch (e) { return []; } }
  function gravarLog(l) { var a = logs(); a.unshift(l); try { localStorage.setItem(CH + "auditoria", JSON.stringify(a.slice(0, 5000))); } catch (e) {} }

  // ---------------- aplicar ----------------
  async function aplicar() {
    if (!PODE_GRAVAR) return aviso("Em produção esta versão de teste não grava. A gravação será pelo servidor intermediário.");
    if (!String(S.protocolo).trim()) return aviso("Informe o protocolo da solicitação de acesso.");
    S.aplicando = true; S.res = S.res || S.pend.map(function () { return null; }); desenhar();
    var porPessoa = {};
    for (var i = 0; i < S.pend.length; i++) {
      if (S.res[i] && S.res[i].ok) continue;
      var x = S.pend[i];
      try {
        if (!porPessoa[x.u]) { await lerVinculos(x.u); porPessoa[x.u] = 1; } // relê antes de gravar
        var url = "/api/2/users/" + x.u + "/positions/" + x.p + "/" + x.t;
        if (x.op === "inc") {
          if (tem(x.u, x.p, x.t)) S.res[i] = { ok: true, motivo: "já tinha o vínculo (alterado direto na Zeev)" };
          else { await api("POST", url); S.res[i] = { ok: true, motivo: "" }; }
        } else {
          if (!tem(x.u, x.p, x.t)) S.res[i] = { ok: true, motivo: "já não tinha o vínculo (alterado direto na Zeev)" };
          else { await api("DELETE", url); S.res[i] = { ok: true, motivo: "" }; }
        }
      } catch (e) { S.res[i] = { ok: false, motivo: e.message }; }
      gravarLog({ ts: Date.now(), q: agora(), resp: S.eu.name, op: x.op === "inc" ? "Incluiu" : "Removeu", u: nomeUser(x.u), email: (S.uMap[x.u] || {}).email || "", f: nomePos(x.p), t: nomeTime(x.t), prot: String(S.protocolo).trim(), ok: S.res[i].ok, motivo: S.res[i].motivo, amb: AMB });
      desenhar(); await espera(250);
    }
    var pessoas = {}; S.pend.forEach(function (x) { pessoas[x.u] = 1; });
    await Promise.all(Object.keys(pessoas).map(function (u) { return lerVinculos(+u).catch(function () {}); }));
    S.aplicando = false; desenhar();
  }

  // ---------------- relatórios ----------------
  // Escopos: "sel" = o que está aberto (pessoa, função ou time escolhido); "busca" = o resultado da busca da lista;
  // "app" = funções dos aplicativos cujo nome bate com a busca (aba Funções); "completo" = todas as pessoas, funções e times; "aud" = registros filtrados; "audTodos" = toda a auditoria.
  var CAB_P = ["Pessoa", "E-mail", "Função", "Time", "Aplicativos que atende (raia)"];
  function reais(pid, tid) { var out = []; Object.keys(S.vinc).forEach(function (u) { S.vinc[u].forEach(function (v) { if ((pid == null || v.pid === pid) && (tid == null || v.tid === tid)) out.push({ u: +u, v: v }); }); }); return out.sort(function (a, b) { return nomeUser(a.u).localeCompare(nomeUser(b.u), "pt-BR"); }); }
  function secPessoas(nome, users) {
    var l = [CAB_P];
    users.forEach(function (u) { var vs = S.vinc[u.id] || []; if (!vs.length) l.push([u.name, u.email, "—", "—", ""]); vs.forEach(function (v) { l.push([u.name, u.email, v.pnome, v.tnome, appsResumo(v.pnome)]); }); });
    return { nome: nome, linhas: l };
  }
  function contFuncoes() { var c = {}; Object.keys(S.vinc).forEach(function (u) { S.vinc[u].forEach(function (v) { c[v.pid] = (c[v.pid] || 0) + 1; }); }); return c; }
  function contTimes() { var c = {}; Object.keys(S.vinc).forEach(function (u) { S.vinc[u].forEach(function (v) { c[v.tid] = (c[v.tid] || 0) + 1; }); }); return c; }
  function secsFuncoes(lista, resumo) {
    var c = contFuncoes(), out = [];
    if (resumo) out.push({ nome: "Funções", linhas: [["Função", "Código", "Pessoas", "Aplicativos em que atua (raia)"]].concat(lista.map(function (p) { return [p.name, p.code, c[p.id] || 0, appsResumo(p.name)]; })) });
    var pf = [["Função", "Time", "Pessoa", "E-mail"]];
    lista.forEach(function (p) { reais(p.id, null).forEach(function (x) { pf.push([p.name, x.v.tnome, nomeUser(x.u), (S.uMap[x.u] || {}).email || ""]); }); });
    out.push({ nome: "Pessoas por função", linhas: pf });
    var oa = [["Função", "Aplicativo", "Raia", "Atividade", "Versão", "Restrito ao time"]];
    lista.forEach(function (p) { appsDaFuncao(p.name).forEach(function (a) { oa.push([p.name, a.app, a.raia, a.atv, "v" + a.ver, a.time]); }); });
    out.push({ nome: "Onde a função atua", linhas: oa });
    return out;
  }
  function secsTimes(lista, resumo) {
    var c = contTimes(), out = [];
    if (resumo) out.push({ nome: "Times", linhas: [["Time", "Código", "Pessoas"]].concat(lista.map(function (t) { return [t.name, t.code, c[t.id] || 0]; })) });
    var pt = [["Time", "Função", "Pessoa", "E-mail", "Aplicativos que atende (raia)"]];
    lista.forEach(function (t) { reais(null, t.id).forEach(function (x) { pt.push([t.name, x.v.pnome, nomeUser(x.u), (S.uMap[x.u] || {}).email || "", appsResumo(x.v.pnome)]); }); });
    out.push({ nome: "Pessoas por time", linhas: pt });
    return out;
  }
  function secAud(lista) { return { nome: "Auditoria", linhas: [["Data e hora", "Responsável", "Operação", "Pessoa", "E-mail", "Função", "Time", "Protocolo", "Resultado", "Motivo", "Ambiente"]].concat(lista.map(function (l) { return [l.q, l.resp, l.op, l.u, l.email, l.f, l.t, l.prot, l.ok ? "Aplicado" : "Falhou", l.motivo, l.amb]; })) }; }
  // aplicativos cujo nome contém a busca (aba Funções)
  function appsDaBusca() {
    var q = sem(S.busca); if (q.length < MIN_BUSCA) return [];
    var nomes = {};
    Object.keys(S.apps || {}).forEach(function (k) { S.apps[k].forEach(function (a) { if (sem(a.app).indexOf(q) > -1) nomes[a.app] = 1; }); });
    return Object.keys(nomes).sort(function (a, b) { return a.localeCompare(b, "pt-BR"); });
  }
  function secsApps(apps) {
    var c = contFuncoes(), sel = {}, lin = [["Aplicativo", "Função", "Raia", "Atividade", "Versão", "Restrito ao time", "Pessoas na função"]];
    S.pos.forEach(function (p) {
      appsDaFuncao(p.name).forEach(function (a) { if (apps.indexOf(a.app) > -1) { sel[p.id] = p; lin.push([a.app, p.name, a.raia, a.atv, "v" + a.ver, a.time, c[p.id] || 0]); } });
    });
    var cab = lin.shift(); lin.sort(function (x, y) { return x[0].localeCompare(y[0], "pt-BR") || x[1].localeCompare(y[1], "pt-BR"); });
    var fs = Object.keys(sel).map(function (k) { return sel[k]; }).sort(function (a, b) { return a.name.localeCompare(b.name, "pt-BR"); });
    var pf = [["Função", "Time", "Pessoa", "E-mail"]];
    fs.forEach(function (p) { reais(p.id, null).forEach(function (x) { pf.push([p.name, x.v.tnome, nomeUser(x.u), (S.uMap[x.u] || {}).email || ""]); }); });
    return [{ nome: "Funções por aplicativo", linhas: [cab].concat(lin) }, { nome: "Pessoas por função", linhas: pf }];
  }
  function alvosPessoas() { return S.multi.length ? S.multi : (S.sel ? [S.sel] : []); }
  function opcoesRelatorio() {
    var o = [];
    if (S.aba === "auditoria") {
      o.push({ id: "aud", rot: "Registros filtrados", info: plural(audFiltrados().length, "registro", "registros") + (filtrosAud() ? " · " + filtrosAud() : "") });
      o.push({ id: "audTodos", rot: "Auditoria completa", info: plural(logs().length, "registro", "registros") });
      return o;
    }
    if (S.aba === "pessoas" && alvosPessoas().length) o.push({ id: "sel", rot: alvosPessoas().length > 1 ? "Pessoas selecionadas" : "Pessoa aberta", info: alvosPessoas().length > 1 ? plural(alvosPessoas().length, "pessoa", "pessoas") : nomeUser(alvosPessoas()[0]) });
    if (S.aba === "funcoes" && S.fSel) o.push({ id: "sel", rot: "Função aberta", info: nomePos(S.fSel) + " · pessoas e onde atua" });
    if (S.aba === "funcoes" && appsDaBusca().length) { var ab = appsDaBusca(); o.push({ id: "app", rot: "Funções do aplicativo", info: (ab.length === 1 ? ab[0] : plural(ab.length, "aplicativo", "aplicativos")) + " · funções, atividades e pessoas" }); }
    if (S.aba === "times" && S.tSel) o.push({ id: "sel", rot: "Time aberto", info: nomeTime(S.tSel) });
    var nb = S.aba === "pessoas" ? filtroPessoas().length : S.aba === "funcoes" ? filtroFuncoes().length : filtroTimes().length;
    var oque = S.aba === "pessoas" ? ["pessoa", "pessoas"] : S.aba === "funcoes" ? ["função", "funções"] : ["time", "times"];
    o.push({ id: "completo", rot: "Relatório completo", info: "Todas as pessoas, funções e times" });
    return o;
  }
  function montar(escopo) {
    var r = { titulo: "", filtro: "", secoes: [] };
    if (escopo === "aud" || escopo === "audTodos") {
      r.titulo = "Auditoria de acessos"; r.filtro = escopo === "aud" ? filtrosAud() : "Todos os registros";
      r.secoes = [secAud(escopo === "aud" ? audFiltrados() : logs())]; return r;
    }
    if (escopo === "completo") {
      r.titulo = "Acessos Zeev · completo"; r.filtro = "Todas as pessoas, funções e times";
      var usados = {}; Object.keys(S.vinc).forEach(function (u) { S.vinc[u].forEach(function (v) { usados[v.pid] = 1; }); });
      r.secoes = [secPessoas("Pessoas", S.users)].concat(secsFuncoes(S.pos.filter(function (p) { return usados[p.id] || appsDaFuncao(p.name).length; }).sort(function (a, b) { return a.name.localeCompare(b.name, "pt-BR"); }), true), secsTimes(S.times.slice().sort(function (a, b) { return a.name.localeCompare(b.name, "pt-BR"); }), true));
      return r;
    }
    if (escopo === "app") {
      var ab = appsDaBusca();
      r.titulo = ab.length === 1 ? "Funções do aplicativo " + ab[0] : "Funções por aplicativo";
      r.filtro = "Aplicativos: " + ab.join(", ");
      r.secoes = secsApps(ab); return r;
    }
    if (S.aba === "pessoas") {
      var us = escopo === "sel" ? alvosPessoas().map(function (id) { return S.uMap[id]; }).filter(Boolean) : filtroPessoas();
      r.titulo = escopo === "sel" && us.length === 1 ? "Acessos de " + us[0].name : "Pessoas e vínculos";
      r.filtro = escopo === "sel" ? (us.length > 1 ? "Seleção: " + us.map(function (u) { return u.name; }).join(", ") : "") : (S.busca.trim() ? 'Busca: "' + S.busca.trim() + '"' : "Todas as pessoas");
      r.secoes = [secPessoas("Pessoas", us)]; return r;
    }
    if (S.aba === "funcoes") {
      var fs = escopo === "sel" ? [S.pMap[S.fSel]] : filtroFuncoes();
      r.titulo = escopo === "sel" ? "Função " + fs[0].name : "Funções";
      r.filtro = escopo === "sel" ? "" : (S.busca.trim() ? 'Busca: "' + S.busca.trim() + '"' : "Todas as funções");
      r.secoes = secsFuncoes(fs, escopo !== "sel"); return r;
    }
    var ts = escopo === "sel" ? [S.tMap[S.tSel]] : filtroTimes();
    r.titulo = escopo === "sel" ? "Time " + ts[0].name : "Times";
    r.filtro = escopo === "sel" ? "" : (S.busca.trim() ? 'Busca: "' + S.busca.trim() + '"' : "Todos os times");
    r.secoes = secsTimes(ts, escopo !== "sel"); return r;
  }
  function avisoIndex(escopo) { return escopo.indexOf("aud") < 0 && S.idxFeito < S.idxTotal ? "Atenção: vínculos ainda em leitura (" + S.idxFeito + " de " + S.idxTotal + " pessoas). O relatório pode sair incompleto." : ""; }
  function nomeArq(r) { return "acessos-zeev-" + sem(r.titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) + "-" + new Date().toISOString().slice(0, 10); }
  function exportar(fmt, escopo) {
    var r = montar(escopo), al = avisoIndex(escopo);
    if (al) aviso(al);
    if (fmt === "excel") {
      var gerar = function () {
        var X = window.XLSX, wb = X.utils.book_new(), usados = {};
        var capa = [["Gestão de acessos Zeev"], [r.titulo], ["Filtro", r.filtro || "—"], ["Ambiente", AMB], ["Gerado em", agora()], ["Gerado por", S.eu.name]];
        if (al) capa.push(["Aviso", al]);
        X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(capa), "Sobre");
        r.secoes.forEach(function (sec) {
          var ws = X.utils.aoa_to_sheet(sec.linhas), n = sec.nome.slice(0, 31), k = 2;
          while (usados[n]) n = sec.nome.slice(0, 28) + " " + k++;
          usados[n] = 1;
          ws["!cols"] = sec.linhas[0].map(function (_, c) { var m = 10; sec.linhas.forEach(function (l) { m = Math.max(m, String(l[c] == null ? "" : l[c]).length); }); return { wch: Math.min(m + 2, 60) }; });
          ws["!autofilter"] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(sec.linhas.length - 1, 0), c: sec.linhas[0].length - 1 } }) };
          X.utils.book_append_sheet(wb, ws, n);
        });
        X.writeFile(wb, nomeArq(r) + ".xlsx");
      };
      if (window.XLSX) return gerar();
      var sc = document.createElement("script"); sc.src = XLSX_CDN; sc.onload = gerar; sc.onerror = function () { aviso("Não consegui carregar a biblioteca do Excel."); }; document.head.appendChild(sc);
      return;
    }
    var w = window.open("", "_blank");
    if (!w) return aviso("O navegador bloqueou a janela do relatório. Libere pop-ups para a Zeev.");
    var corpo = r.secoes.map(function (sec) {
      var n = sec.linhas.length - 1;
      return "<h2>" + esc(sec.nome) + " <span>(" + n + ")</span></h2>" + (n ? "<table><thead><tr>" + sec.linhas[0].map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + sec.linhas.slice(1).map(function (l) { return "<tr>" + l.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" : '<p class="vz">Nenhum registro.</p>');
    }).join("");
    w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(r.titulo) + '</title><style>body{font:11.5px Inter,Segoe UI,sans-serif;color:#211A38;margin:0}header{background:#211A38;color:#fff;padding:18px 22px;border-bottom:4px solid #F7C744}header small{color:#F7C744;font-weight:600;letter-spacing:.08em;text-transform:uppercase;font-size:10px}h1{font-size:20px;margin:4px 0}header p{margin:0;color:#d9d5e8}main{padding:6px 22px 22px}h2{font-size:15px;margin:18px 0 6px}h2 span{color:#6b6585;font-weight:500}table{width:100%;border-collapse:collapse}thead{display:table-header-group}tr{break-inside:avoid}td,th{border-bottom:1px solid #e7e4f0;padding:5px 7px;text-align:left;vertical-align:top}th{background:#F5F4F9;font-weight:600}.al{background:#fde9d8;color:#8a3b0b;padding:8px 12px;border-radius:8px;margin-top:12px}.vz{color:#6b6585}@page{size:A4 landscape;margin:10mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body><header><small>Automação de Processos Vitru · Gestão de acessos Zeev</small><h1>' + esc(r.titulo) + "</h1><p>" + esc((r.filtro ? r.filtro + " · " : "") + AMB + " · gerado em " + agora() + " por " + S.eu.name) + "</p></header><main>" + (al ? '<div class="al">' + esc(al) + "</div>" : "") + corpo + "</main><script>setTimeout(function(){print()},400)<\/script></body></html>");
    w.document.close();
  }
  function menuHtml() {
    if (!S.menu) return "";
    var m = S.menu, top = Math.min(m.y + 6, window.innerHeight - 340), left = Math.max(12, Math.min(m.x - 320, window.innerWidth - 352));
    return '<div class="vc-menu" role="menu" style="top:' + top + "px;left:" + left + 'px"><div class="vc-ey" style="padding:4px 8px 6px">Gerar ' + (m.fmt === "excel" ? "Excel" : "PDF") + " de</div>" +
      opcoesRelatorio().map(function (o) { return '<button role="menuitem" data-exp="' + o.id + '"><b>' + esc(o.rot) + "</b><small>" + esc(o.info) + "</small></button>"; }).join("") + "</div>";
  }

  // ---------------- dados das visões ----------------
  function pessoasDaFuncao(pid) {
    var out = [];
    Object.keys(S.vinc).forEach(function (u) { S.vinc[u].forEach(function (v) { if (v.pid === pid) out.push({ u: +u, tid: v.tid, tnome: v.tnome }); }); });
    S.pend.forEach(function (x) { if (x.op === "inc" && x.p === pid && !out.some(function (o) { return o.u === x.u && o.tid === x.t; })) out.push({ u: x.u, tid: x.t, tnome: nomeTime(x.t), nova: true }); });
    return out.sort(function (a, b) { return nomeUser(a.u).localeCompare(nomeUser(b.u), "pt-BR"); });
  }
  function pessoasDoTime(tid) {
    var out = [];
    Object.keys(S.vinc).forEach(function (u) { S.vinc[u].forEach(function (v) { if (v.tid === tid) out.push({ u: +u, pid: v.pid, pnome: v.pnome }); }); });
    S.pend.forEach(function (x) { if (x.op === "inc" && x.t === tid && !out.some(function (o) { return o.u === x.u && o.pid === x.p; })) out.push({ u: x.u, pid: x.p, pnome: nomePos(x.p), nova: true }); });
    return out.sort(function (a, b) { return nomeUser(a.u).localeCompare(nomeUser(b.u), "pt-BR"); });
  }
  function filtroPessoas() { var q = sem(S.busca); return S.users.filter(function (u) { return !q || sem(u.name + " " + u.email + " " + (S.vinc[u.id] || []).map(function (v) { return v.pnome + " " + v.tnome; }).join(" ")).indexOf(q) > -1; }); }
  function filtroFuncoes() {
    var q = sem(S.busca), c = contFuncoes();
    return S.pos.filter(function (p) { return !q || sem(p.name + " " + appsDaFuncao(p.name).map(function (a) { return a.app; }).join(" ")).indexOf(q) > -1; })
      .sort(function (a, b) { return (c[b.id] || 0) - (c[a.id] || 0) || a.name.localeCompare(b.name, "pt-BR"); });
  }
  function filtroTimes() { var q = sem(S.busca), c = contTimes(); return S.times.filter(function (t) { return !q || sem(t.name + " " + t.code).indexOf(q) > -1; }).sort(function (a, b) { return (c[b.id] || 0) - (c[a.id] || 0) || a.name.localeCompare(b.name, "pt-BR"); }); }
  function quando(l) { if (l.ts) return l.ts; var m = String(l.q || "").match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})/); return m ? new Date(+m[3], m[2] - 1, +m[1], +m[4], +m[5], +m[6]).getTime() : 0; }
  function diaIni(iso) { var p = iso.split("-"); return new Date(+p[0], p[1] - 1, +p[2]).getTime(); }
  function isoDia(d) { return d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate()); }
  function brDia(iso) { var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function filtrosAud() {
    var f = [];
    if (S.audDe || S.audAte) f.push("Período: " + (S.audDe ? brDia(S.audDe) : "início") + " a " + (S.audAte ? brDia(S.audAte) : "hoje"));
    if (S.audOp) f.push("Operação: " + S.audOp);
    if (S.audBusca.trim()) f.push('Busca: "' + S.audBusca.trim() + '"');
    return f.join(" · ");
  }
  function audFiltrados() {
    var q = sem(S.audBusca), de = S.audDe ? diaIni(S.audDe) : -Infinity, ate = S.audAte ? diaIni(S.audAte) + 86400000 : Infinity;
    if (de > ate) { var tmp = de; de = ate - 86400000; ate = tmp + 86400000; }
    return logs().filter(function (l) { var t = quando(l); return t >= de && t < ate && (!S.audOp || l.op === S.audOp) && (!q || sem([l.resp, l.u, l.email, l.f, l.t, l.prot].join(" ")).indexOf(q) > -1); });
  }

  // ---------------- desenho ----------------
  function marcaPend(op) { return op === "inc" ? '<span class="vc-chip" style="background:#e3f2e7;color:#1e6b34">Incluir</span>' : '<span class="vc-chip" style="background:#fde3e1;color:#a8211a">Remover</span>'; }
  function cabecalho() {
    var p = S.perfil, abas = [["pessoas", "Pessoas", S.users.length], ["funcoes", "Funções", null], ["times", "Times", S.times.length]];
    if (p === "super") abas.push(["auditoria", "Auditoria", logs().length]);
    var perfil = p === "super" ? "Superadministrador" : p === "admin" ? "Grupo " + GRUPO_ADMIN : "Sem acesso";
    return '<header class="vc-hero"><div class="vc-deco"><img src="' + AST + '" alt=""></div><div class="vc-in">' +
      '<div class="vc-top"><div class="vc-marca"><button class="vc-voltar" data-a="voltar" aria-label="Voltar à tela anterior" title="Voltar à tela anterior"><span aria-hidden="true">←</span> Voltar</button><img src="' + AST + '" alt="Vitru" width="38" height="38"><div><div class="vc-ey" style="color:#F7C744">Automação de Processos Vitru</div><h1>Gestão de acessos Zeev</h1></div></div>' +
      '<div class="vc-chips"><span class="vc-chip" style="background:' + (HML ? "#F7C744;color:#211A38" : "#e0605b;color:#fff") + '">● ' + AMB + '</span><span class="vc-chip vc-escuro">🔒 ' + esc(perfil) + (S.eu ? " · " + esc(S.eu.name) : "") + '</span>' +
      (PODE_GRAVAR ? "" : '<span class="vc-chip vc-escuro">Só consulta neste ambiente</span>') + '<button class="vc-x" data-a="fechar" aria-label="Fechar">✕</button></div></div>' +
      (p && p !== "nenhum" && !S.carregando ? '<div class="vc-top" style="margin-top:16px"><nav class="vc-abas">' + abas.map(function (a) { return '<button data-aba="' + a[0] + '" class="' + (S.aba === a[0] ? "on" : "") + '">' + a[1] + (a[2] != null ? ' <span>' + a[2] + "</span>" : "") + "</button>"; }).join("") + "</nav>" +
        '<div class="vc-chips"><span style="font-size:12px;color:#c9c4dc">Relatórios</span><button class="vc-pill" data-a="excel">Excel ↓</button><button class="vc-pill br" data-a="pdf">PDF ↓</button></div></div>' +
        (S.idxFeito < S.idxTotal || S.appsMsg ? '<div style="margin-top:10px;font-size:12px;color:#c9c4dc">' + (S.idxFeito < S.idxTotal ? "Indexando vínculos: " + S.idxFeito + " de " + S.idxTotal + " pessoas. " : "") + esc(S.appsMsg) + "</div>" : "") : "") +
      "</div></header>";
  }
  function listaHtml() {
    var q = sem(S.busca).trim(), itens = "", rot = "", ph = "", buscou = q.length >= MIN_BUSCA;
    if (S.aba === "pessoas") {
      rot = "Buscar pessoa"; ph = "Nome, e-mail, função ou time";
      var us = buscou ? filtroPessoas() : S.multi.map(function (id) { return S.uMap[id]; }).filter(Boolean);
      itens = us.slice(0, 200).map(function (u) {
        var marc = S.multi.indexOf(u.id) > -1, sel = !S.multi.length && S.sel === u.id, n = S.vinc[u.id] ? plural(S.vinc[u.id].length, "função", "funções") : "…";
        return '<div class="vc-li' + (sel || marc ? " on" : "") + '"><label class="vc-ck"><input type="checkbox" data-multi="' + u.id + '"' + (marc ? " checked" : "") + ' aria-label="Selecionar ' + esc(u.name) + '"></label><button data-pessoa="' + u.id + '"><b>' + esc(u.name) + "</b><small>" + esc(u.email) + '</small></button><span class="vc-chip" style="background:#efedf5;color:#4a3f75">' + n + "</span></div>";
      }).join("") + (us.length > 200 ? '<p class="vc-sub">Mostrando 200 de ' + us.length + ". Refine a busca.</p>" : "");
    } else if (S.aba === "funcoes") {
      rot = "Buscar função ou aplicativo"; ph = "Ex.: SESMT ou EPI";
      var cont = contFuncoes(), fs = buscou ? filtroFuncoes() : [];
      itens = fs.slice(0, 150).map(function (p) { return '<div class="vc-li' + (S.fSel === p.id ? " on" : "") + '"><button data-funcao="' + p.id + '"><b>' + esc(p.name) + "</b><small>" + esc(appsDaFuncao(p.name).length ? plural(appsDaFuncao(p.name).length, "atividade", "atividades") + " em aplicativos" : "sem atividade em aplicativo publicado") + '</small></button><span class="vc-chip" style="background:#efedf5;color:#4a3f75">' + plural(cont[p.id] || 0, "pessoa", "pessoas") + "</span></div>"; }).join("") +
        (fs.length > 150 ? '<p class="vc-sub">Mostrando 150 de ' + fs.length + ". Refine a busca.</p>" : "");
    } else {
      rot = "Buscar time"; ph = "Nome do time";
      var ct = contTimes(), ts = buscou ? filtroTimes() : [];
      itens = ts.slice(0, 150).map(function (t) { return '<div class="vc-li' + (S.tSel === t.id ? " on" : "") + '"><button data-time="' + t.id + '"><b>' + esc(t.name) + "</b><small>" + esc(t.code) + '</small></button><span class="vc-chip" style="background:#efedf5;color:#4a3f75">' + plural(ct[t.id] || 0, "pessoa", "pessoas") + "</span></div>"; }).join("");
    }
    return '<section class="vc-card vc-lista"><label class="vc-ey">' + rot + '<input class="vc-in2" data-in="busca" value="' + esc(S.busca) + '" placeholder="' + ph + '"></label>' +
      (S.aba === "pessoas" && S.multi.length ? '<div class="vc-multi"><span>' + plural(S.multi.length, "pessoa selecionada", "pessoas selecionadas") + '</span><button data-a="limpar-multi">Limpar seleção</button></div>' : "") +
      (itens ? '<div class="vc-itens">' + itens + "</div>" : '<p class="vc-dica">' + (buscou ? "Nada encontrado." : "Digite ao menos " + MIN_BUSCA + " letras para buscar.") + "</p>") + "</section>";
  }
  function detalhePessoas() {
    var alvos = S.multi.length ? S.multi : (S.sel ? [S.sel] : []);
    if (!alvos.length) return '<section class="vc-card vc-det"><p class="vc-sub">Escolha uma pessoa na lista, ou marque várias para agir em grupo.</p></section>';
    var faltando = alvos.filter(function (u) { return !S.vinc[u]; });
    if (faltando.length) { faltando.forEach(function (u) { lerVinculos(u).then(desenhar).catch(function () {}); }); }
    var um = alvos.length === 1, u0 = S.uMap[alvos[0]] || {};
    var qf = sem(S.buscaF).trim(), buscouF = qf.length >= MIN_BUSCA;
    var lst = pares().filter(function (p) { return !qf || sem(p.pnome + " " + p.tnome + " " + appsDaFuncao(p.pnome).map(function (a) { return a.app; }).join(" ")).indexOf(qf) > -1; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 40);
    if (!buscouF) lst = [];
    var paresHtml = lst.map(function (p) {
      var faltam = alvos.filter(function (u) { return !tem(u, p.pid, p.tid) && !pendDe("inc", u, p.pid, p.tid); });
      var rot = !faltam.length ? "Já tem" : alvos.length > 1 && faltam.length < alvos.length ? "Incluir em " + faltam.length : "Incluir";
      return '<div class="vc-par"><div><b>' + esc(p.pnome) + '</b> <span style="color:#6b6585">· ' + esc(p.tnome) + '</span><small>' + esc(appsResumo(p.pnome) || "sem atividade em aplicativo publicado") + " · " + plural(p.n, "pessoa", "pessoas") + '</small></div><button class="vc-bt" data-incluir="' + p.pid + "|" + p.tid + '"' + (faltam.length ? "" : " disabled") + ">" + rot + "</button></div>";
    }).join("");
    var atuaisK = {};
    alvos.forEach(function (u) { (S.vinc[u] || []).forEach(function (v) { atuaisK[v.pid + "|" + v.tid] = { pid: v.pid, tid: v.tid, pnome: v.pnome, tnome: v.tnome }; }); });
    S.pend.forEach(function (x) { if (x.op === "inc" && alvos.indexOf(x.u) > -1) atuaisK[x.p + "|" + x.t] = atuaisK[x.p + "|" + x.t] || { pid: x.p, tid: x.t, pnome: nomePos(x.p), tnome: nomeTime(x.t) }; });
    var linhas = Object.keys(atuaisK).map(function (k) {
      var v = atuaisK[k], tem_ = alvos.filter(function (u) { return tem(u, v.pid, v.tid); }), inc = alvos.filter(function (u) { return pendDe("inc", u, v.pid, v.tid); }), rem = alvos.filter(function (u) { return pendDe("rem", u, v.pid, v.tid); });
      var pInc = inc.length > 0, pRem = rem.length > 0 && rem.length === tem_.length;
      return '<tr class="' + (pInc ? "inc" : pRem ? "rem" : "") + '"><td><b>' + esc(v.pnome) + "</b> " + (pInc ? marcaPend("inc") : pRem ? marcaPend("rem") : "") + (alvos.length > 1 ? "<small>" + tem_.length + " de " + alvos.length + " já têm</small>" : "") + "</td><td>" + esc(v.tnome) + '</td><td class="vc-apps">' + esc(appsResumo(v.pnome) || "—") + '</td><td><button class="vc-bt" data-vinc="' + (pInc ? "desf-inc" : pRem ? "desf-rem" : "rem") + "|" + v.pid + "|" + v.tid + '">' + (pInc || pRem ? "Desfazer" : "Remover") + "</button></td></tr>";
    }).join("");
    var qc = sem(S.copiaQ).trim();
    var outros = qc.length >= MIN_BUSCA ? S.users.filter(function (u) { return alvos.indexOf(u.id) < 0 && sem(u.name + " " + u.email).indexOf(qc) > -1; }).slice(0, 8) : null;
    return '<section class="vc-card vc-det"><div class="vc-ey">' + (um ? "Pessoa" : "Seleção em grupo") + "</div><h2>" + esc(um ? u0.name : plural(alvos.length, "pessoa selecionada", "pessoas selecionadas")) + '</h2><p class="vc-sub">' + esc(um ? u0.email + " · " + (u0.licenseType || "") + (u0.isSuperAdmin ? " · superadministrador" : "") : alvos.map(nomeUser).join(", ") + ". As ações valem para o grupo.") + "</p>" +
      '<div class="vc-linha"><div class="vc-box" style="flex:2 1 380px"><label class="vc-ey">Incluir função<input class="vc-in2 br" data-in="buscaF" value="' + esc(S.buscaF) + '" placeholder="Busque por função, time ou aplicativo (ex.: EPI)"></label>' + (buscouF ? (paresHtml ? '<div class="vc-pares">' + paresHtml + "</div>" : '<p class="vc-dica">' + (S.idxFeito < S.idxTotal ? "Ainda lendo os vínculos…" : "Nenhuma função em uso com essa busca. Use a outra combinação abaixo.") + "</p>") : "") +
      '<details><summary>Outra combinação de função e time</summary><div class="vc-linha" style="margin-top:8px;align-items:flex-end"><label class="vc-ey" style="flex:1 1 200px">Função<input class="vc-in2 br" list="vc-dl-pos" data-in="outraF" value="' + esc(S.outraF) + '" placeholder="Digite e escolha"></label><label class="vc-ey" style="flex:1 1 200px">Time<input class="vc-in2 br" list="vc-dl-tim" data-in="outraT" value="' + esc(S.outraT) + '" placeholder="Digite e escolha"></label><button class="vc-bt" data-a="outra">Incluir</button></div></details></div>' +
      '<div class="vc-box" style="flex:1 1 240px"><label class="vc-ey">Copiar acessos de<input class="vc-in2 br" data-in="copiaQ" value="' + esc(S.copiaQ) + '" placeholder="Busque a pessoa de referência" title="Só soma os vínculos dela; nada é removido"></label>' +
      (outros ? (outros.length ? '<div class="vc-pares">' + outros.map(function (u) { return '<div class="vc-par"><div><b>' + esc(u.name) + "</b><small>" + esc(u.email) + '</small></div><button class="vc-bt" data-copiar="' + u.id + '">Copiar</button></div>'; }).join("") + "</div>" : '<p class="vc-dica">Ninguém com essa busca.</p>') : "") + "</div></div>" +
      '<h3>Funções atuais</h3><div class="vc-tab"><table><thead><tr><th>Função</th><th>Time</th><th>Aplicativos que atende (raia)</th><th>Ação</th></tr></thead><tbody>' + (linhas || '<tr><td colspan="4" class="vc-sub">' + (faltando.length ? "Lendo vínculos…" : "Nenhum vínculo.") + "</td></tr>") + "</tbody></table></div>" +
      '<p class="vc-sub">"Aplicativos que atende" vem das tarefas dos aplicativos publicados em que a função é responsável. Quais aplicativos a função pode solicitar a Zeev não informa.</p></section>';
  }
  function detalheGrupo() {
    var ehF = S.aba === "funcoes", id = ehF ? S.fSel : S.tSel;
    if (!id) return '<section class="vc-card vc-det"><p class="vc-sub">Escolha ' + (ehF ? "uma função" : "um time") + " na lista.</p></section>";
    var nome = ehF ? nomePos(id) : nomeTime(id);
    var ps = ehF ? pessoasDaFuncao(id) : pessoasDoTime(id);
    var linhas = ps.map(function (v) {
      var pid = ehF ? id : v.pid, tid = ehF ? v.tid : id, pr = pendDe("rem", v.u, pid, tid);
      return '<tr class="' + (v.nova ? "inc" : pr ? "rem" : "") + '"><td><b>' + esc(nomeUser(v.u)) + "</b> " + (v.nova ? marcaPend("inc") : pr ? marcaPend("rem") : "") + "</td><td>" + esc(ehF ? v.tnome : v.pnome) + '</td><td class="vc-apps">' + esc((S.uMap[v.u] || {}).email || "") + '</td><td><button class="vc-bt" data-gv="' + (v.nova ? "desf-inc" : pr ? "desf-rem" : "rem") + "|" + v.u + "|" + pid + "|" + tid + '">' + (v.nova || pr ? "Desfazer" : "Remover") + "</button></td></tr>";
    }).join("");
    var atua = ehF ? appsDaFuncao(nome) : [];
    var outrosOpc = ehF ? (function () { var m = {}; ps.forEach(function (v) { m[v.tid] = v.tnome; }); return Object.keys(m).map(function (k) { return [k, m[k]]; }); })() : (function () { var m = {}; ps.forEach(function (v) { m[v.pid] = v.pnome; }); return Object.keys(m).map(function (k) { return [k, m[k]]; }); })();
    return '<section class="vc-card vc-det"><div class="vc-ey">' + (ehF ? "Função" : "Time") + "</div><h2>" + esc(nome) + "</h2>" +
      (ehF ? "<h3>Onde esta função atua (" + atua.length + ')</h3><p class="vc-sub">Raia = nome da tarefa antes do hífen, como "SESMT - Analisar a ficha". Só aplicativos publicados.</p><div class="vc-tab"><table><thead><tr><th>Processo / aplicativo</th><th>Raia</th><th>Atividade em que é responsável</th><th>Versão</th></tr></thead><tbody>' +
        (atua.map(function (a) { return "<tr><td><b>" + esc(a.app) + '</b></td><td><span class="vc-chip" style="background:#211A38;color:#F7C744">' + esc(a.raia || "—") + "</span></td><td>" + esc(a.atv) + (a.time ? '<small>só no time "' + esc(a.time) + '"</small>' : "") + "</td><td>v" + esc(a.ver) + "</td></tr>"; }).join("") || '<tr><td colspan="4" class="vc-sub">' + (S.appsMsg || "Nenhuma tarefa de aplicativo publicado com esta função como responsável.") + "</td></tr>") + "</tbody></table></div>" : "") +
      '<div class="vc-box vc-linha" style="align-items:flex-end;margin-top:14px"><label class="vc-ey" style="flex:2 1 240px">Incluir pessoa<input class="vc-in2 br" list="vc-dl-user" data-in="gUser" value="' + esc(S.gUser) + '" placeholder="Nome ou e-mail"></label>' +
      '<label class="vc-ey" style="flex:1 1 220px">' + (ehF ? "Time" : "Função") + '<input class="vc-in2 br" list="' + (ehF ? "vc-dl-tim" : "vc-dl-pos") + '" data-in="gOutro" value="' + esc(S.gOutro || (outrosOpc[0] ? outrosOpc[0][1] : "")) + '" placeholder="Digite e escolha"></label><button class="vc-bt pri" data-a="g-incluir">Incluir</button></div>' +
      "<h3>" + (ehF ? "Pessoas nesta função" : "Pessoas neste time") + " (" + ps.length + ')</h3><div class="vc-tab"><table><thead><tr><th>Pessoa</th><th>' + (ehF ? "Time" : "Função") + "</th><th>E-mail</th><th>Ação</th></tr></thead><tbody>" + (linhas || '<tr><td colspan="4" class="vc-sub">' + (S.idxFeito < S.idxTotal ? "Ainda indexando os vínculos…" : "Ninguém.") + "</td></tr>") + "</tbody></table></div></section>";
  }
  function auditoriaHtml() {
    var l = audFiltrados();
    return '<section class="vc-card" style="flex:1 1 100%"><div class="vc-linha" style="justify-content:space-between;align-items:flex-end"><div><div class="vc-ey">Auditoria · só superadministradores</div><h2>Registro de alterações de acesso</h2><p class="vc-sub">Nesta versão de teste, o registro fica só neste navegador. Na versão real, o servidor grava no momento da gravação na Zeev.</p></div><div class="vc-linha"><button class="vc-bt" data-a="excel">Exportar Excel ▾</button><button class="vc-bt pri" data-a="pdf">Exportar PDF ▾</button></div></div>' +
      '<div class="vc-box vc-linha" style="margin-top:12px"><label class="vc-ey" style="flex:0 1 170px">De<input type="date" class="vc-in2 br" data-in="audDe" value="' + esc(S.audDe) + '" max="' + isoDia(new Date()) + '"></label><label class="vc-ey" style="flex:0 1 170px">Até<input type="date" class="vc-in2 br" data-in="audAte" value="' + esc(S.audAte) + '" max="' + isoDia(new Date()) + '"></label>' +
      '<div class="vc-ey" style="flex:1 1 300px">Atalhos<div class="vc-linha" style="gap:6px">' + [["hoje", "Hoje"], ["7", "7 dias"], ["30", "30 dias"], ["mes", "Este mês"], ["tudo", "Tudo"]].map(function (x) { return '<button class="vc-bt" data-per="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div></div>" +
      '<div class="vc-box vc-linha" style="margin-top:10px"><label class="vc-ey" style="flex:2 1 260px">Buscar<input class="vc-in2 br" data-in="audBusca" value="' + esc(S.audBusca) + '" placeholder="Pessoa, função, time, protocolo ou responsável"></label><label class="vc-ey" style="flex:1 1 160px">Operação<select class="vc-in2 br" data-sel="audOp"><option value="">Todas</option><option' + (S.audOp === "Incluiu" ? " selected" : "") + '>Incluiu</option><option' + (S.audOp === "Removeu" ? " selected" : "") + ">Removeu</option></select></label></div>" +
      '<p class="vc-sub">' + plural(l.length, "registro", "registros") + (filtrosAud() ? " · " + esc(filtrosAud()) : "") + '</p><div class="vc-tab"><table style="min-width:1050px"><thead><tr><th>Data e hora</th><th>Responsável</th><th>Operação</th><th>Pessoa</th><th>Função</th><th>Time</th><th>Protocolo</th><th>Resultado</th></tr></thead><tbody>' +
      (l.map(function (x) { return '<tr class="' + (x.ok ? "" : "rem") + '"><td style="white-space:nowrap">' + esc(x.q) + "</td><td>" + esc(x.resp) + "</td><td>" + (x.op === "Incluiu" ? marcaPend("inc").replace("Incluir", "Incluiu") : marcaPend("rem").replace("Remover", "Removeu")) + "</td><td><b>" + esc(x.u) + "</b><small>" + esc(x.email) + "</small></td><td>" + esc(x.f) + "</td><td>" + esc(x.t) + "</td><td>#" + esc(x.prot) + '</td><td style="font-weight:600;color:' + (x.ok ? "#1e6b34" : "#a8211a") + '">' + (x.ok ? "Aplicado" : "Falhou") + "<small>" + esc(x.motivo) + "</small></td></tr>"; }).join("") || '<tr><td colspan="8" class="vc-sub">' + (logs().length ? "Nenhum registro com esses filtros." : "Nenhum registro ainda.") + '</td></tr>') + "</tbody></table></div></section>";
  }
  function revisaoHtml() {
    var avisos = [];
    var vistos = {};
    S.pend.forEach(function (x) {
      if (x.op !== "rem") return;
      var k = x.p + "|" + x.t; if (vistos[k]) return; vistos[k] = 1;
      var ficam = Object.keys(S.vinc).filter(function (u) { return tem(+u, x.p, x.t) && !pendDe("rem", +u, x.p, x.t); }).length + S.pend.filter(function (y) { return y.op === "inc" && y.p === x.p && y.t === x.t; }).length;
      if (!ficam && S.idxFeito >= S.idxTotal) avisos.push("a função " + nomePos(x.p) + " (" + nomeTime(x.t) + ") vai ficar sem ninguém. Aplicativos afetados: " + (appsResumo(nomePos(x.p)) || "nenhum publicado") + ". Isso não bloqueia a gravação.");
    });
    var r = S.res, falhas = r ? r.filter(function (x) { return x && !x.ok; }).length : 0, feitos = r ? r.filter(Boolean).length : 0;
    return '<div class="vc-modal"><section class="vc-card" role="dialog" aria-label="Revisar alterações" style="max-width:900px;width:100%"><div class="vc-linha" style="justify-content:space-between"><div><div class="vc-ey">' + (r && !S.aplicando ? "Resultado" : "Revisar antes de gravar") + "</div><h2>" + (r && !S.aplicando ? (falhas ? plural(feitos - falhas, "aplicada", "aplicadas") + ", " + plural(falhas, "falhou", "falharam") : "Tudo aplicado na Zeev") : plural(S.pend.length, "alteração", "alterações") + " para aplicar") + '</h2></div><button class="vc-bt" data-a="fechar-rev" aria-label="Fechar">✕</button></div>' +
      avisos.map(function (w) { return '<div class="vc-aviso"><b>Atenção:</b> ' + esc(w) + "</div>"; }).join("") +
      '<div class="vc-tab"><table><thead><tr><th>Operação</th><th>Pessoa</th><th>Função</th><th>Time</th><th>Resultado</th></tr></thead><tbody>' + S.pend.map(function (x, i) {
        var ri = r && r[i];
        return "<tr><td>" + marcaPend(x.op) + "</td><td><b>" + esc(nomeUser(x.u)) + "</b></td><td>" + esc(nomePos(x.p)) + "</td><td>" + esc(nomeTime(x.t)) + '</td><td style="font-weight:600;color:' + (ri ? (ri.ok ? "#1e6b34" : "#a8211a") : "#6b6585") + '">' + (ri ? (ri.ok ? "Aplicado" : "Falhou") : S.aplicando ? "Aguardando…" : "Pendente") + (ri && ri.motivo ? "<small>" + esc(ri.motivo) + "</small>" : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      (!r || S.aplicando ? '<div class="vc-linha" style="align-items:flex-end"><label class="vc-ey" style="flex:1 1 260px">Protocolo da solicitação de acesso *<input class="vc-in2" data-in="protocolo" value="' + esc(S.protocolo) + '" inputmode="numeric" placeholder="Ex.: 2457"' + (S.aplicando ? " disabled" : "") + '></label><button class="vc-bt pri" data-a="aplicar"' + (!String(S.protocolo).trim() || S.aplicando || !PODE_GRAVAR ? " disabled" : "") + ">" + (S.aplicando ? "Gravando…" : "Aplicar na Zeev") + "</button></div>" +
        '<p class="vc-sub">' + (PODE_GRAVAR ? "Antes de gravar, a tela relê os vínculos de cada pessoa. O protocolo é obrigatório." : "Produção: esta versão de teste não grava. Use a homologação para testar a gravação.") + "</p>"
        : '<div class="vc-box vc-linha" style="justify-content:space-between;align-items:center"><span>Protocolo ' + esc(S.protocolo) + " · registrado na auditoria com data e hora até os segundos.</span><span class=\"vc-linha\">" + (falhas ? '<button class="vc-bt" data-a="aplicar" style="background:#F7C744;border-color:#F7C744">Tentar de novo</button>' : "") + '<button class="vc-bt" data-a="concluir">Concluir</button></span></div>') + "</section></div>";
  }
  function datalists() {
    return '<datalist id="vc-dl-pos">' + S.pos.map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join("") + '</datalist><datalist id="vc-dl-tim">' + S.times.map(function (t) { return '<option value="' + esc(t.name) + '">'; }).join("") + '</datalist><datalist id="vc-dl-user">' + S.users.map(function (u) { return '<option value="' + esc(u.name + " · " + u.email) + '">'; }).join("") + "</datalist>";
  }
  function desenhar() {
    if (!raiz) return;
    var foco = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement.getAttribute("data-in") : null, pos = foco ? document.activeElement.selectionStart : 0;
    var corpo;
    if (S.erro) corpo = '<main class="vc-main"><section class="vc-card"><h2>Não foi possível abrir</h2><p class="vc-sub">' + esc(S.erro) + "</p></section></main>";
    else if (S.perfil === "nenhum") corpo = '<main class="vc-main" style="max-width:720px"><section class="vc-card"><div style="font-size:30px">🔒</div><h2>Você não tem acesso a esta tela</h2><p class="vc-sub">A Gestão de acessos é liberada para quem está no grupo de permissões <b>' + GRUPO_ADMIN + "</b> da Zeev. Para pedir acesso, abra uma solicitação no aplicativo Alteração de Acesso a Zeev.</p></section></main>";
    else if (S.carregando) corpo = '<main class="vc-main"><section class="vc-card"><p class="vc-sub">' + esc(S.msg) + "</p></section></main>";
    else if (S.aba === "auditoria" && S.perfil === "super") corpo = '<main class="vc-main">' + auditoriaHtml() + "</main>";
    else corpo = '<main class="vc-main">' + listaHtml() + (S.aba === "pessoas" ? detalhePessoas() : detalheGrupo()) + "</main>";
    var barra = S.pend.length && !S.rev ? '<div class="vc-barra"><div><b>' + plural(S.pend.length, "alteração pendente", "alterações pendentes") + '</b><small>Nada foi gravado na Zeev ainda.</small></div><div class="vc-linha"><button class="vc-bt" data-a="descartar" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)">Descartar</button><button class="vc-bt" data-a="revisar" style="background:#F7C744;border-color:#F7C744">Revisar e aplicar</button></div></div>' : "";
    raiz.innerHTML = cabecalho() + corpo + barra + (S.rev ? revisaoHtml() : "") + menuHtml() + (S.toast ? '<div class="vc-toast" role="status">' + esc(S.toast) + "</div>" : "") + (S.carregando ? "" : datalists());
    if (foco) { var el = raiz.querySelector('[data-in="' + foco + '"]'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
  }

  // ---------------- eventos ----------------
  function idPorNome(lista, txt) { var t = sem(txt).trim(); var x = lista.find(function (i) { return sem(i.name) === t; }); return x ? x.id : null; }
  function userPorTexto(txt) { var t = sem(txt).trim(); var u = S.users.find(function (x) { return sem(x.name + " · " + x.email) === t || sem(x.email) === t || sem(x.name) === t; }); return u ? u.id : null; }
  function ligar() {
    raiz.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (S.menu && (!b || (!b.closest(".vc-menu") && b.dataset.a !== "excel" && b.dataset.a !== "pdf"))) { S.menu = null; desenhar(); if (!b) return; }
      if (!b) return;
      var d = b.dataset;
      if (d.copiar) { S.copiaQ = ""; return copiarDe(+d.copiar); }
      if (d.exp) { var fm = S.menu.fmt; S.menu = null; desenhar(); return exportar(fm, d.exp); }
      if (d.per) {
        var h = new Date(), iso = isoDia(h);
        if (d.per === "tudo") { S.audDe = S.audAte = ""; }
        else if (d.per === "hoje") { S.audDe = S.audAte = iso; }
        else if (d.per === "mes") { S.audDe = isoDia(new Date(h.getFullYear(), h.getMonth(), 1)); S.audAte = iso; }
        else { S.audDe = isoDia(new Date(h.getFullYear(), h.getMonth(), h.getDate() - (+d.per - 1))); S.audAte = iso; }
        return desenhar();
      }
      if (d.aba) { S.aba = d.aba; S.busca = ""; return desenhar(); }
      if (d.pessoa) { S.sel = +d.pessoa; S.multi = []; S.buscaF = S.copiaQ = ""; return desenhar(); }
      if (d.funcao) { S.fSel = +d.funcao; S.gOutro = ""; return desenhar(); }
      if (d.time) { S.tSel = +d.time; S.gOutro = ""; return desenhar(); }
      if (d.incluir) {
        var pt = d.incluir.split("|").map(Number), alvos = S.multi.length ? S.multi : [S.sel];
        return addPend(alvos.filter(function (u) { return !tem(u, pt[0], pt[1]); }).map(function (u) { return { op: "inc", u: u, p: pt[0], t: pt[1] }; }));
      }
      if (d.vinc) {
        var v = d.vinc.split("|"), p = +v[1], t = +v[2], al = S.multi.length ? S.multi : [S.sel];
        if (v[0] === "desf-inc") return tirarPend(function (x) { return x.op === "inc" && x.p === p && x.t === t && al.indexOf(x.u) > -1; });
        if (v[0] === "desf-rem") return tirarPend(function (x) { return x.op === "rem" && x.p === p && x.t === t && al.indexOf(x.u) > -1; });
        return addPend(al.filter(function (u) { return tem(u, p, t); }).map(function (u) { return { op: "rem", u: u, p: p, t: t }; }));
      }
      if (d.gv) {
        var g = d.gv.split("|"), uu = +g[1], pp = +g[2], tt = +g[3];
        if (g[0] === "desf-inc") return tirarPend(function (x) { return x.op === "inc" && x.u === uu && x.p === pp && x.t === tt; });
        if (g[0] === "desf-rem") return tirarPend(function (x) { return x.op === "rem" && x.u === uu && x.p === pp && x.t === tt; });
        return addPend([{ op: "rem", u: uu, p: pp, t: tt }]);
      }
      var a = d.a;
      if (a === "fechar" || a === "voltar") fechar();
      else if (a === "limpar-multi") { S.multi = []; desenhar(); }
      else if (a === "outra") {
        var pid = idPorNome(S.pos, S.outraF), tid = idPorNome(S.times, S.outraT), alv = S.multi.length ? S.multi : [S.sel];
        if (!pid || !tid) return aviso("Escolha uma função e um time da lista.");
        addPend(alv.filter(function (u) { return !tem(u, pid, tid); }).map(function (u) { return { op: "inc", u: u, p: pid, t: tid }; }));
        S.outraF = S.outraT = ""; desenhar();
      }
      else if (a === "g-incluir") {
        var ehF = S.aba === "funcoes", u = userPorTexto(S.gUser);
        var outroTxt = S.gOutro || (raiz.querySelector('[data-in="gOutro"]') || {}).value || "";
        var pid2 = ehF ? S.fSel : idPorNome(S.pos, outroTxt), tid2 = ehF ? idPorNome(S.times, outroTxt) : S.tSel;
        if (!u) return aviso("Escolha a pessoa na lista.");
        if (!pid2 || !tid2) return aviso("Escolha " + (ehF ? "o time" : "a função") + " na lista.");
        if (!S.vinc[u]) lerVinculos(u).then(desenhar).catch(function () {});
        if (tem(u, pid2, tid2)) return aviso("Essa pessoa já tem esse vínculo.");
        addPend([{ op: "inc", u: u, p: pid2, t: tid2 }]); S.gUser = ""; desenhar();
      }
      else if (a === "descartar") { S.pend = []; S.res = null; desenhar(); }
      else if (a === "revisar") { S.rev = true; desenhar(); }
      else if (a === "fechar-rev") { if (!S.aplicando) { S.rev = false; desenhar(); } }
      else if (a === "aplicar") aplicar();
      else if (a === "concluir") {
        var r = S.res || [];
        S.pend = S.pend.filter(function (x, i) { return !(r[i] && r[i].ok); });
        S.res = null; S.rev = false; if (!S.pend.length) S.protocolo = ""; desenhar();
      }
      else if (a === "excel" || a === "pdf") {
        if (S.menu && S.menu.fmt === a) { S.menu = null; return desenhar(); }
        var rc = b.getBoundingClientRect(); S.menu = { fmt: a, x: rc.right, y: rc.bottom }; desenhar();
      }
    });
    raiz.addEventListener("input", function (ev) {
      var k = ev.target.dataset.in; if (!k) return;
      S[k] = ev.target.value;
      if (k === "protocolo") { var bt = raiz.querySelector('[data-a="aplicar"]'); if (bt) bt.disabled = !String(S.protocolo).trim() || S.aplicando || !PODE_GRAVAR; return; }
      if (k === "audDe" || k === "audAte") return desenhar();
      if (k === "busca" || k === "buscaF" || k === "audBusca" || k === "copiaQ") { clearTimeout(ligar._t); ligar._t = setTimeout(desenhar, 180); }
    });
    raiz.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t.dataset.multi) { var id = +t.dataset.multi, i = S.multi.indexOf(id); if (i > -1) S.multi.splice(i, 1); else S.multi.push(id); return desenhar(); }
      if (t.dataset.sel === "audOp") { S.audOp = t.value; desenhar(); }
    });
    function copiarDe(de) {
        var alvos = S.multi.length ? S.multi : [S.sel];
        (S.vinc[de] ? Promise.resolve(S.vinc[de]) : lerVinculos(de)).then(function (vs) {
          var l = []; alvos.forEach(function (u) { vs.forEach(function (v) { if (!tem(u, v.pid, v.tid)) l.push({ op: "inc", u: u, p: v.pid, t: v.tid }); }); });
          addPend(l); aviso(plural(l.length, "inclusão pendente criada", "inclusões pendentes criadas") + " a partir de " + nomeUser(de) + ".");
        }).catch(function (e) { aviso(e.message); });
    }
  }
  function onEsc(ev) { if (ev.key === "Escape" && raiz && raiz.style.display !== "none") { if (S.menu) { S.menu = null; return desenhar(); } if (S.rev && !S.aplicando) { S.rev = false; desenhar(); } else if (!S.rev) fechar(); } }

  function estilos() {
    if (document.getElementById("vc-estilos")) return;
    var R = "#vitru-acessos";
    var css = [
      R + "{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:#F5F4F9;color:#211A38;font:14px Inter,Segoe UI,system-ui,sans-serif;padding-bottom:96px}",
      R + " *{box-sizing:border-box}",
      R + " .vc-hero{background:#211A38;color:#fff;padding:20px 28px 76px;position:relative}",
      R + " .vc-deco{position:absolute;inset:0;overflow:hidden;pointer-events:none}.vc-deco img{position:absolute;right:-80px;top:-100px;width:380px;opacity:.07}",
      R + " .vc-in{max-width:1440px;margin:0 auto;position:relative}",
      R + " .vc-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}",
      R + " .vc-marca{display:flex;gap:12px;align-items:center}.vc-marca h1{margin:0;font:600 24px 'Space Grotesk',Inter,sans-serif}",
      R + " .vc-ey{display:flex;flex-direction:column;gap:6px;font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6b6585}",
      R + " .vc-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
      R + " .vc-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600;white-space:nowrap;text-transform:none;letter-spacing:0}",
      R + " .vc-escuro{background:rgba(255,255,255,.1);color:#d9d5e8}",
      R + " .vc-voltar{display:inline-flex;align-items:center;gap:6px;height:34px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;padding:0 14px 0 10px;font:600 13px Inter,sans-serif;cursor:pointer;margin-right:6px}.vc-voltar span{font-size:17px;line-height:1}.vc-voltar:hover,.vc-voltar:focus-visible{background:#F7C744;border-color:#F7C744;color:#211A38;outline:none}",
      R + " .vc-x{width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;cursor:pointer}",
      R + " .vc-abas{display:flex;gap:6px;flex-wrap:wrap}.vc-abas button{height:38px;border-radius:999px;padding:0 16px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#fff;font:600 14px Inter,sans-serif;cursor:pointer}.vc-abas button.on{background:#F7C744;border-color:#F7C744;color:#211A38}.vc-abas span{opacity:.7;font-weight:500}",
      R + " .vc-pill{height:34px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;padding:0 14px;font:600 13px Inter,sans-serif;cursor:pointer}.vc-pill.br{background:#fff;color:#211A38;border-color:#fff}",
      R + " .vc-main{max-width:1440px;margin:-52px auto 0;padding:0 28px;display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start;position:relative}",
      R + " .vc-card{background:#fff;border-radius:18px;padding:20px;box-shadow:0 1px 0 rgba(33,26,56,.06),0 12px 32px -18px rgba(33,26,56,.25);min-width:0}",
      R + " .vc-card h2{margin:6px 0 2px;font:600 21px 'Space Grotesk',Inter,sans-serif}.vc-card h3{margin:18px 0 8px;font:600 16px 'Space Grotesk',Inter,sans-serif}",
      R + " .vc-sub{font-size:13px;color:#5d5878;margin:4px 0;line-height:1.5;text-transform:none;letter-spacing:0;font-weight:400}",
      R + " .vc-lista{flex:1 1 340px;max-width:420px;display:flex;flex-direction:column;gap:10px}.vc-det{flex:999 1 620px}",
      R + " .vc-in2{height:42px;border-radius:12px;border:1px solid #e7e4f0;background:#F5F4F9;padding:0 12px;font:14px Inter,sans-serif;color:#211A38;width:100%;text-transform:none;letter-spacing:0;font-weight:400}.vc-in2.br{background:#fff}",
      R + " .vc-itens{display:flex;flex-direction:column;gap:2px;max-height:62vh;overflow:auto}",
      R + " .vc-li{display:flex;align-items:center;gap:6px;border-radius:12px;padding-right:8px}.vc-li.on{background:#fff5d6}.vc-li:hover{background:#F5F4F9}.vc-li.on:hover{background:#fff5d6}",
      R + " .vc-li button{flex:1;min-width:0;text-align:left;border:0;background:transparent;padding:9px 10px;cursor:pointer;font:14px Inter,sans-serif;color:#211A38}.vc-li b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vc-li small{display:block;font-size:12px;color:#6b6585;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      R + " .vc-ck{display:flex;align-items:center;justify-content:center;width:34px;height:40px;cursor:pointer}.vc-ck input{width:17px;height:17px;accent-color:#211A38}",
      R + " .vc-multi{display:flex;justify-content:space-between;background:#fff5d6;color:#6b4e00;border-radius:10px;padding:8px 12px;font-weight:600;font-size:13px}.vc-multi button{border:0;background:none;color:#6b4e00;text-decoration:underline;cursor:pointer;font:600 13px Inter,sans-serif}",
      R + " .vc-linha{display:flex;flex-wrap:wrap;gap:12px}",
      R + " .vc-box{background:#F5F4F9;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px}",
      R + " .vc-box.vc-linha{flex-direction:row;flex-wrap:wrap;align-items:flex-end}",
      R + " .vc-pares{display:flex;flex-direction:column;gap:6px;max-height:260px;overflow:auto}.vc-par{display:flex;gap:10px;align-items:center;background:#fff;border-radius:12px;padding:9px 12px}.vc-par>div{flex:1;min-width:0}.vc-par small{display:block;font-size:12px;color:#6b6585;margin-top:2px}",
      R + " .vc-bt{height:36px;border-radius:10px;border:1px solid #e7e4f0;background:#fff;color:#211A38;padding:0 14px;font:600 13px Inter,sans-serif;cursor:pointer;white-space:nowrap}.vc-bt:disabled{opacity:.45;cursor:default}.vc-bt.pri{background:#211A38;color:#fff;border-color:#211A38;height:42px}",
      R + " details summary{cursor:pointer;font-weight:600;font-size:13px}",
      R + " .vc-tab{overflow-x:auto}.vc-tab table{width:100%;min-width:640px;border-collapse:collapse;font-size:13.5px}.vc-tab th{font-size:11.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#6b6585;text-align:left;padding:9px 10px;border-bottom:1px solid #e7e4f0}.vc-tab td{padding:10px;border-bottom:1px solid #efedf5;vertical-align:middle}.vc-tab small{display:block;font-size:12px;color:#6b6585;font-weight:400}",
      R + " tr.inc{background:#f4faf5}tr.rem{background:#fdf6f5}tr.rem td:first-child b,tr.rem td:nth-child(2){text-decoration:line-through}.vc-apps{font-size:13px;color:#3d3756}",
      R + " .vc-barra{position:fixed;left:0;right:0;bottom:0;z-index:2147483001;background:#211A38;color:#fff;padding:12px 28px;display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;box-shadow:0 -12px 32px -12px rgba(33,26,56,.5)}.vc-barra small{display:block;font-size:12px;color:#c9c4dc}",
      R + " .vc-modal{position:fixed;inset:0;z-index:2147483002;background:rgba(33,26,56,.55);display:flex;justify-content:center;align-items:flex-start;padding:40px 20px;overflow:auto}.vc-modal .vc-card{display:flex;flex-direction:column;gap:12px}",
      R + " .vc-aviso{background:#fde9d8;color:#8a3b0b;border-radius:12px;padding:11px 14px;font-size:13.5px;line-height:1.5}",
      R + " .vc-dica{font-size:13px;color:#6b6585;margin:2px 2px 0}",
      R + " .vc-menu{position:fixed;z-index:2147483004;width:340px;background:#fff;border-radius:14px;padding:8px;box-shadow:0 18px 44px -14px rgba(33,26,56,.45);border:1px solid #e7e4f0;display:flex;flex-direction:column;gap:2px}",
      R + " .vc-menu button{text-align:left;border:0;background:transparent;border-radius:10px;padding:9px 10px;cursor:pointer;font:14px Inter,sans-serif;color:#211A38}.vc-menu button:hover,.vc-menu button:focus-visible{background:#fff5d6;outline:none}.vc-menu b{display:block}.vc-menu small{display:block;font-size:12px;color:#6b6585;margin-top:2px}",
      R + " .vc-toast{position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:2147483003;background:#F7C744;color:#211A38;border-radius:12px;padding:12px 18px;font-weight:600;box-shadow:0 12px 32px -12px rgba(33,26,56,.5)}"
    ].join("\n");
    var st = document.createElement("style"); st.id = "vc-estilos"; st.textContent = css; document.head.appendChild(st);
    if (!document.getElementById("vc-fontes")) { var f = document.createElement("link"); f.id = "vc-fontes"; f.rel = "stylesheet"; f.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600&display=swap"; document.head.appendChild(f); }
  }

  function abrir() {
    if (location.hash !== ROTA) { history.pushState({ vcAcessos: 1 }, "", location.pathname + location.search + ROTA); empurrou = true; }
    estilos();
    if (!raiz) {
      raiz = document.createElement("div"); raiz.id = "vitru-acessos"; raiz.setAttribute("role", "dialog"); raiz.setAttribute("aria-label", "Gestão de acessos Zeev");
      document.body.appendChild(raiz); ligar(); document.addEventListener("keydown", onEsc);
      desenhar();
      carregarPerfil().then(function () { desenhar(); if (S.perfil !== "nenhum") return carregarBase(); }).catch(function (e) { S.erro = e.message; desenhar(); });
    } else { raiz.style.display = ""; desenhar(); }
    document.documentElement.style.overflow = "hidden";
  }
  var empurrou = false;   // true quando a tela pôs o #acessos no histórico (o "Voltar" do navegador também fecha)
  function confirmaSaida() { return !S.pend.length || confirm("Há " + plural(S.pend.length, "alteração pendente", "alterações pendentes") + " que não foram gravadas. Sair mesmo assim? (elas continuam aqui se você abrir de novo)"); }
  function esconder() { if (raiz) raiz.style.display = "none"; document.documentElement.style.overflow = ""; S.menu = null; }
  function aberta() { return raiz && raiz.style.display !== "none"; }
  function fechar() {
    if (!confirmaSaida()) return;
    esconder();
    if (location.hash === ROTA) {
      if (empurrou) { empurrou = false; S.saindo = true; history.back(); }   // volta para a tela de onde veio
      else history.replaceState(null, "", location.pathname + location.search);
    }
  }
  // ---------------- entrada pela Zeev ----------------
  // Perfil guardado por 30 min na sessão do navegador, para não consultar a API a cada página.
  async function perfilRapido() {
    var k = CH + "perfil";
    try { var c = JSON.parse(sessionStorage.getItem(k) || "null"); if (c && Date.now() - c.em < 30 * 60000) return c.p; } catch (e) {}
    var tk = await api("GET", "/api/2/tokens"), eu = await api("GET", "/api/2/users/" + tk.userId);
    var admin = (eu.groups || []).some(function (g) { return sem(g.name) === sem(GRUPO_ADMIN); });
    var p = eu.isSuperAdmin ? "super" : admin ? "admin" : "nenhum";
    try { sessionStorage.setItem(k, JSON.stringify({ em: Date.now(), p: p })); } catch (e) {}
    return p;
  }
  // Item "Gestão de acessos" no menu Acesso, logo depois de "Times" (só para administradores).
  function itemMenu() {
    if (document.getElementById("vc-menu-item")) return true;
    var links = [].slice.call(document.querySelectorAll("a[href]"));
    var fun = links.filter(function (a) { return /\/manage\/positions/i.test(a.getAttribute("href") + " " + (a.getAttribute("data-iframe-url") || "")); })[0];
    if (!fun) return false;
    var menu = fun.closest("ul") || fun.parentNode.parentNode;
    var ref = [].slice.call(menu.querySelectorAll("a[href]")).filter(function (a) { return sem(a.textContent).trim() === "times"; })[0] || fun;
    if (!ref) return false;
    var novo = ref.cloneNode(true);
    novo.id = "vc-menu-item"; novo.setAttribute("href", ROTA); novo.removeAttribute("target");
    [].slice.call(novo.attributes).forEach(function (at) { if (/^data-/.test(at.name)) novo.removeAttribute(at.name); });
    novo.setAttribute("title", "Gestão de acessos");
    [].slice.call(novo.querySelectorAll("*")).forEach(function (n) { if (n.children.length === 0 && n.textContent.trim()) n.textContent = ""; });
    var alvo = [].slice.call(novo.querySelectorAll("*")).filter(function (n) { return !n.children.length; })[0];
    if (alvo) alvo.textContent = "Gestão de acessos"; else novo.textContent = "Gestão de acessos";
    novo.classList.remove("active"); novo.removeAttribute("aria-current");
    novo.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopImmediatePropagation(); abrir(); }, true);
    var li = ref.closest("li");
    if (li && li.parentNode) { var li2 = li.cloneNode(false); li2.classList.remove("active"); li2.appendChild(novo); li.parentNode.insertBefore(li2, li.nextSibling); }
    else ref.parentNode.insertBefore(novo, ref.nextSibling);
    return true;
  }
  function vigiarMenu() {
    if (itemMenu()) return;
    var n = 0, t = setInterval(function () { if (itemMenu() || ++n > 40) clearInterval(t); }, 500); // a Zeev desenha o menu depois
  }
  window.VitruAcessos = { abrir: abrir, fechar: fechar, estado: S, versao: "0.7" };
  window.addEventListener("hashchange", function () {
    if (location.hash === ROTA) return abrir();
    if (S.saindo) { S.saindo = false; return; }
    if (aberta()) {                                  // "Voltar" do navegador com a tela aberta
      if (!confirmaSaida()) { history.pushState({ vcAcessos: 1 }, "", location.pathname + location.search + ROTA); empurrou = true; return; }
      empurrou = false; esconder();
    }
  });
  if (location.hash === ROTA) abrir();
  perfilRapido().then(function (p) { if (p !== "nenhum") vigiarMenu(); }).catch(function () {});
})();
