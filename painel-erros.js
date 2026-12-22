// Central de erros Zeev (v0.3 - teste em homologação)
// v0.3: o painel rola por dentro (a área da Zeev tem altura fixa e cortava a parte de baixo).
// v0.2: espera a lista de logs ser desenhada pela Zeev antes de ler (na v0.1 lia cedo demais e não achava os arquivos).
// Automação de Processos Vitru
// Substitui a lista da tela "Logs de erro" (/manage/errorlog) por um painel com erros agrupados,
// explicação em português, gráficos de monitoramento, filtros e relatório em Excel e PDF.
// O botão "Lista clássica" volta para a tela original da Zeev a qualquer momento.
// Carregar no Código customizado:
//   <script src="https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/painel-erros.js?v=3" defer></script>
//
// SEGURANÇA: este arquivo é público (GitHub Pages). Nunca coloque token aqui.
// Tudo roda com a sessão de quem está logado: só quem já abre a tela de logs da Zeev vê o painel.
//
// DE ONDE VÊM OS DADOS (somente leitura)
// - A lista de arquivos é lida da própria tela da Zeev (/manage/errorlog?embed=1), aberta escondida.
//   Para mudar de página, o painel chama a mesma função do link "Próxima" da tela (tbl.setPage).
// - O conteúdo de cada arquivo vem do mesmo endereço do botão "Visualizar" (que entrega PDF) e é lido
//   com o pdf.js (cdn.jsdelivr.net). Arquivos fechados ficam guardados neste navegador; o Error.txt,
//   que ainda recebe erros, é lido de novo a cada atualização.
// - O campo "Request" do log (corpo da requisição, que pode ter dados sensíveis) não é lido nem guardado.
// - Nomes dos usuários: GET /api/2/users/{id}?$select=name (API oficial).
// - A explicação em português vem de regras por tipo de erro e rota (função classificar). É automática:
//   o detalhe técnico fica sempre disponível para confirmar.
(function () {
  "use strict";
  if (window.top !== window) return;
  if (window.VitruErros) return;

  var VERSAO = "0.3";
  var HML = /hml/i.test(location.host);
  var AMB = HML ? "Homologação" : "Produção";
  var CH = "vitru-erros:" + location.host + ":";
  var AST = "https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/vitru-asterisco.png";
  var XLSX_CDN = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
  var PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
  var PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  var MAX_DIAS = 90;

  var CAT = {
    arq: { rot: "Arquivos e anexos", cor: "#211A38", fundo: "#e9e7f0", txt: "#211A38" },
    int: { rot: "Integração", cor: "#E07B39", fundo: "#fde9d8", txt: "#8a3b0b" },
    db: { rot: "Banco de dados", cor: "#7a7590", fundo: "#efedf5", txt: "#3d3756" },
    acesso: { rot: "Acesso e sessão", cor: "#C0392B", fundo: "#fde3e1", txt: "#a8211a" },
    form: { rot: "Formulário e dados", cor: "#2E8B57", fundo: "#e3f2e7", txt: "#1e6b34" },
    model: { rot: "Modelagem (Designer)", cor: "#F7C744", fundo: "#fff5d6", txt: "#6b4e00" },
    sist: { rot: "Outros", cor: "#b9b6c6", fundo: "#F5F4F9", txt: "#3d3756" }
  };
  var ORDEM_CAT = ["arq", "int", "db", "acesso", "form", "model", "sist"];

  var S = {
    aberto: false, classica: false, per: "7", de: "", ate: "", busca: "", cat: "", sel: null, tec: false,
    carregando: false, prog: "", progPct: 0, erro: "", aviso: "", entradas: [], urls: {}, lidos: 0, atualizado: null,
    usuarios: {}, menu: null, toast: ""
  };
  var raiz = null, alvoIframe = null, hostEl = null;

  // ---------------- utilitários ----------------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sem(x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function plural(n, a, b) { return n.toLocaleString("pt-BR") + " " + (n === 1 ? a : b); }
  function dois(n) { return (n < 10 ? "0" : "") + n; }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function fmtData(t) { var d = new Date(t); return dois(d.getDate()) + "/" + dois(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function fmtHora(t) { var d = new Date(t); return dois(d.getHours()) + ":" + dois(d.getMinutes()); }
  function fmtCompleto(t) { var d = new Date(t); return fmtData(t) + " " + fmtHora(t) + ":" + dois(d.getSeconds()); }
  function rotQuando(t) {
    var h = new Date(); h.setHours(0, 0, 0, 0);
    if (t >= h.getTime()) return "Hoje, " + fmtHora(t);
    if (t >= h.getTime() - 86400000) return "Ontem, " + fmtHora(t);
    return fmtData(t) + " " + fmtHora(t);
  }
  function isoDia(d) { return d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate()); }
  function diaIni(iso) { var p = iso.split("-"); return new Date(+p[0], p[1] - 1, +p[2]).getTime(); }
  function aviso(t) { S.toast = t; desenhar(); clearTimeout(aviso._t); aviso._t = setTimeout(function () { S.toast = ""; desenhar(); }, 4500); }
  function carregarScript(src, teste) {
    if (teste()) return Promise.resolve();
    return new Promise(function (ok, ko) { var s = document.createElement("script"); s.src = src; s.onload = function () { ok(); }; s.onerror = function () { ko(new Error("Não consegui carregar " + src.split("/")[4] + ". O navegador ou a rede bloqueou o cdn.jsdelivr.net.")); }; document.head.appendChild(s); });
  }
  function lerCache(k, padrao) { try { var v = localStorage.getItem(CH + k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } }
  function gravarCache(k, v) {
    try { localStorage.setItem(CH + k, JSON.stringify(v)); return true; }
    catch (e) { limparArquivosAntigos(); try { localStorage.setItem(CH + k, JSON.stringify(v)); return true; } catch (e2) { return false; } }
  }
  function limparArquivosAntigos() {
    var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(CH + "arq:") === 0) ks.push(k); }
    ks.sort().slice(0, Math.ceil(ks.length / 3)).forEach(function (k) { localStorage.removeItem(k); });
  }

  // ---------------- período ----------------
  function periodo() {
    var h = new Date(), ini, fim = Date.now() + 60000;
    if (S.per === "hoje") { h.setHours(0, 0, 0, 0); ini = h.getTime(); }
    else if (S.per === "custom" && S.de) { ini = diaIni(S.de); fim = S.ate ? diaIni(S.ate) + 86400000 : fim; }
    else { var n = S.per === "30" ? 30 : 7; h.setHours(0, 0, 0, 0); ini = h.getTime() - (n - 1) * 86400000; }
    if (fim - ini > MAX_DIAS * 86400000) ini = fim - MAX_DIAS * 86400000;
    return { ini: ini, fim: fim };
  }
  function rotPeriodo() {
    if (S.per === "hoje") return "Hoje";
    if (S.per === "custom" && S.de) return fmtData(diaIni(S.de)) + " a " + (S.ate ? fmtData(diaIni(S.ate)) : "hoje");
    return "Últimos " + (S.per === "30" ? 30 : 7) + " dias";
  }

  // ---------------- lista de arquivos (tela da própria Zeev, escondida) ----------------
  var iframeLista = null;
  // Espera a tela escondida terminar de carregar: a marca some quando a página é trocada,
  // e a lista precisa estar desenhada (a Zeev preenche a tabela depois do evento load).
  async function esperarLista() {
    for (var i = 0; i < 100; i++) {
      await espera(300);
      var w = null, d = null;
      try { w = iframeLista.contentWindow; d = iframeLista.contentDocument; } catch (e) {}
      if (!w || !d || w.__veMarca || d.readyState !== "complete" || !/errorlog/i.test(d.location.pathname)) continue;
      if (d.querySelector('[onclick*="getPreview"]')) { await espera(200); return; }
      if (i > 20 && d.body && /log/i.test(d.title)) return;
    }
    throw new Error("A tela de logs da Zeev não respondeu a tempo.");
  }
  function marcar() { try { iframeLista.contentWindow.__veMarca = 1; } catch (e) {} }
  async function abrirIframe(url) {
    if (!iframeLista) {
      iframeLista = document.createElement("iframe");
      iframeLista.setAttribute("aria-hidden", "true"); iframeLista.tabIndex = -1;
      iframeLista.style.cssText = "position:absolute;width:1px;height:1px;left:-9999px;top:0;border:0;visibility:hidden";
      document.body.appendChild(iframeLista);
    }
    marcar();
    iframeLista.src = url;
    await esperarLista();
  }
  // A troca de página da Zeev é feita sem recarregar a tela (só a tabela muda),
  // então espera a lista de arquivos ficar diferente da anterior.
  async function irPagina(p) {
    var w = iframeLista.contentWindow, antes = lerLinhas().map(function (f) { return f.nome; }).join("|");
    try { w.eval("tbl.setPage(" + (+p) + ")"); }
    catch (e) {
      try { var sc = w.document.createElement("script"); sc.textContent = "tbl.setPage(" + (+p) + ")"; w.document.body.appendChild(sc); }
      catch (e2) { throw new Error("Não consegui mudar de página na lista de logs da Zeev."); }
    }
    for (var i = 0; i < 100; i++) {
      await espera(300);
      var agora = lerLinhas().map(function (f) { return f.nome; }).join("|");
      if (agora && agora !== antes) { await espera(150); return; }
    }
    throw new Error("A lista de logs da Zeev não mudou de página a tempo.");
  }
  function lerLinhas() {
    var d = iframeLista.contentDocument, out = [];
    if (!d) return out;
    Array.prototype.forEach.call(d.querySelectorAll('[onclick*="getPreview"]'), function (a) {
      var m = String(a.getAttribute("onclick")).match(/getPreview\(\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/);
      if (!m) return;
      var nome = m[2], ts = null, mm = nome.match(/(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
      if (mm) ts = new Date(+mm[1], mm[2] - 1, +mm[3], +mm[4], +mm[5], +mm[6]).getTime();
      out.push({ nome: nome, url: m[1].replace(/([^:])\/\//g, "$1/"), ts: ts, atual: !mm });
    });
    return out;
  }
  function totalPaginas() {
    var d = iframeLista.contentDocument, max = 1;
    Array.prototype.forEach.call(d.querySelectorAll('a[href*="setPage"]'), function (a) { var m = String(a.getAttribute("href")).match(/setPage\((\d+)\)/); if (m) max = Math.max(max, +m[1]); });
    return max;
  }
  async function listarArquivos(ini) {
    await abrirIframe("/manage/errorlog?embed=1");
    if (!iframeLista.contentDocument || !iframeLista.contentDocument.querySelector('[onclick*="getPreview"]')) {
      throw new Error("Não encontrei a lista de arquivos na tela de logs. Verifique se você tem acesso a Logs de erro.");
    }
    var total = totalPaginas(), atual = 1, primeira = lerLinhas(), out = primeira.filter(function (f) { return f.atual; });
    for (var p = total; p >= 1; p--) {
      S.prog = "Lendo a lista de arquivos… página " + (total - p + 1); desenhar();
      var linhas;
      if (p === 1) linhas = primeira;
      else { await irPagina(p); atual = p; linhas = lerLinhas(); }
      var fechados = linhas.filter(function (f) { return !f.atual; });
      fechados.forEach(function (f) { if (f.ts >= ini) out.push(f); });
      if (fechados.some(function (f) { return f.ts < ini; })) break;
    }
    return out;
  }

  // ---------------- leitura e interpretação do log ----------------
  var ROTULOS = ["Begin Log", "LogCode", "Version", "Raw URL", "Error in Path", "Exception Type", "Error Message", "Error Source", "Error Target Site", "Error Stack Trace", "Client Info", "CodSystem", "User", "User-agent"];
  async function textoDoPdf(url) {
    await carregarScript(PDFJS, function () { return !!window.pdfjsLib; });
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    var r = await fetch(url, { credentials: "same-origin" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    var doc = await window.pdfjsLib.getDocument({ data: await r.arrayBuffer() }).promise, txt = "";
    for (var p = 1; p <= doc.numPages; p++) {
      var c = await (await doc.getPage(p)).getTextContent(), y = null;
      c.items.forEach(function (it) { if (y !== null && Math.abs(it.transform[5] - y) > 2) txt += "\n"; txt += it.str; y = it.transform[5]; });
      txt += "\n";
    }
    return txt;
  }
  function interpretar(txt, arquivo) {
    var out = [];
    txt.split(/(?=Begin Log:)/).forEach(function (b) {
      if (b.indexOf("Begin Log:") !== 0) return;
      var corte = b.search(/\nRequest:/); if (corte > 0) b = b.slice(0, corte);
      var pos = [];
      ROTULOS.forEach(function (r) { var m = new RegExp("(^|\\n)" + r.replace(/ /g, " ") + ":").exec(b); if (m) pos.push({ r: r, i: m.index + m[0].length, ini: m.index }); });
      pos.sort(function (a, c) { return a.i - c.i; });
      var v = {};
      pos.forEach(function (p, k) { v[p.r] = b.slice(p.i, k + 1 < pos.length ? pos[k + 1].ini : b.length).trim(); });
      var mq = String(v["Begin Log"] || "").match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})/);
      if (!mq) return;
      var linhas = String(v["Error Stack Trace"] || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean), pilha = [];
      linhas.forEach(function (l) { if (/^(at |---)/.test(l) || !pilha.length) pilha.push(l); else pilha[pilha.length - 1] += " " + l; });
      var orq = pilha.filter(function (l) { return /Orquestra\./.test(l); })[0] || "";
      out.push({
        t: new Date(+mq[3], mq[2] - 1, +mq[1], +mq[4], +mq[5], +mq[6]).getTime(),
        cod: (v.LogCode || "").split("\n")[0].trim(),
        ver: (v.Version || "").split("\n")[0].trim().split(" ")[0],
        url: (v["Raw URL"] || "").replace(/\s+/g, ""),
        path: (v["Error in Path"] || "").replace(/\s+/g, ""),
        tipo: (v["Exception Type"] || "").replace(/\s+/g, " ").trim(),
        msg: (v["Error Message"] || "").replace(/\s+/g, " ").trim().slice(0, 700),
        origem: (v["Error Source"] || "").replace(/\s+/g, " ").trim(),
        alvo: (v["Error Target Site"] || "").replace(/\s+/g, " ").trim().slice(0, 200),
        pilha: pilha.slice(0, 18).map(function (l) { return l.slice(0, 220); }),
        orq: orq.replace(/^at /, "").slice(0, 220),
        user: ((v.User || "").match(/\d+/) || [""])[0],
        sis: ((v.CodSystem || "").match(/\d+/) || [""])[0],
        arq: arquivo
      });
    });
    return out;
  }
  function normRota(p) { return String(p || "").toLowerCase().split("?")[0].replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/g, "{id}").replace(/\d+/g, "{n}"); }
  function assinatura(e) { return [e.tipo, normRota(e.path), (e.orq || e.alvo).replace(/\(.*$/, "")].join("|"); }

  // Explicação automática por regra. Ordem importa: a primeira que casar vale.
  function classificar(e) {
    var tudo = e.tipo + " " + e.msg + " " + e.path, curto = (e.tipo.split(".").pop() || "Erro");
    var R = [
      [/base-?64/i.test(e.msg) || (/FormatException/.test(e.tipo) && /file|upload|document|anexo/i.test(e.path)), "arq", "Arquivo enviado com conteúdo inválido",
        "A Zeev recebeu um arquivo num formato que não conseguiu ler e recusou o envio. Quem anexou provavelmente viu uma falha.",
        "Arquivo corrompido ou incompleto, comum quando um script ou integração monta o anexo em Base64, ou arquivo com extensão não permitida no campo.",
        ["Veja nas ocorrências quem enviou e quando, e pergunte em qual solicitação.", "Se o anexo vem de script ou integração, confira se o Base64 vai sem o prefixo \"data:...;base64,\" e sem quebras de linha.", "Confira as extensões e o tamanho permitidos no campo de arquivo."]],
      [/flowfile|upload|document|\/file/i.test(e.path), "arq", "Falha ao tratar arquivo ou anexo",
        "Deu erro ao salvar, abrir ou validar um arquivo.", "Arquivo grande demais, extensão bloqueada ou arquivo removido.",
        ["Veja quem estava usando e em qual tela.", "Confira as regras do campo de arquivo.", "Tente reproduzir em homologação com o mesmo arquivo."]],
      [/\/designer\//i.test(e.path) && /root element is missing/i.test(e.msg), "model", "Configuração salva vazia no Designer",
        "Ao salvar uma configuração no Designer, a Zeev recebeu um conteúdo vazio e não conseguiu ler.", "Tela do Designer fechada ou sessão expirada no meio do salvamento, ou dois salvamentos ao mesmo tempo.",
        ["Veja quem estava modelando e confirme se a alteração foi gravada.", "Se não foi, refaça a alteração e salve de novo.", "Se repetir com a mesma pessoa, abra chamado no suporte Zeev com o código do erro."]],
      [/\/designer\//i.test(e.path), "model", "Falha ao salvar ou abrir no Designer",
        "Deu erro numa tela de modelagem de processo.", "Configuração inválida, sessão expirada ou falha do produto.",
        ["Confira com quem estava modelando se a alteração ficou gravada.", "Se repetir, abra chamado no suporte Zeev com o código do erro."]],
      [/SqlException|Execution Timeout|deadlock/i.test(tudo), "db", "Banco de dados demorou ou recusou a operação",
        "Uma consulta ou gravação passou do tempo limite ou foi bloqueada por outra.", "Relatório ou consulta pesada (período longo, muitos campos) ou muitas operações ao mesmo tempo.",
        ["Veja a rota: se for relatório, reduza período e campos.", "Se repetir fora de horário de pico, abra chamado no suporte Zeev."]],
      [/TaskCanceled|TimeoutException|WebException|HttpRequestException|SocketException|operation has timed out|integration|webhook/i.test(tudo), "int", "Integração não respondeu ou falhou",
        "Uma chamada a outro sistema demorou além do limite ou voltou com erro. A etapa pode ter parado ou seguido sem os dados.", "Sistema de destino lento ou fora do ar, endereço ou credencial errados, ou consulta com dados demais.",
        ["Descubra qual integração estava rodando no horário.", "Teste a mesma chamada fora da Zeev (Postman) para ver tempo e resposta.", "Se for volume, filtre a consulta na origem."]],
      [/Unauthorized|Access is denied|AntiForgery|anti-forgery|Forbidden|\b401\b|\b403\b|session/i.test(tudo), "acesso", "Acesso negado ou sessão inválida",
        "Alguém tentou abrir ou enviar algo sem permissão ou com a sessão vencida.", "Permissão ausente, link aberto por quem não participa, ou página aberta há muito tempo.",
        ["Veja quem e qual rota.", "Se a pessoa deveria ter acesso, ajuste pela Gestão de acessos.", "Se for sessão vencida, oriente a recarregar a página antes de enviar."]],
      [/potentially dangerous Request/i.test(e.msg), "form", "Texto com caracteres bloqueados pela segurança",
        "A Zeev barrou um envio porque o texto tinha caracteres que parecem código (como < e >).", "Campo de texto com HTML colado ou símbolos especiais.",
        ["Veja quem enviou e em qual tela.", "Oriente a pessoa a colar o texto sem formatação.", "Se o campo precisa aceitar esses caracteres, avalie com o suporte Zeev."]],
      [/NullReference/i.test(e.tipo), "form", "Valor esperado não encontrado",
        "Uma rotina tentou usar um dado que não existia (campo vazio, registro apagado ou tarefa já encerrada).", "Script ou regra lendo campo oculto ou vazio, ou ação em solicitação já movida.",
        ["Veja a rota e o horário para achar a solicitação.", "Revise scripts e regras da etapa que leem campos opcionais.", "Teste a etapa em homologação com o campo vazio."]],
      [/ThreadAbort/i.test(e.tipo), "sist", "Requisição interrompida",
        "A Zeev interrompeu uma requisição no meio, normalmente por redirecionamento ou tempo esgotado.", "Na maioria das vezes não afeta o usuário.",
        ["Só investigue se aparecer em volume ou junto de reclamação de usuário."]],
      [/ArgumentException|InvalidCast|FormatException|JsonReader|JsonSerialization|InvalidOperation/i.test(e.tipo), "form", "Dado em formato inesperado",
        "Um valor chegou num formato que a Zeev não aceitou (data, número, JSON ou lista).", "Campo preenchido fora do padrão, script que monta valor errado ou integração que mudou o formato.",
        ["Veja a rota e quem enviou.", "Compare o valor esperado pelo campo com o que o script ou a integração envia."]]
    ];
    for (var i = 0; i < R.length; i++) if (R[i][0]) return { cat: R[i][1], titulo: R[i][2], oque: R[i][3], causa: R[i][4], passos: R[i][5] };
    return { cat: "sist", titulo: "Erro não classificado: " + curto, oque: "A Zeev registrou um erro que ainda não tem explicação cadastrada no painel.", causa: "Veja a mensagem original e o primeiro ponto do código no detalhe técnico.", passos: ["Leia a mensagem original no detalhe técnico.", "Se afetar usuários, abra chamado no suporte Zeev com o código do erro."] };
  }

  // ---------------- carga ----------------
  async function carregar(forcar) {
    if (S.carregando) return;
    S.carregando = true; S.erro = ""; S.aviso = ""; S.progPct = 0; S.prog = "Lendo a lista de arquivos…"; desenhar();
    try {
      var per = periodo(), arquivos = await listarArquivos(per.ini), entradas = [], falhas = [];
      S.urls = {}; arquivos.forEach(function (f) { S.urls[f.nome] = f.url; });
      var feitos = 0, fila = arquivos.slice();
      async function trabalhador() {
        while (fila.length) {
          var f = fila.shift(), cache = !f.atual && !forcar ? lerCache("arq:" + f.nome, null) : null, lista;
          try {
            if (cache) lista = cache;
            else { lista = interpretar(await textoDoPdf(f.url), f.nome); if (!f.atual) gravarCache("arq:" + f.nome, lista); }
            entradas = entradas.concat(lista);
          } catch (e) { falhas.push(f.nome + " (" + e.message + ")"); }
          feitos++; S.progPct = Math.round(feitos / arquivos.length * 100);
          S.prog = "Lendo arquivos de log… " + feitos + " de " + arquivos.length; desenhar();
        }
      }
      await Promise.all([trabalhador(), trabalhador(), trabalhador()]);
      var vistos = {};
      S.entradas = entradas.filter(function (e) { var k = e.cod + "|" + e.t; if (vistos[k]) return false; vistos[k] = 1; return true; })
        .map(function (e) { e.sig = assinatura(e); e.c = classificar(e); return e; })
        .sort(function (a, b) { return b.t - a.t; });
      S.lidos = arquivos.length; S.atualizado = Date.now();
      if (falhas.length) S.aviso = plural(falhas.length, "arquivo não pôde ser lido", "arquivos não puderam ser lidos") + ": " + falhas.slice(0, 3).join("; ") + (falhas.length > 3 ? "…" : "");
      S.carregando = false; desenhar();
      nomesUsuarios();
    } catch (e) { S.carregando = false; S.erro = e.message; desenhar(); }
  }
  async function nomesUsuarios() {
    S.usuarios = Object.assign(lerCache("usuarios", {}), S.usuarios);
    var ids = [], vis = {};
    S.entradas.forEach(function (e) { if (e.user && !S.usuarios[e.user] && !vis[e.user]) { vis[e.user] = 1; ids.push(e.user); } });
    for (var i = 0; i < Math.min(ids.length, 80); i++) {
      try {
        var r = await fetch("/api/2/users/" + ids[i] + "?$select=name", { credentials: "same-origin", headers: { Accept: "application/json" } });
        if (r.ok) { var j = await r.json(); if (j && j.name) S.usuarios[ids[i]] = j.name; }
      } catch (e) {}
      if (i % 8 === 7) desenhar();
    }
    gravarCache("usuarios", S.usuarios); desenhar();
  }
  function nomeUser(id) { return id ? (S.usuarios[id] || "Usuário " + id) : "—"; }

  // ---------------- filtros e agrupamento ----------------
  function filtradas(semCat) {
    var p = periodo(), q = sem(S.busca).trim();
    return S.entradas.filter(function (e) {
      if (e.t < p.ini || e.t >= p.fim) return false;
      if (!semCat && S.cat && e.c.cat !== S.cat) return false;
      if (!q) return true;
      return sem([e.cod, e.c.titulo, e.tipo, e.msg, e.path, nomeUser(e.user), e.arq].join(" ")).indexOf(q) > -1;
    });
  }
  function agrupar(lista) {
    var m = {};
    lista.forEach(function (e) {
      var g = m[e.sig] || (m[e.sig] = { sig: e.sig, c: e.c, tipo: e.tipo, path: e.path, msg: e.msg, origem: e.origem, alvo: e.alvo, orq: e.orq, pilha: e.pilha, ver: e.ver, n: 0, prim: e.t, ult: e.t, users: {}, ocorr: [] });
      g.n++; g.prim = Math.min(g.prim, e.t); if (e.t >= g.ult) { g.ult = e.t; g.ver = e.ver; }
      if (e.user) g.users[e.user] = (g.users[e.user] || 0) + 1;
      g.ocorr.push(e);
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.n - a.n || b.ult - a.ult; });
  }

  // ---------------- gráficos (SVG) ----------------
  function graficoDias(lista, larg) {
    var p = periodo(), porHora = S.per === "hoje", W = larg || 640, H = 200, b = [], passo = porHora ? 3600000 : 86400000;
    var ini = p.ini, n = porHora ? 24 : Math.max(1, Math.ceil((Math.min(p.fim, Date.now()) - ini) / passo));
    for (var i = 0; i < n; i++) b.push({ t: ini + i * passo, c: {} });
    lista.forEach(function (e) { var k = Math.floor((e.t - ini) / passo); if (k >= 0 && k < n) b[k].c[e.c.cat] = (b[k].c[e.c.cat] || 0) + 1; });
    var max = 1; b.forEach(function (x) { var s = 0; for (var k in x.c) s += x.c[k]; x.s = s; max = Math.max(max, s); });
    var esq = 34, base = H - 24, gw = (W - esq - 6) / n, bw = Math.max(2, Math.min(36, gw * 0.7)), svg = "";
    (max < 4 ? [0, 1] : [0, 0.5, 1]).forEach(function (f) { var y = base - f * (base - 10); svg += '<line x1="' + esq + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#efedf5"/><text x="' + (esq - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#6b6585">' + Math.round(max * f) + "</text>"; });
    var cada = Math.ceil(n / (porHora ? 8 : 10));
    b.forEach(function (x, i) {
      var cx = esq + gw * i + (gw - bw) / 2, y = base;
      ORDEM_CAT.forEach(function (k) { var v = x.c[k] || 0; if (!v) return; var h = v / max * (base - 10); y -= h; svg += '<rect x="' + cx.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="' + CAT[k].cor + '"><title>' + esc((porHora ? fmtHora(x.t) : fmtData(x.t)) + " · " + CAT[k].rot + ": " + v) + "</title></rect>"; });
      if (i % cada === 0) svg += '<text x="' + (cx + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#6b6585">' + (porHora ? dois(new Date(x.t).getHours()) + "h" : fmtData(x.t).slice(0, 5)) + "</text>";
    });
    return '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Ocorrências por ' + (porHora ? "hora" : "dia") + '" style="display:block">' + svg + "</svg>";
  }
  function barrasH(itens, cor, clicavel) {
    var max = 1; itens.forEach(function (x) { max = Math.max(max, x.n); });
    return itens.map(function (x) {
      var dentro = '<span class="ve-bh-rot">' + esc(x.rot) + '</span><span class="ve-bh-tr"><span style="width:' + Math.max(3, Math.round(x.n / max * 100)) + "%;background:" + (x.cor || cor) + '"></span></span><b>' + x.n + "</b>";
      return clicavel ? '<button class="ve-bh' + (x.on ? " on" : "") + '" data-cat="' + x.k + '" aria-pressed="' + !!x.on + '">' + dentro + "</button>" : '<div class="ve-bh">' + dentro + "</div>";
    }).join("") || '<p class="ve-sub">Sem dados no período.</p>';
  }

  // ---------------- relatórios ----------------
  function filtrosTxt() {
    var f = ["Período: " + rotPeriodo()];
    if (S.cat) f.push("Categoria: " + CAT[S.cat].rot);
    if (S.busca.trim()) f.push('Busca: "' + S.busca.trim() + '"');
    return f.join(" · ");
  }
  function montarRelatorio(escopo) {
    var lista = filtradas(), grupos = agrupar(lista), r = { titulo: "Central de erros Zeev", filtro: filtrosTxt(), lista: lista, grupos: grupos, grupo: null };
    if (escopo === "sel") {
      var g = grupos.filter(function (x) { return x.sig === S.sel; })[0];
      if (g) { r.titulo = g.c.titulo; r.grupo = g; r.lista = g.ocorr; r.grupos = [g]; }
    }
    return r;
  }
  function linhaOcorr(e) { return [fmtCompleto(e.t), e.cod, CAT[e.c.cat].rot, e.c.titulo, e.tipo, e.msg, e.path, nomeUser(e.user), e.ver, e.arq]; }
  function exportar(fmt, escopo) {
    var r = montarRelatorio(escopo);
    if (!r.lista.length) return aviso("Nada para exportar com os filtros atuais.");
    if (fmt === "excel") {
      carregarScript(XLSX_CDN, function () { return !!window.XLSX; }).then(function () {
        var X = window.XLSX, wb = X.utils.book_new();
        function aba(nome, linhas) { var ws = X.utils.aoa_to_sheet(linhas); ws["!cols"] = linhas[0].map(function (_, c) { var m = 10; linhas.forEach(function (l) { m = Math.max(m, String(l[c] == null ? "" : l[c]).length); }); return { wch: Math.min(m + 2, 70) }; }); if (linhas.length > 1) ws["!autofilter"] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: linhas.length - 1, c: linhas[0].length - 1 } }) }; X.utils.book_append_sheet(wb, ws, nome); }
        aba("Sobre", [["Central de erros Zeev"], [r.titulo], ["Filtros", r.filtro], ["Ambiente", AMB], ["Gerado em", fmtCompleto(Date.now())], ["Ocorrências", r.lista.length], ["Problemas", r.grupos.length], ["Observação", "Explicações automáticas por regra; confirme no detalhe técnico."]]);
        aba("Problemas", [["Problema", "Categoria", "Ocorrências", "Primeira", "Última", "Usuários afetados", "Tipo do erro", "Rota", "Mensagem", "O que aconteceu", "Causa provável", "O que fazer"]].concat(r.grupos.map(function (g) { return [g.c.titulo, CAT[g.c.cat].rot, g.n, fmtCompleto(g.prim), fmtCompleto(g.ult), Object.keys(g.users).map(nomeUser).join(", "), g.tipo, g.path, g.msg, g.c.oque, g.c.causa, g.c.passos.join(" | ")]; })));
        aba("Ocorrências", [["Data e hora", "Código do erro", "Categoria", "Problema", "Tipo do erro", "Mensagem", "Rota", "Usuário", "Versão", "Arquivo"]].concat(r.lista.map(linhaOcorr)));
        var dias = {}; r.lista.forEach(function (e) { var k = fmtData(e.t); dias[k] = dias[k] || {}; dias[k][e.c.cat] = (dias[k][e.c.cat] || 0) + 1; });
        aba("Por dia", [["Dia"].concat(ORDEM_CAT.map(function (k) { return CAT[k].rot; })).concat(["Total"])].concat(Object.keys(dias).sort(function (a, b) { return a.split("/").reverse().join("") < b.split("/").reverse().join("") ? -1 : 1; }).map(function (d) { var t = 0; return [d].concat(ORDEM_CAT.map(function (k) { t += dias[d][k] || 0; return dias[d][k] || 0; })).concat([t]); })));
        X.writeFile(wb, "erros-zeev-" + sem(r.titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) + "-" + isoDia(new Date()) + ".xlsx");
      }).catch(function (e) { aviso(e.message); });
      return;
    }
    var w = window.open("", "_blank");
    if (!w) return aviso("O navegador bloqueou a janela do relatório. Libere pop-ups para a Zeev.");
    var porCat = ORDEM_CAT.map(function (k) { return { k: k, rot: CAT[k].rot, cor: CAT[k].cor, n: r.lista.filter(function (e) { return e.c.cat === k; }).length }; }).filter(function (x) { return x.n; });
    var usuarios = {}; r.lista.forEach(function (e) { if (e.user) usuarios[e.user] = 1; });
    var corpo = '<section class="k"><div><small>Ocorrências</small><b>' + r.lista.length + '</b></div><div><small>Problemas distintos</small><b>' + r.grupos.length + '</b></div><div><small>Usuários afetados</small><b>' + Object.keys(usuarios).length + '</b></div><div><small>Período</small><b style="font-size:15px">' + esc(rotPeriodo()) + "</b></div></section>" +
      '<section class="g"><div class="c"><h2>Ocorrências por ' + (S.per === "hoje" ? "hora" : "dia") + "</h2>" + graficoDias(r.lista, 640) + '<p class="leg">' + porCat.map(function (x) { return '<span><i style="background:' + x.cor + '"></i>' + esc(x.rot) + "</span>"; }).join("") + '</p></div><div class="c"><h2>Por categoria</h2>' + barrasH(porCat, "#211A38", false) + "</div></section>";
    if (r.grupo) {
      var g = r.grupo;
      corpo += '<section class="c"><h2>' + esc(g.c.titulo) + "</h2><p><b>O que aconteceu:</b> " + esc(g.c.oque) + "</p><p><b>Causa provável:</b> " + esc(g.c.causa) + "</p><p><b>O que fazer:</b></p><ol>" + g.c.passos.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ol><p><b>Tipo:</b> " + esc(g.tipo) + " · <b>Rota:</b> " + esc(g.path) + "</p><p><b>Mensagem:</b> " + esc(g.msg) + "</p><p><b>Ponto do código:</b> " + esc(g.orq || g.alvo) + "</p></section>";
    } else {
      corpo += "<h2>Problemas</h2><table><thead><tr><th>Problema</th><th>Categoria</th><th>Ocorr.</th><th>Primeira</th><th>Última</th><th>Usuários</th><th>Rota</th></tr></thead><tbody>" + r.grupos.map(function (g) { return "<tr><td><b>" + esc(g.c.titulo) + "</b><br><small>" + esc(g.tipo) + "</small></td><td>" + esc(CAT[g.c.cat].rot) + "</td><td>" + g.n + "</td><td>" + fmtCompleto(g.prim) + "</td><td>" + fmtCompleto(g.ult) + "</td><td>" + esc(Object.keys(g.users).map(nomeUser).join(", ")) + "</td><td>" + esc(g.path) + "</td></tr>"; }).join("") + "</tbody></table>";
    }
    corpo += "<h2>Ocorrências (" + r.lista.length + ")</h2><table><thead><tr><th>Data e hora</th><th>Código</th><th>Problema</th><th>Usuário</th><th>Rota</th><th>Mensagem</th></tr></thead><tbody>" + r.lista.map(function (e) { return "<tr><td>" + fmtCompleto(e.t) + "</td><td>" + esc(e.cod) + "</td><td>" + esc(e.c.titulo) + "</td><td>" + esc(nomeUser(e.user)) + "</td><td>" + esc(e.path) + "</td><td>" + esc(e.msg.slice(0, 220)) + "</td></tr>"; }).join("") + "</tbody></table>";
    w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(r.titulo) + '</title><style>body{font:11.5px Inter,Segoe UI,sans-serif;color:#211A38;margin:0}header{background:#211A38;color:#fff;padding:18px 22px;border-bottom:4px solid #F7C744}header small{color:#F7C744;font-weight:600;letter-spacing:.08em;text-transform:uppercase;font-size:10px}h1{font-size:20px;margin:4px 0}header p{margin:0;color:#d9d5e8}main{padding:8px 22px 22px}h2{font-size:15px;margin:16px 0 8px}.k{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.k div{background:#F5F4F9;border-radius:10px;padding:10px 12px}.k small{display:block;color:#6b6585;font-weight:600;text-transform:uppercase;font-size:9.5px;letter-spacing:.06em}.k b{font-size:24px}.g{display:grid;grid-template-columns:2fr 1fr;gap:12px}.g svg{max-height:230px}.c{border:1px solid #e7e4f0;border-radius:12px;padding:10px 14px;break-inside:avoid}.c p,.c ol{margin:6px 0;line-height:1.5}.leg span{margin-right:12px;white-space:nowrap}.leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}.ve-bh{display:grid;grid-template-columns:1fr 2fr auto;gap:8px;align-items:center;margin:6px 0}.ve-bh-tr{height:8px;background:#efedf5;border-radius:99px;display:block}.ve-bh-tr span{display:block;height:8px;border-radius:99px}table{width:100%;border-collapse:collapse}thead{display:table-header-group}tr{break-inside:avoid}td,th{border-bottom:1px solid #e7e4f0;padding:5px 7px;text-align:left;vertical-align:top}th{background:#F5F4F9;font-weight:600}small{color:#6b6585}@page{size:A4 landscape;margin:10mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body><header><small>Automação de Processos Vitru · Central de erros Zeev</small><h1>' + esc(r.titulo) + "</h1><p>" + esc(r.filtro + " · " + AMB + " · gerado em " + fmtCompleto(Date.now())) + '</p></header><main>' + corpo + '<p><small>Explicações automáticas por regra de tipo de erro e rota; confirme no detalhe técnico antes de agir.</small></p></main><script>setTimeout(function(){print()},500)<\/script></body></html>');
    w.document.close();
  }

  // ---------------- desenho ----------------
  function botaoPer(k, rot) { return '<button class="ve-pill' + (S.per === k ? " on" : "") + '" data-per="' + k + '" aria-pressed="' + (S.per === k) + '">' + rot + "</button>"; }
  function cabecalho() {
    return '<header class="ve-hero"><div class="ve-deco"><img src="' + AST + '" alt=""></div><div class="ve-in">' +
      '<div class="ve-top"><div class="ve-marca"><img src="' + AST + '" alt="Vitru" width="40" height="40"><div><div class="ve-ey" style="color:#F7C744">Automação de Processos Vitru</div><h1>Central de erros Zeev</h1></div></div>' +
      '<div class="ve-chips"><span class="ve-chip" style="background:' + (HML ? "#F7C744;color:#211A38" : "#C0392B;color:#fff") + '">● ' + AMB + "</span>" +
      (S.atualizado ? '<span class="ve-chip ve-esc">Atualizado às ' + fmtHora(S.atualizado) + " · " + plural(S.lidos, "arquivo lido", "arquivos lidos") + "</span>" : "") +
      '<button class="ve-pill" data-a="atualizar"' + (S.carregando ? " disabled" : "") + ">↻ Atualizar</button>" +
      '<button class="ve-pill" data-a="excel">Excel ↓</button><button class="ve-pill br" data-a="pdf">PDF ↓</button>' +
      '<button class="ve-pill" data-a="classica" title="Voltar para a tela original da Zeev">Lista clássica</button></div></div>' +
      '<div class="ve-top" style="margin-top:18px"><label class="ve-busca"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b6585" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg><span class="ve-sr">Buscar erro</span><input data-in="busca" value="' + esc(S.busca) + '" placeholder="Código do erro (ex.: 202612221246-42), mensagem, rota ou usuário"></label>' +
      '<div class="ve-chips" role="group" aria-label="Período">' + botaoPer("hoje", "Hoje") + botaoPer("7", "7 dias") + botaoPer("30", "30 dias") + botaoPer("custom", "Escolher datas") + "</div></div>" +
      (S.per === "custom" ? '<div class="ve-top" style="margin-top:12px;justify-content:flex-start"><label class="ve-data">De<input type="date" data-in="de" value="' + esc(S.de) + '" max="' + isoDia(new Date()) + '"></label><label class="ve-data">Até<input type="date" data-in="ate" value="' + esc(S.ate) + '" max="' + isoDia(new Date()) + '"></label><button class="ve-pill on" data-a="aplicar-datas">Aplicar</button><span style="font-size:12px;color:#c9c4dc">Até ' + MAX_DIAS + " dias por consulta.</span></div>" : "") +
      (S.carregando ? '<div class="ve-prog" role="status"><div><span style="width:' + S.progPct + '%"></span></div>' + esc(S.prog) + "</div>" : "") +
      "</div></header>";
  }
  function kpis(lista, grupos) {
    var p = periodo(), dur = p.fim - p.ini, ant = S.entradas.filter(function (e) { return e.t >= p.ini - dur && e.t < p.ini; }).length;
    var us = {}; lista.forEach(function (e) { if (e.user) us[e.user] = 1; });
    var top = grupos[0];
    var temAnt = S.entradas.some(function (e) { return e.t < p.ini; });
    return '<section class="ve-kpis">' +
      '<div class="ve-card ve-k"><div class="ve-ey">Ocorrências no período</div><div class="ve-kv"><b>' + lista.length.toLocaleString("pt-BR") + "</b>" + (temAnt ? '<span class="ve-chip" style="background:' + (lista.length > ant ? "#fde3e1;color:#a8211a" : "#e3f2e7;color:#1e6b34") + '">' + (lista.length >= ant ? "+" : "") + (lista.length - ant) + " vs. período anterior</span>" : "") + '</div><div class="ve-sub">' + esc(rotPeriodo()) + "</div></div>" +
      '<div class="ve-card ve-k"><div class="ve-ey">Problemas distintos</div><div class="ve-kv"><b>' + grupos.length + '</b></div><div class="ve-sub">Erros iguais agrupados pelo tipo, rota e ponto do código.</div></div>' +
      '<div class="ve-card ve-k"><div class="ve-ey">Usuários afetados</div><div class="ve-kv"><b>' + Object.keys(us).length + '</b></div><div class="ve-sub">Pessoas logadas quando o erro aconteceu.</div></div>' +
      '<div class="ve-card ve-k ve-escuro"><div class="ve-ey" style="color:#F7C744">Mais frequente</div>' + (top ? '<button class="ve-link" data-g="' + esc(top.sig) + '">' + esc(top.c.titulo) + '</button><div class="ve-sub" style="color:#d9d5e8">' + top.n + " de " + lista.length + " ocorrências (" + Math.round(top.n / Math.max(1, lista.length) * 100) + "%)</div>" : '<div class="ve-sub" style="color:#d9d5e8">Nenhum erro no período.</div>') + "</div></section>";
  }
  function graficos(lista, listaSemCat) {
    var porCat = ORDEM_CAT.map(function (k) { return { k: k, rot: CAT[k].rot, cor: CAT[k].cor, n: listaSemCat.filter(function (e) { return e.c.cat === k; }).length, on: S.cat === k }; }).filter(function (x) { return x.n || x.on; });
    var rotas = {}; lista.forEach(function (e) { var k = normRota(e.path) || "(sem rota)"; rotas[k] = (rotas[k] || 0) + 1; });
    var topR = Object.keys(rotas).map(function (k) { return { rot: k, n: rotas[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 6);
    var cats = {}; lista.forEach(function (e) { cats[e.c.cat] = 1; });
    return '<section class="ve-graf">' +
      '<div class="ve-card ve-g1"><div class="ve-ey">Monitoramento</div><h2>Ocorrências por ' + (S.per === "hoje" ? "hora" : "dia") + "</h2>" + graficoDias(lista) +
      '<div class="ve-leg">' + ORDEM_CAT.filter(function (k) { return cats[k]; }).map(function (k) { return '<span><i style="background:' + CAT[k].cor + '"></i>' + CAT[k].rot + "</span>"; }).join("") + "</div></div>" +
      '<div class="ve-card ve-g2"><div class="ve-ey">Por categoria</div><h2>Clique para filtrar</h2>' + barrasH(porCat, "#211A38", true) + (S.cat ? '<button class="ve-link2" data-a="limpar-cat">Limpar filtro de categoria</button>' : "") + "</div>" +
      '<div class="ve-card ve-g2"><div class="ve-ey">Onde acontece</div><h2>Rotas mais afetadas</h2>' + barrasH(topR, "#F7C744", false) + "</div></section>";
  }
  function tabela(grupos) {
    var max = 1; grupos.forEach(function (g) { max = Math.max(max, g.n); });
    return '<section class="ve-card ve-tab"><div class="ve-ey">Problemas agrupados</div><h2>O que está quebrando' + (S.cat ? ' <span class="ve-chip" style="background:' + CAT[S.cat].fundo + ";color:" + CAT[S.cat].txt + '">' + CAT[S.cat].rot + "</span>" : "") + "</h2>" +
      (grupos.length ? '<div class="ve-sc"><table class="ve-t"><thead><tr><th scope="col" style="width:44%">Problema</th><th scope="col" style="width:16%">Categoria</th><th scope="col" style="width:20%">Ocorrências</th><th scope="col" style="width:20%">Última vez</th></tr></thead><tbody>' +
        grupos.map(function (g) {
          var on = g.sig === S.sel, c = CAT[g.c.cat];
          return '<tr class="' + (on ? "on" : "") + '"><td><button class="ve-pb" data-g="' + esc(g.sig) + '" aria-pressed="' + on + '"><b>' + esc(g.c.titulo) + '</b><span class="ve-mono">' + esc((g.tipo.split(".").pop() || "") + " · " + (g.path || "sem rota")) + "</span></button></td>" +
            '<td><span class="ve-chip" style="background:' + c.fundo + ";color:" + c.txt + '">' + c.rot + "</span></td>" +
            '<td><div class="ve-barra"><b>' + g.n + '</b><span><span style="width:' + Math.max(4, Math.round(g.n / max * 100)) + "%;background:" + (on ? "#F7C744" : "#211A38") + '"></span></span></div></td>' +
            '<td style="font-size:13px"><div>' + rotQuando(g.ult) + '</div><div class="ve-sub">desde ' + fmtData(g.prim) + "</div></td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="ve-sub">' + (S.entradas.length ? "Nenhum erro com esses filtros." : "Nenhum erro no período.") + "</p>") +
      '<p class="ve-sub" style="margin-top:10px">Explicações automáticas por regra de tipo de erro e rota. Confirme no detalhe técnico antes de agir.</p></section>';
  }
  function detalhe(g) {
    if (!g) return '<aside class="ve-card ve-det"><p class="ve-sub">Escolha um problema na lista para ver o que aconteceu e o que fazer.</p></aside>';
    var c = CAT[g.c.cat], us = Object.keys(g.users).sort(function (a, b) { return g.users[b] - g.users[a]; });
    return '<aside class="ve-card ve-det" aria-label="Detalhe do problema"><div class="ve-dt"><div><div class="ve-ey">Detalhe do problema</div><h2>' + esc(g.c.titulo) + '</h2></div><span class="ve-chip" style="background:' + c.fundo + ";color:" + c.txt + '">' + c.rot + "</span></div>" +
      '<div class="ve-mini"><div><span class="ve-ey">Ocorrências</span><b>' + g.n + '</b></div><div><span class="ve-ey">Primeira</span><b>' + fmtData(g.prim) + " " + fmtHora(g.prim) + '</b></div><div><span class="ve-ey">Última</span><b>' + rotQuando(g.ult) + "</b></div></div>" +
      "<h3>O que aconteceu</h3><p>" + esc(g.c.oque) + "</p><h3>Causa provável</h3><p>" + esc(g.c.causa) + "</p>" +
      '<div class="ve-fazer"><h3>O que fazer</h3>' + g.c.passos.map(function (p, i) { return "<div><b>" + (i + 1) + ".</b><span>" + esc(p) + "</span></div>"; }).join("") + "</div>" +
      '<h3>Onde</h3><div class="ve-mono ve-caixa">Rota: ' + esc(g.path || "—") + "<br>Versão da Zeev: " + esc(g.ver || "—") + "</div>" +
      "<h3>Quem foi afetado (" + us.length + ')</h3><div class="ve-us">' + (us.map(function (u) { return '<span class="ve-chip" style="background:#F5F4F9;color:#211A38">' + esc(nomeUser(u)) + " · " + g.users[u] + "</span>"; }).join("") || '<span class="ve-sub">Sem usuário no log.</span>') + "</div>" +
      "<h3>Ocorrências</h3><div class=\"ve-oc\">" + g.ocorr.slice(0, 40).map(function (e) { return '<div><span>' + fmtCompleto(e.t) + '</span><span>' + esc(nomeUser(e.user)) + '</span><button class="ve-link3" data-orig="' + esc(e.arq) + '" title="Abrir o arquivo de log (PDF)">#' + esc(e.cod) + "</button></div>"; }).join("") + (g.ocorr.length > 40 ? '<p class="ve-sub">Mais ' + (g.ocorr.length - 40) + " no relatório.</p>" : "") + "</div>" +
      '<div class="ve-tec"><button data-a="tec" aria-expanded="' + S.tec + '">Detalhe técnico (para a TI ou o suporte Zeev)<span aria-hidden="true">' + (S.tec ? "−" : "+") + "</span></button>" +
      (S.tec ? '<div class="ve-tecc"><div><b>Tipo:</b> <span class="ve-mono">' + esc(g.tipo) + '</span></div><div><b>Mensagem original:</b> <span class="ve-mono">' + esc(g.msg) + '</span></div><div><b>Origem:</b> <span class="ve-mono">' + esc(g.origem + (g.alvo ? " · " + g.alvo : "")) + '</span></div><div><b>Primeiro ponto do código da Zeev:</b> <span class="ve-mono">' + esc(g.orq || "—") + '</span></div><div class="ve-mono ve-pilha">' + g.pilha.map(esc).join("\n") + "</div></div>" : "") + "</div>" +
      '<div class="ve-chips"><button class="ve-bt pri" data-a="copiar">Copiar para chamado</button><button class="ve-bt" data-orig="' + esc(g.ocorr[0].arq) + '">Abrir arquivo original</button></div></aside>';
  }
  function menuHtml() {
    if (!S.menu) return "";
    var top = Math.min(S.menu.y + 6, window.innerHeight - 220), left = Math.max(12, Math.min(S.menu.x - 320, window.innerWidth - 352));
    var opc = [{ id: "visao", rot: "Visão atual", info: plural(filtradas().length, "ocorrência", "ocorrências") + " · " + filtrosTxt() }];
    var g = S.sel && agrupar(filtradas()).filter(function (x) { return x.sig === S.sel; })[0];
    if (g) opc.push({ id: "sel", rot: "Problema aberto", info: g.c.titulo + " · " + plural(g.n, "ocorrência", "ocorrências") });
    return '<div class="ve-menu" role="menu" style="top:' + top + "px;left:" + left + 'px"><div class="ve-ey" style="padding:4px 8px 6px">Gerar ' + (S.menu.fmt === "excel" ? "Excel" : "PDF") + " de</div>" + opc.map(function (o) { return '<button role="menuitem" data-exp="' + o.id + '"><b>' + esc(o.rot) + "</b><small>" + esc(o.info) + "</small></button>"; }).join("") + "</div>";
  }
  function desenhar() {
    if (!raiz || !S.aberto) return;
    var foco = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement.getAttribute("data-in") : null, pos = 0;
    try { pos = foco ? document.activeElement.selectionStart : 0; } catch (e) {}
    var lista = filtradas(), grupos = agrupar(lista), semCat = filtradas(true);
    if (S.sel && !grupos.some(function (g) { return g.sig === S.sel; })) S.sel = null;
    if (!S.sel && grupos[0]) S.sel = grupos[0].sig;
    var sel = grupos.filter(function (g) { return g.sig === S.sel; })[0];
    var corpo = "";
    if (S.erro) corpo = '<section class="ve-card"><h2>Não foi possível ler os logs</h2><p class="ve-sub">' + esc(S.erro) + '</p><button class="ve-bt" data-a="atualizar">Tentar de novo</button> <button class="ve-bt" data-a="classica">Ir para a lista clássica</button></section>';
    else if (!S.atualizado && S.carregando) corpo = '<section class="ve-card"><p class="ve-sub">' + esc(S.prog) + " A primeira leitura demora mais; as próximas usam o que já foi lido.</p></section>";
    else corpo = (S.aviso ? '<div class="ve-aviso">' + esc(S.aviso) + "</div>" : "") + kpis(lista, grupos) + graficos(lista, semCat) + '<div class="ve-lin">' + tabela(grupos) + detalhe(sel) + "</div>";
    raiz.innerHTML = cabecalho() + '<main class="ve-main">' + corpo + "</main>" + menuHtml() + (S.toast ? '<div class="ve-toast" role="status">' + esc(S.toast) + "</div>" : "");
    if (foco) { var el = raiz.querySelector('[data-in="' + foco + '"]'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
  }

  // ---------------- eventos ----------------
  function copiarChamado() {
    var g = agrupar(filtradas()).filter(function (x) { return x.sig === S.sel; })[0];
    if (!g) return;
    var t = ["Erro na Zeev (" + AMB + "): " + g.c.titulo, "Ocorrências: " + g.n + " (primeira " + fmtCompleto(g.prim) + ", última " + fmtCompleto(g.ult) + ")", "Códigos: " + g.ocorr.slice(0, 5).map(function (e) { return e.cod; }).join(", "), "Usuários: " + Object.keys(g.users).map(nomeUser).join(", "), "Rota: " + g.path, "Versão: " + g.ver, "Tipo: " + g.tipo, "Mensagem: " + g.msg, "Ponto do código: " + (g.orq || g.alvo)].join("\n");
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso("Resumo copiado. Cole no chamado."); }, function () { window.prompt("Copie o resumo:", t); });
  }
  function ligar() {
    raiz.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (S.menu && (!b || (!b.closest(".ve-menu") && b.dataset.a !== "excel" && b.dataset.a !== "pdf"))) { S.menu = null; desenhar(); if (!b) return; }
      if (!b) return;
      var d = b.dataset;
      if (d.exp) { var fm = S.menu.fmt; S.menu = null; desenhar(); return exportar(fm, d.exp); }
      if (d.per) { S.per = d.per; if (d.per !== "custom") { recarregarSePreciso(); } desenhar(); return; }
      if (d.cat) { S.cat = S.cat === d.cat ? "" : d.cat; S.sel = null; return desenhar(); }
      if (d.g) { S.sel = d.g; S.tec = false; desenhar(); var det = raiz.querySelector(".ve-det"); if (det && window.innerWidth < 1100) det.scrollIntoView({ behavior: "smooth" }); return; }
      if (d.orig) { var u = S.urls[d.orig]; if (u) window.open(u, "_blank", "noopener"); else aviso("Arquivo fora da lista atual. Atualize o painel."); return; }
      var a = d.a;
      if (a === "atualizar") carregar(false);
      else if (a === "classica") mostrarClassica(true);
      else if (a === "tec") { S.tec = !S.tec; desenhar(); }
      else if (a === "copiar") copiarChamado();
      else if (a === "limpar-cat") { S.cat = ""; desenhar(); }
      else if (a === "aplicar-datas") { if (!S.de) return aviso("Escolha a data inicial."); recarregarSePreciso(); desenhar(); }
      else if (a === "excel" || a === "pdf") { if (S.menu && S.menu.fmt === a) { S.menu = null; return desenhar(); } var rc = b.getBoundingClientRect(); S.menu = { fmt: a, x: rc.right, y: rc.bottom }; desenhar(); }
    });
    raiz.addEventListener("input", function (ev) {
      var k = ev.target.dataset.in; if (!k) return;
      S[k] = ev.target.value;
      if (k === "busca") { clearTimeout(ligar._t); ligar._t = setTimeout(desenhar, 200); }
    });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && S.menu) { S.menu = null; desenhar(); } });
  }
  var carregadoDesde = null;
  function recarregarSePreciso() {
    var ini = periodo().ini;
    if (carregadoDesde === null || ini < carregadoDesde) { carregadoDesde = ini; carregar(false); }
  }

  // ---------------- montagem na tela da Zeev ----------------
  function estilos() {
    if (document.getElementById("ve-estilos")) return;
    var R = "#vitru-erros";
    var css = [
      R + "{font:14px Inter,'Segoe UI',system-ui,sans-serif;color:#211A38;background:#F5F4F9;min-height:100%;padding-bottom:32px}",
      R + " *{box-sizing:border-box}",
      R + " .ve-hero{background:#211A38;color:#fff;padding:22px 28px 88px;position:relative;border-radius:0 0 4px 4px}",
      R + " .ve-deco{position:absolute;inset:0;overflow:hidden;pointer-events:none}#vitru-erros .ve-deco img{position:absolute;right:-80px;top:-110px;width:420px;opacity:.07}",
      R + " .ve-in{max-width:1440px;margin:0 auto;position:relative}",
      R + " .ve-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}",
      R + " .ve-marca{display:flex;gap:14px;align-items:center}#vitru-erros .ve-marca h1{margin:0;font:600 26px 'Space Grotesk',Inter,sans-serif;color:#fff}",
      R + " .ve-ey{font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6b6585}",
      R + " .ve-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
      R + " .ve-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600;white-space:nowrap}#vitru-erros .ve-esc{background:rgba(255,255,255,.1);color:#d9d5e8;height:28px;padding:0 12px}",
      R + " .ve-pill{height:36px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;padding:0 14px;font:600 13px Inter,sans-serif;cursor:pointer;white-space:nowrap}#vitru-erros .ve-pill.on{background:#F7C744;border-color:#F7C744;color:#211A38}#vitru-erros .ve-pill.br{background:#fff;color:#211A38;border-color:#fff}#vitru-erros .ve-pill:disabled{opacity:.5;cursor:default}",
      R + " .ve-busca{flex:1 1 520px;display:flex;align-items:center;gap:10px;height:52px;border-radius:14px;background:#fff;padding:0 16px}#vitru-erros .ve-busca input{flex:1;border:0;outline:0;font:15px Inter,sans-serif;color:#211A38;background:transparent;min-width:0}",
      R + " .ve-sr{position:absolute;left:-9999px}",
      R + " .ve-data{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#d9d5e8}#vitru-erros .ve-data input{height:36px;border-radius:10px;border:0;padding:0 10px;font:14px Inter,sans-serif}",
      R + " .ve-prog{margin-top:14px;font-size:12.5px;color:#d9d5e8;display:flex;flex-direction:column;gap:6px}#vitru-erros .ve-prog>div{height:6px;border-radius:99px;background:rgba(255,255,255,.15);overflow:hidden}#vitru-erros .ve-prog>div span{display:block;height:6px;background:#F7C744;transition:width .3s}",
      R + " .ve-main{max-width:1440px;margin:-56px auto 0;padding:0 28px;position:relative;display:flex;flex-direction:column;gap:18px}",
      R + " .ve-card{background:#fff;border-radius:20px;padding:20px;box-shadow:0 1px 0 rgba(33,26,56,.06),0 12px 32px -18px rgba(33,26,56,.25);min-width:0}",
      R + " .ve-card h2{margin:4px 0 10px;font:600 19px 'Space Grotesk',Inter,sans-serif;display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
      R + " .ve-sub{font-size:13px;color:#5d5878;margin:2px 0;line-height:1.5}",
      R + " .ve-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}",
      R + " .ve-k{display:flex;flex-direction:column;gap:6px;padding:18px 20px}#vitru-erros .ve-kv{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}#vitru-erros .ve-kv b{font:600 36px 'Space Grotesk',sans-serif}",
      R + " .ve-escuro{background:#211A38;color:#fff}#vitru-erros .ve-link{border:0;background:none;padding:0;text-align:left;color:#fff;font:600 18px 'Space Grotesk',sans-serif;line-height:1.3;cursor:pointer;text-decoration:underline;text-decoration-color:rgba(247,199,68,.6);text-underline-offset:4px}",
      R + " .ve-graf{display:flex;flex-wrap:wrap;gap:16px}#vitru-erros .ve-g1{flex:2 1 560px}#vitru-erros .ve-g2{flex:1 1 300px}",
      R + " .ve-leg{display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;font-size:12px;color:#3d3756}#vitru-erros .ve-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px}",
      R + " .ve-bh{display:grid;grid-template-columns:minmax(150px,1.2fr) minmax(0,1.5fr) 36px;gap:10px;align-items:center;width:100%;border:0;background:transparent;padding:7px 8px;border-radius:10px;font:13px Inter,sans-serif;color:#211A38;text-align:left}",
      R + " button.ve-bh{cursor:pointer}#vitru-erros button.ve-bh:hover{background:#F5F4F9}#vitru-erros button.ve-bh.on{background:#fff5d6}#vitru-erros .ve-bh b{text-align:right}",
      R + " .ve-bh-rot{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vitru-erros .ve-bh-tr{height:8px;background:#efedf5;border-radius:99px;display:block}#vitru-erros .ve-bh-tr span{display:block;height:8px;border-radius:99px}",
      R + " .ve-link2{border:0;background:none;color:#211A38;font:600 13px Inter,sans-serif;text-decoration:underline;cursor:pointer;margin-top:6px;padding:4px 8px}",
      R + " .ve-lin{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start}#vitru-erros .ve-tab{flex:999 1 640px}#vitru-erros .ve-det{flex:1 1 440px;display:flex;flex-direction:column;gap:10px;position:sticky;top:12px}",
      R + " .ve-sc{overflow-x:auto}#vitru-erros .ve-t{width:100%;min-width:680px;border-collapse:separate;border-spacing:0;font-size:14px}#vitru-erros .ve-t th{font-size:11.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#6b6585;text-align:left;padding:10px 12px;border-bottom:1px solid #e7e4f0}#vitru-erros .ve-t td{padding:12px;border-bottom:1px solid #efedf5;vertical-align:middle}#vitru-erros .ve-t tbody tr:last-child td{border-bottom:0}",
      R + " .ve-t tr.on td{background:#fffaf0}#vitru-erros .ve-t tr.on td:first-child{box-shadow:inset 4px 0 0 #F7C744}",
      R + " .ve-pb{border:0;background:transparent;padding:0;text-align:left;cursor:pointer;font:inherit;color:#211A38;display:flex;flex-direction:column;gap:3px}#vitru-erros .ve-pb b{font-size:14.5px}",
      R + " .ve-mono{font-family:'JetBrains Mono',Consolas,ui-monospace,monospace;font-size:12.5px;color:#5d5878;word-break:break-word}",
      R + " .ve-barra{display:flex;align-items:center;gap:10px}#vitru-erros .ve-barra b{width:30px}#vitru-erros .ve-barra>span{flex:1;height:8px;border-radius:99px;background:#efedf5}#vitru-erros .ve-barra>span span{display:block;height:8px;border-radius:99px}",
      R + " .ve-dt{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}#vitru-erros .ve-det h3{margin:6px 0 0;font-size:15px}#vitru-erros .ve-det p{margin:0;font-size:14px;line-height:1.55;color:#3d3756}",
      R + " .ve-mini{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#vitru-erros .ve-mini div{background:#F5F4F9;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}#vitru-erros .ve-mini .ve-ey{font-size:10.5px}#vitru-erros .ve-mini b{font-size:14px}",
      R + " .ve-fazer{background:#fff5d6;border-radius:14px;padding:12px 16px;display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.5}#vitru-erros .ve-fazer h3{margin:0 0 2px}#vitru-erros .ve-fazer div{display:flex;gap:10px}#vitru-erros .ve-fazer b{color:#6b4e00}",
      R + " .ve-caixa{background:#F5F4F9;border-radius:10px;padding:10px 12px;line-height:1.6}",
      R + " .ve-us{display:flex;flex-wrap:wrap;gap:6px}",
      R + " .ve-oc{max-height:220px;overflow:auto}#vitru-erros .ve-oc>div{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:10px;font-size:13px;border-bottom:1px solid #efedf5;padding:6px 0;align-items:center}",
      R + " .ve-link3{border:0;background:none;color:#211A38;font:12.5px 'JetBrains Mono',Consolas,monospace;text-decoration:underline;cursor:pointer;padding:2px 0}",
      R + " .ve-tec{border:1px solid #e7e4f0;border-radius:14px}#vitru-erros .ve-tec>button{width:100%;display:flex;justify-content:space-between;align-items:center;border:0;background:transparent;padding:12px 14px;cursor:pointer;font:600 14px Inter,sans-serif;color:#211A38}",
      R + " .ve-tecc{padding:0 14px 14px;display:flex;flex-direction:column;gap:8px;font-size:13px}#vitru-erros .ve-pilha{background:#211A38;color:#e7e4f0;border-radius:10px;padding:10px 12px;line-height:1.6;white-space:pre-wrap;max-height:260px;overflow:auto}",
      R + " .ve-bt{height:40px;border-radius:10px;border:1px solid #e7e4f0;background:#fff;color:#211A38;padding:0 14px;font:600 13px Inter,sans-serif;cursor:pointer;white-space:nowrap}#vitru-erros .ve-bt.pri{background:#211A38;color:#fff;border-color:#211A38}",
      R + " .ve-aviso{background:#fde9d8;color:#8a3b0b;border-radius:12px;padding:11px 14px;font-size:13.5px}",
      R + " .ve-menu{position:fixed;z-index:2147483004;width:340px;background:#fff;border-radius:14px;padding:8px;box-shadow:0 18px 44px -14px rgba(33,26,56,.45);border:1px solid #e7e4f0;display:flex;flex-direction:column;gap:2px}",
      R + " .ve-menu button{text-align:left;border:0;background:transparent;border-radius:10px;padding:9px 10px;cursor:pointer;font:14px Inter,sans-serif;color:#211A38}#vitru-erros .ve-menu button:hover,.ve-menu button:focus-visible{background:#fff5d6;outline:none}#vitru-erros .ve-menu b{display:block}#vitru-erros .ve-menu small{display:block;font-size:12px;color:#6b6585;margin-top:2px}",
      R + " .ve-toast{position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:2147483005;background:#F7C744;color:#211A38;border-radius:12px;padding:12px 18px;font-weight:600;box-shadow:0 12px 32px -12px rgba(33,26,56,.5)}",
      R + " button:focus-visible{outline:2px solid #F7C744;outline-offset:2px}",
      "@media (max-width:700px){" + R + " .ve-hero{padding:18px 16px 80px}" + R + " .ve-main{padding:0 12px}" + R + " .ve-oc>div{grid-template-columns:1fr}}",
      "@media (prefers-reduced-motion:reduce){" + R + " .ve-prog>div span{transition:none}}"
    ].join("\n");
    var st = document.createElement("style"); st.id = "ve-estilos"; st.textContent = css; document.head.appendChild(st);
    if (!document.getElementById("ve-fontes")) { var f = document.createElement("link"); f.id = "ve-fontes"; f.rel = "stylesheet"; f.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600&family=JetBrains+Mono:wght@400&display=swap"; document.head.appendChild(f); }
  }
  function acharIframe() {
    var lista = document.querySelectorAll("iframe");
    for (var i = 0; i < lista.length; i++) if (lista[i] !== iframeLista && /\/manage\/errorlog/i.test(lista[i].getAttribute("src") || "")) return lista[i];
    return null;
  }
  function mostrarClassica(sim) {
    S.classica = sim;
    if (alvoIframe) alvoIframe.style.display = sim ? "" : "none";
    if (raiz) raiz.style.display = sim ? "none" : "";
    var bt = document.getElementById("ve-voltar");
    if (sim && !bt && alvoIframe) {
      bt = document.createElement("button"); bt.id = "ve-voltar"; bt.type = "button"; bt.textContent = "Abrir Central de erros";
      bt.style.cssText = "position:fixed;right:24px;bottom:24px;z-index:2147483000;height:44px;border-radius:999px;border:0;background:#211A38;color:#fff;padding:0 18px;font:600 14px Inter,'Segoe UI',sans-serif;cursor:pointer;box-shadow:0 12px 32px -12px rgba(33,26,56,.6)";
      bt.onclick = function () { mostrarClassica(false); };
      document.body.appendChild(bt);
    }
    if (bt) bt.style.display = sim ? "" : "none";
  }
  function montar() {
    var fr = acharIframe();
    if (!fr) return false;
    estilos();
    alvoIframe = fr; hostEl = fr.parentElement;
    raiz = document.createElement("div"); raiz.id = "vitru-erros";
    // A área de conteúdo da Zeev tem altura fixa e corta o que passa dela: o painel rola por dentro.
    raiz.style.cssText = "flex:1 1 auto;min-height:0;overflow-y:auto;align-self:stretch;width:100%";
    hostEl.insertBefore(raiz, fr);
    S.aberto = true; ligar(); mostrarClassica(false); desenhar();
    carregadoDesde = periodo().ini; carregar(false);
    return true;
  }
  function desmontar() {
    if (raiz && raiz.parentElement) raiz.parentElement.removeChild(raiz);
    var bt = document.getElementById("ve-voltar"); if (bt) bt.remove();
    if (iframeLista && iframeLista.parentElement) iframeLista.parentElement.removeChild(iframeLista);
    raiz = null; iframeLista = null; alvoIframe = null; S.aberto = false; S.entradas = []; S.atualizado = null; carregadoDesde = null;
  }
  function vigiar() {
    var naTela = /^\/manage\/errorlog/i.test(location.pathname);
    if (naTela && !raiz) montar();
    else if (naTela && raiz && !document.body.contains(raiz)) { desmontar(); montar(); }
    else if (!naTela && raiz) desmontar();
  }
  setInterval(vigiar, 800);
  vigiar();
  window.VitruErros = { versao: VERSAO, estado: S, recarregar: function () { carregar(true); }, classificar: classificar, interpretar: interpretar };
})();
