// Painel de analytics de processos no Zeev (v0.5 - teste em homologação)
// Automação de Processos Vitru
// Abre em qualquer tela do Zeev pelo endereço com #analytics, por exemplo:
//   https://hmlvitru.zeev.it/my/services#analytics
// Para abrir direto num processo, ponha o código dele depois do sinal de igual:
//   https://hmlvitru.zeev.it/my/services#analytics=106
// Carregar no Código customizado:
//   <script src="https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/painel-analytics.js?v=5" defer></script>
//
// SEGURANÇA: este arquivo é público (GitHub Pages). Nunca coloque token aqui.
// Nesta versão de teste, a API é chamada com a sessão de quem está logado,
// então cada pessoa vê só o que o Zeev já permite que ela veja.
(function () {
  "use strict";
  if (window.__vitruAnalytics) return;
  window.__vitruAnalytics = true;

  // ======================= CONFIGURAÇÃO =======================
  var CFG = {
    versao: "0.5-teste",
    gatilho: "#analytics",
    // Processos que já aparecem no seletor. Outros podem ser abertos pelo campo "Código"
    // ou pelo endereço #analytics=CODIGO, e ficam guardados neste navegador.
    processos: [
      { flowId: 293, nome: "Solicitação de Benefícios" }
    ],
    // Campos do formulário analisados em cada processo (nome técnico, sem o "inp", e rótulo).
    // Só campos de categoria (tipo, assunto, benefício...). Nunca nome, CPF, e-mail, telefone,
    // dados bancários ou de saúde. Outros processos podem ganhar campos pelo painel (Configurar campos).
    camposPorProcesso: {
      293: [
        { campo: "processo", rotulo: "Tipo de solicitação" },
        { campo: "beneficio", rotulo: "Benefício" },
        { campo: "assuntoDaDuvida", rotulo: "Assunto da dúvida" },
        { campo: "operadora", rotulo: "Operadora" },
        { campo: "tipoDeInclusao", rotulo: "Tipo de inclusão" },
        { campo: "tipoDeExclusao", rotulo: "Tipo de exclusão" },
        { campo: "motivoDaExclusao", rotulo: "Motivo da exclusão" },
        { campo: "tipoDeAlteracao", rotulo: "Tipo de alteração" },
        { campo: "prioridade", rotulo: "Prioridade" },
        { campo: "filial", rotulo: "Filial" }
      ]
    },
    // Etapas que não entram em "Carga por analista" (ex.: a abertura feita pelo solicitante).
    etapasForaDaCarga: ["Solicitação"],
    // Nomes dos parâmetros do relatório. Se der erro 400, confira no Manual Zeev e ajuste aqui.
    parametros: {
      fluxo: "flowId",
      inicioDe: "startDateIntervalBegin",
      inicioAte: "startDateIntervalEnd",
      campos: "formFieldNames",
      pagina: "pageNumber",
      porPagina: "recordsPerPage"
    },
    // Processos sem campos configurados: o painel lê os nomes dos campos no formulário de uma
    // solicitação e mantém só os de categoria (poucos valores que se repetem).
    descobertaAutomatica: true,
    maxValoresCategoria: 40,
    // Nomes de campo que nunca são pedidos à API na descoberta automática (dados pessoais e texto livre).
    camposSensiveis: /nome|cpf|\brg\b|e?mail|celular|telefone|fone|whats|chapa|matricula|endereco|\bcep\b|nascimento|admissao|demissao|salario|remunera|banco|agencia|conta[^t]|conta$|pix|saude|doenca|\bcid\b|laudo|anexo|arquivo|assinatura|observ|parecer|justificativa|detalhamento|comentario|mensagem|token|senha|link|url|dependente|^dep[A-Z]|informativo|orientacao/i,
    urlRelatorio: "/api/2/instances/report",
    porPagina: 30,
    maxPaginas: 30,
    pausaMs: 400,
    // Mostra o quadro "Diagnóstico" com os nomes reais dos campos devolvidos pela API.
    diagnostico: true,
    asterisco: "https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/vitru-asterisco.png",
    xlsxCdn: "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"
  };

  // Onde procurar cada informação na resposta (o primeiro caminho que existir é usado).
  var CAMPOS = {
    id: ["id", "instanceId"],
    processo: ["flow.name", "flowName", "requestName"],
    inicio: ["startDateTime", "startDate"],
    fim: ["endDateTime", "endDate"],
    ativo: ["active", "isActive"],
    resultado: ["flowResult", "result"],
    solicitante: ["requester.name", "requesterName"],
    tarefas: ["instanceTasks", "tasks"],
    campos: ["formFields", "fields"],
    tNome: ["task.name", "taskName", "name"],
    tInicio: ["startDateTime", "createdDateTime", "startDate"],
    tFim: ["endDateTime", "finishedDateTime", "endDate", "conclusionDateTime"],
    tPrazo: ["expectedEndDateTime", "expirationDateTime", "deadlineDateTime", "deadline"],
    tExecutor: ["executor.name", "executorName", "finishedBy.name", "executor"],
    tResponsaveis: ["assignees", "pendingAssignees"],
    tNoPrazo: ["onTime"],
    simulacao: ["simulation"]
  };

  // ======================= UTILITÁRIOS =======================
  function pega(obj, caminhos) {
    for (var i = 0; i < caminhos.length; i++) {
      var partes = caminhos[i].split("."), v = obj;
      for (var j = 0; j < partes.length && v != null; j++) v = v[partes[j]];
      if (v !== undefined && v !== null && v !== "") return v;
    }
    return null;
  }
  function data(v) { if (!v) return null; var d = new Date(v); return isNaN(d) ? null : d; }
  function dias(a, b) { return (b - a) / 86400000; }
  function fmt1(n) { return n == null || isNaN(n) ? "–" : n.toFixed(1).replace(".", ","); }
  function fmtInt(n) { return (n || 0).toLocaleString("pt-BR"); }
  function fmtData(d) { return d ? d.toLocaleDateString("pt-BR") : ""; }
  function fmtDataHora(d) { return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
  function iso(d) { return d.toISOString().slice(0, 19); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function nomeEtapa(n) {
    n = String(n || "Sem nome");
    var p = n.indexOf(" - ");
    return p > -1 ? n.slice(p + 3) : n;
  }
  function nomeExecutor(v) {
    if (!v) return null;
    if (typeof v === "string") return v;
    return v.name || v.nome || v.username || v.email || null;
  }
  function usuarioLogado() {
    var h = document.querySelector("#crudList h2");
    var m = h && h.textContent.match(/Ol[áa],\s*(.+)/);
    return m ? m[1].trim() : "usuário Zeev";
  }

  // ======================= ESTADO =======================
  var S = {
    proc: 0,
    periodo: 30,
    de: new Date(Date.now() - 30 * 86400000),
    ate: new Date(),
    janelaDe: null,
    datasAbertas: false,
    etapaSel: null,
    campoAba: null,
    filtros: {},
    linhas: [""],
    camposAuto: {},
    descobertos: {},
    carregando: false,
    erro: "",
    aviso: "",
    fonte: "",
    consultadoEm: null,
    brutos: [],
    sol: [],
    diag: null
  };
  var raiz = null;
  var CHAVE = "vitru-analytics:processos";

  // Lista do seletor = processos fixos da configuração + os abertos pelo código neste navegador.
  function salvos() { try { return JSON.parse(localStorage.getItem(CHAVE) || "[]"); } catch (e) { return []; } }
  function guardar(l) { try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) {} }
  function lista() {
    var fixos = CFG.processos.slice();
    salvos().forEach(function (p) { if (!fixos.some(function (f) { return f.flowId === p.flowId; })) fixos.push(p); });
    return fixos;
  }
  function selecionarCodigo(id) {
    id = parseInt(id, 10);
    if (!id) return avisar("Digite o código numérico do processo.");
    var l = lista(), i = l.findIndex(function (p) { return p.flowId === id; });
    if (i < 0) {
      var sv = salvos(); sv.push({ flowId: id, nome: "Processo " + id }); guardar(sv);
      i = lista().findIndex(function (p) { return p.flowId === id; });
    }
    S.proc = i;
    marcarEndereco(id);
    carregar();
  }
  // Troca o nome provisório ("Processo 106") pelo nome real que veio da API.
  function atualizarNome(id, nome) {
    if (!nome) return;
    var sv = salvos(), mudou = false;
    sv.forEach(function (p) { if (p.flowId === id && p.nome !== nome) { p.nome = nome; mudou = true; } });
    if (mudou) guardar(sv);
  }
  function marcarEndereco(id) { history.replaceState(null, "", location.pathname + location.search + CFG.gatilho + "=" + id); }

  // ======================= API =======================
  async function chamar(url, opcoes) {
    for (var t = 0; t < 4; t++) {
      var r = await fetch(url, opcoes);
      if (r.status === 429) { await espera(2000 * (t + 1)); continue; }
      return r;
    }
    throw new Error("A API recusou por excesso de chamadas (429). Tente de novo em alguns minutos.");
  }

  async function buscarRelatorio(proc, de, ate) {
    var P = CFG.parametros, todos = [];
    for (var pg = 1; pg <= CFG.maxPaginas; pg++) {
      var corpo = {};
      corpo[P.fluxo] = proc.flowId;
      corpo[P.inicioDe] = iso(de);
      corpo[P.inicioAte] = iso(ate);
      var cf = (camposManuais(proc.flowId) || []).map(function (c) { return c.campo; });
      if (!cf.length) cf = S.descobertos[proc.flowId] || [];
      if (cf.length) corpo[P.campos] = cf;
      corpo[P.pagina] = pg;
      corpo[P.porPagina] = CFG.porPagina;
      // Confirmado em homologação: estes três precisam ir no corpo, não no endereço.
      corpo.showFinishedInstanceTasks = true;
      corpo.showPendingInstanceTasks = true;
      corpo.showPendingAssignees = true;
      var r = await chamar(CFG.urlRelatorio, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(corpo)
      });
      if (!r.ok) {
        var txt = "";
        try { txt = (await r.text()).slice(0, 300); } catch (e) {}
        var err = new Error("Relatório respondeu HTTP " + r.status + (txt ? ": " + txt : ""));
        err.status = r.status;
        throw err;
      }
      var lote = await r.json();
      if (!Array.isArray(lote)) lote = lote.items || lote.data || lote.instances || [];
      todos = todos.concat(lote);
      if (lote.length < CFG.porPagina) break;
      await espera(CFG.pausaMs);
    }
    return todos;
  }

  // Plano B: lista comum (só solicitações em que você participa), filtrada pelo nome do processo.
  async function buscarLista(proc, de) {
    var todos = [];
    for (var pg = 1; pg <= 10; pg++) {
      var r = await chamar("/api/2/instances?showPendingInstanceTasks=true&pageNumber=" + pg + "&recordsPerPage=100", { credentials: "same-origin", headers: { Accept: "application/json" } });
      if (!r.ok) throw new Error("Lista respondeu HTTP " + r.status);
      var lote = await r.json();
      if (!Array.isArray(lote)) lote = lote.items || [];
      todos = todos.concat(lote);
      if (lote.length < 100) break;
      await espera(CFG.pausaMs);
    }
    var alvo = proc.nome.toLowerCase();
    return todos.filter(function (i) {
      var n = String(pega(i, CAMPOS.processo) || "").toLowerCase();
      var ini = data(pega(i, CAMPOS.inicio));
      return n.indexOf(alvo) > -1 && (!ini || ini >= de || pega(i, CAMPOS.ativo));
    });
  }

  // ======================= NORMALIZAÇÃO =======================
  function normalizar(brutos) {
    var agora = new Date();
    return brutos.filter(function (i) { return pega(i, CAMPOS.simulacao) !== true; }).map(function (i) {
      var ini = data(pega(i, CAMPOS.inicio)), fim = data(pega(i, CAMPOS.fim));
      var ativo = pega(i, CAMPOS.ativo);
      if (ativo === null) ativo = !fim;
      var res = String(pega(i, CAMPOS.resultado) || "").toLowerCase();
      var tarefas = (pega(i, CAMPOS.tarefas) || []).map(function (t) {
        var ti = data(pega(t, CAMPOS.tInicio)), tf = data(pega(t, CAMPOS.tFim)), tp = data(pega(t, CAMPOS.tPrazo));
        var noPrazo = pega(t, CAMPOS.tNoPrazo);
        var atrasada = !tf ? (tp ? agora > tp : noPrazo === false) : (typeof noPrazo === "boolean" ? !noPrazo : (tp ? tf > tp : false));
        var exec = nomeExecutor(pega(t, CAMPOS.tExecutor));
        if (!exec && !tf) {
          var resp = pega(t, CAMPOS.tResponsaveis);
          if (Array.isArray(resp) && resp.length) exec = nomeExecutor(resp[0]);
        }
        return { etapa: nomeEtapa(pega(t, CAMPOS.tNome)), inicio: ti, fim: tf, prazo: tp, atrasada: atrasada, executor: exec, aberta: !tf };
      }).sort(function (a, b) { return (a.inicio || 0) - (b.inicio || 0); });
      var abertas = tarefas.filter(function (t) { return t.aberta; });
      var campos = {};
      var cf = pega(i, CAMPOS.campos);
      if (Array.isArray(cf)) cf.forEach(function (c) { var k = c.name || c.fieldName || c.id; if (k) campos[k] = c.value != null ? c.value : c.values; });
      else if (cf && typeof cf === "object") campos = cf;
      return {
        id: pega(i, CAMPOS.id),
        inicio: ini,
        fim: fim,
        ativo: !!ativo,
        cancelada: res.indexOf("cancel") > -1,
        tarefas: tarefas,
        etapaAtual: abertas.length ? abertas[abertas.length - 1].etapa : (ativo ? "—" : (res.indexOf("cancel") > -1 ? "Cancelada" : "Concluída")),
        atrasada: abertas.some(function (t) { return t.atrasada; }),
        campos: campos
      };
    });
  }

  // ======================= CAMPOS DO FORMULÁRIO =======================
  function camposManuais(flowId) {
    try {
      var g = JSON.parse(localStorage.getItem(CHAVE + ":campos:" + flowId) || "null");
      if (Array.isArray(g) && g.length) return g;
    } catch (e) {}
    return CFG.camposPorProcesso[flowId] || null;
  }
  // Campos usados no painel: os configurados; se não houver, os descobertos automaticamente.
  function camposDoProcesso(flowId) {
    return camposManuais(flowId) || S.camposAuto[flowId] || [];
  }
  function modoAutomatico(flowId) { return !camposManuais(flowId); }
  var ACENTOS = { solicitacao: "solicitação", descricao: "descrição", observacao: "observação", beneficio: "benefício", area: "área", duvida: "dúvida", codigo: "código", numero: "número", necessario: "necessário", alteracao: "alteração", inclusao: "inclusão", exclusao: "exclusão", operacao: "operação", aprovacao: "aprovação", unidade: "unidade", servico: "serviço", periodo: "período", categoria: "categoria", motivo: "motivo", tipo: "tipo", acao: "ação", gestao: "gestão", situacao: "situação", modalidade: "modalidade", reembolso: "reembolso" };
  function rotuloAuto(nome) {
    var t = nome.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase().split(" ").map(function (w) { return ACENTOS[w] || w; }).join(" ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // Lê os nomes dos campos no formulário de uma solicitação (página de detalhe do próprio Zeev).
  async function descobrirCampos(proc, de, ate) {
    var chave = CHAVE + ":auto:" + proc.flowId;
    try {
      var c = JSON.parse(localStorage.getItem(chave) || "null");
      if (c && c.campos && Date.now() - c.em < 7 * 86400000) return c.campos;
    } catch (e) {}
    var P = CFG.parametros, corpo = {};
    corpo[P.fluxo] = proc.flowId; corpo[P.inicioDe] = iso(de); corpo[P.inicioAte] = iso(ate); corpo[P.pagina] = 1; corpo[P.porPagina] = 5;
    var r = await chamar(CFG.urlRelatorio, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    if (!r.ok) return [];
    var lote = await r.json();
    var link = Array.isArray(lote) && lote.length ? lote[0].reportLink : null;
    if (!link) return [];
    var html = await (await fetch(link, { credentials: "same-origin" })).text();
    var doc = new DOMParser().parseFromString(html, "text/html"), vistos = {}, nomes = [];
    doc.querySelectorAll("[xname]").forEach(function (e) {
      var n = String(e.getAttribute("xname")).replace(/^inp/, "");
      if (!n || vistos[n]) return;
      vistos[n] = 1;
      if (!CFG.camposSensiveis.test(n)) nomes.push(n);
    });
    try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), campos: nomes })); } catch (e) {}
    return nomes;
  }
  // Mantém só campos de categoria: preenchidos, com 2 a N valores que se repetem e texto curto.
  function classificar(nomes, sol) {
    return nomes.filter(function (n) {
      var cont = {}, preench = 0, tam = 0;
      sol.forEach(function (s) { var v = valorCampo(s, n); if (v) { preench++; tam += v.length; cont[v] = 1; } });
      var dist = Object.keys(cont).length;
      if (!preench || dist < 2 || dist > CFG.maxValoresCategoria) return false;
      if (tam / preench > 60) return false;
      if (dist === preench && preench >= 8) return false;
      return true;
    }).map(function (n) { return { campo: n, rotulo: rotuloAuto(n) }; });
  }
  function valorCampo(s, campo) {
    var v = s.campos[campo];
    if (Array.isArray(v)) v = v.join(", ");
    return v == null ? "" : String(v).trim();
  }
  function passaFiltros(s, ignorar) {
    for (var k in S.filtros) {
      if (k !== ignorar && (valorCampo(s, k) || "Não informado") !== S.filtros[k]) return false;
    }
    return true;
  }
  function filtrados() { return S.sol.filter(function (s) { return passaFiltros(s); }); }
  function temFiltros() { return Object.keys(S.filtros).length > 0; }
  function rotuloCampo(campo) {
    var c = camposDoProcesso(lista()[S.proc].flowId).find(function (x) { return x.campo === campo; });
    return c ? c.rotulo : campo;
  }
  function textoFiltros() {
    return Object.keys(S.filtros).map(function (k) { return rotuloCampo(k) + " = " + S.filtros[k]; }).join(" · ");
  }
  function noPeriodo(d) { return !!d && d >= S.de && d <= S.ate; }
  function rotuloPeriodo() { return S.periodo === "custom" ? fmtData(S.de) + " a " + fmtData(S.ate) : "últimos " + S.periodo + " dias"; }
  function definirDias(n) {
    S.periodo = n; S.ate = new Date(); S.de = new Date(Date.now() - n * 86400000);
  }
  // Valores de um campo no período, respeitando os outros filtros (as listas se ajustam umas às outras).
  function valoresDoCampo(campo) {
    var m = {};
    S.sol.forEach(function (s) {
      if (!noPeriodo(s.inicio) || !passaFiltros(s, campo)) return;
      var v = valorCampo(s, campo) || "Não informado";
      m[v] = (m[v] || 0) + 1;
    });
    return Object.keys(m).map(function (k) { return { valor: k, q: m[k] }; }).sort(function (a, b) { return b.q - a.q; });
  }
  // Distribuição de um campo nas solicitações abertas no período (ignora o filtro do próprio campo).
  function distribuicao(campo) {
    var base = S.sol.filter(function (s) { return noPeriodo(s.inicio) && passaFiltros(s, campo); });
    var m = {};
    base.forEach(function (s) {
      var v = valorCampo(s, campo) || "Não informado";
      var d = m[v] || (m[v] = { valor: v, q: 0, ciclos: [], atraso: 0 });
      d.q++;
      if (s.atrasada || s.tarefas.some(function (t) { return t.atrasada; })) d.atraso++;
      if (!s.ativo && !s.cancelada && s.inicio && s.fim) d.ciclos.push(dias(s.inicio, s.fim));
    });
    return Object.keys(m).map(function (k) {
      var d = m[k];
      return { valor: d.valor, q: d.q, pct: base.length ? d.q / base.length : 0, ciclo: d.ciclos.length ? d.ciclos.reduce(function (a, b) { return a + b; }, 0) / d.ciclos.length : null, pctAtraso: d.q ? d.atraso / d.q : 0 };
    }).sort(function (a, b) { return b.q - a.q; });
  }
  function assuntosHtml() {
    var flow = lista()[S.proc].flowId, cs = camposDoProcesso(flow);
    var config = '<details class="va-noprint" style="margin-top:10px"><summary style="cursor:pointer;font-size:12px;color:#c9c3e6">Configurar campos deste processo</summary><form data-acao="campos" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:flex-end"><label style="flex:1 1 420px;font-size:12px;color:#c9c3e6">' + (modoAutomatico(flow) ? "Campos descobertos automaticamente. Para fixar uma lista ou renomear, edite e salve. Deixe vazio e salve para voltar à descoberta automática. " : "Lista configurada. Deixe vazio e salve para usar a descoberta automática. ") + 'Nomes técnicos separados por vírgula; use nome=Rótulo para dar um nome amigável. Só campos de categoria: nunca nome, CPF, e-mail, telefone, dados bancários ou de saúde.<textarea name="lista" rows="2" style="width:100%;margin-top:6px;border-radius:10px;border:1px solid rgba(254,197,62,.45);background:#241f42;color:#fff;padding:8px;font:13px Consolas,monospace">' + esc(cs.map(function (c) { return c.campo + (c.rotulo !== c.campo ? "=" + c.rotulo : ""); }).join(", ")) + '</textarea></label><button class="va-btn" type="submit">Salvar e atualizar</button></form></details>';
    if (!cs.length) return '<section class="va-card" style="margin-top:16px"><h2>Do que tratam as solicitações</h2><div class="va-sub">Nenhum campo de categoria encontrado para este processo.</div>' + config + "</section>";
    if (!S.campoAba || !cs.some(function (c) { return c.campo === S.campoAba; })) S.campoAba = cs[0].campo;
    var abas = cs.map(function (c) { return '<button class="va-btn' + (c.campo === S.campoAba ? " on" : "") + '" data-campo-aba="' + esc(c.campo) + '" style="height:32px;font-size:12px">' + esc(c.rotulo) + "</button>"; }).join("");
    var d = distribuicao(S.campoAba), max = d.length ? d[0].q : 1, top = d.slice(0, 10);
    var linhas = top.map(function (x) {
      var sel = S.filtros[S.campoAba] === x.valor;
      return '<button data-valor="' + esc(x.valor) + '" aria-pressed="' + !!sel + '" style="display:grid;grid-template-columns:minmax(140px,2fr) 3fr 60px 70px 80px;gap:10px;align-items:center;width:100%;padding:7px 8px;border-radius:10px;border:1px solid ' + (sel ? "#fec53e" : "transparent") + ";background:" + (sel ? "rgba(254,197,62,.12)" : "transparent") + ';color:#f4f2fb;font:13px Inter,Segoe UI,sans-serif;text-align:left;cursor:pointer"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(x.valor) + '">' + esc(x.valor) + '</span><span class="va-barra"><i style="width:' + (x.q / max * 100) + '%;background:linear-gradient(90deg,#fec53e,#a99cf0)"></i></span><b class="num">' + fmtInt(x.q) + '</b><span class="num" style="color:#c9c3e6">' + Math.round(x.pct * 100) + '%</span><span class="num" style="color:#c9c3e6">' + fmt1(x.ciclo) + " d</span></button>";
    }).join("");
    var resto = d.length > 10 ? '<div class="va-sub" style="margin-top:6px">+ ' + (d.length - 10) + " outros valores (todos no Excel)</div>" : "";
    return '<section class="va-card" style="margin-top:16px"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:baseline"><div><h2>Do que tratam as solicitações</h2><div class="va-sub">Abertas no período (' + esc(rotuloPeriodo()) + ') · clique num valor para filtrar o painel inteiro</div></div><div role="group" aria-label="Campo analisado" style="display:flex;flex-wrap:wrap;gap:6px">' + abas + "</div></div>" +
      '<div style="display:grid;grid-template-columns:minmax(140px,2fr) 3fr 60px 70px 80px;gap:10px;padding:10px 8px 4px;font-size:11px;color:#a9a2cf"><span>Valor</span><span></span><span class="num">Qtd.</span><span class="num">%</span><span class="num">Ciclo</span></div>' +
      (linhas || '<div class="va-sub" style="padding:8px">Nenhuma solicitação aberta no período.</div>') + resto + config + "</section>";
  }

  // ======================= CÁLCULOS =======================
  function calcular() {
    var agora = new Date(), de = S.de, ate = S.ate;
    var sol = filtrados();
    var abertas = sol.filter(function (s) { return s.ativo; });
    var concl = sol.filter(function (s) { return !s.ativo && !s.cancelada && noPeriodo(s.fim); });
    var canc = sol.filter(function (s) { return s.cancelada && noPeriodo(s.fim); });
    var abertasNoPeriodo = sol.filter(function (s) { return noPeriodo(s.inicio); });
    var cicloAbertas = abertasNoPeriodo.filter(function (s) { return !s.ativo && !s.cancelada && s.fim; }).map(function (s) { return dias(s.inicio, s.fim); });
    var consulta = {
      total: abertasNoPeriodo.length,
      andamento: abertasNoPeriodo.filter(function (s) { return s.ativo; }).length,
      concluidas: abertasNoPeriodo.filter(function (s) { return !s.ativo && !s.cancelada; }).length,
      canceladas: abertasNoPeriodo.filter(function (s) { return s.cancelada; }).length,
      ciclo: cicloAbertas.length ? cicloAbertas.reduce(function (a, b) { return a + b; }, 0) / cicloAbertas.length : null,
      pctAtraso: abertasNoPeriodo.length ? abertasNoPeriodo.filter(function (s) { return s.tarefas.some(function (t) { return t.atrasada; }); }).length / abertasNoPeriodo.length : 0
    };
    var ciclos = concl.filter(function (s) { return s.inicio; }).map(function (s) { return dias(s.inicio, s.fim); });
    var tarefasAbertasAtrasadas = 0;
    abertas.forEach(function (s) { s.tarefas.forEach(function (t) { if (t.aberta && t.atrasada) tarefasAbertasAtrasadas++; }); });

    // Etapas
    var mapa = {}, ordem = [];
    sol.forEach(function (s) {
      s.tarefas.forEach(function (t) {
        if (!mapa[t.etapa]) { mapa[t.etapa] = { nome: t.etapa, andamento: 0, atraso: 0, concluidas: 0, noPrazo: 0, comPrazo: 0, duracoes: [], pos: [] }; ordem.push(t.etapa); }
        var e = mapa[t.etapa];
        e.pos.push(t.inicio ? t.inicio.getTime() - (s.inicio ? s.inicio.getTime() : 0) : 0);
        if (t.aberta) { e.andamento++; if (t.atrasada) e.atraso++; }
        else {
          e.concluidas++;
          if (t.inicio && t.fim) e.duracoes.push(dias(t.inicio, t.fim));
          if (t.prazo) { e.comPrazo++; if (!t.atrasada) e.noPrazo++; }
        }
      });
    });
    var etapas = ordem.map(function (k) {
      var e = mapa[k];
      var med = e.duracoes.length ? e.duracoes.reduce(function (a, b) { return a + b; }, 0) / e.duracoes.length : null;
      var posMed = e.pos.reduce(function (a, b) { return a + b; }, 0) / (e.pos.length || 1);
      return { nome: e.nome, andamento: e.andamento, atraso: e.atraso, concluidas: e.concluidas, tempo: med, pctPrazo: e.comPrazo ? e.noPrazo / e.comPrazo : null, pctAtraso: e.andamento ? e.atraso / e.andamento : 0, pos: posMed };
    }).sort(function (a, b) { return a.pos - b.pos; });

    // Analistas
    var am = {};
    sol.forEach(function (s) {
      s.tarefas.forEach(function (t) {
        if (!t.executor || CFG.etapasForaDaCarga.indexOf(t.etapa) > -1) return;
        var a = am[t.executor] || (am[t.executor] = { nome: t.executor, concluidas: 0, comVoce: 0, dur: [], noPrazo: 0, comPrazo: 0 });
        if (t.aberta) a.comVoce++;
        else { a.concluidas++; if (t.inicio && t.fim) a.dur.push(dias(t.inicio, t.fim)); if (t.prazo) { a.comPrazo++; if (!t.atrasada) a.noPrazo++; } }
      });
    });
    var analistas = Object.keys(am).map(function (k) {
      var a = am[k];
      return { nome: a.nome, concluidas: a.concluidas, comVoce: a.comVoce, tempo: a.dur.length ? a.dur.reduce(function (x, y) { return x + y; }, 0) / a.dur.length : null, pctPrazo: a.comPrazo ? a.noPrazo / a.comPrazo : null };
    }).sort(function (a, b) { return (b.concluidas + b.comVoce) - (a.concluidas + a.comVoce); });

    // Envelhecimento das abertas
    var faixas = [["Até 2 dias", 0, 2], ["3 a 7 dias", 2, 7], ["8 a 15 dias", 7, 15], ["Mais de 15", 15, 1e9]].map(function (f) {
      return { rot: f[0], q: abertas.filter(function (s) { var d = s.inicio ? dias(s.inicio, agora) : 0; return d > f[1] && d <= f[2] || (f[1] === 0 && d <= f[2]); }).length };
    });

    // Série temporal (dia / semana / mês conforme período)
    var R = Math.max(1, dias(de, ate)), passo = R <= 14 ? 1 : R <= 100 ? 7 : 30;
    var nBaldes = Math.ceil(R / passo), serie = [];
    for (var b = 0; b < nBaldes; b++) {
      var iniB = new Date(de.getTime() + b * passo * 86400000), fimB = new Date(Math.min(ate.getTime(), iniB.getTime() + passo * 86400000));
      serie.push({
        rot: passo === 30 ? iniB.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(". de ", "/").replace(".", "") : iniB.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        ab: sol.filter(function (s) { return s.inicio && s.inicio > iniB && s.inicio <= fimB; }).length,
        co: sol.filter(function (s) { return !s.ativo && !s.cancelada && s.fim && s.fim > iniB && s.fim <= fimB; }).length
      });
    }

    var tarefasConcl = 0, tarefasConclPrazo = 0, tarefasComPrazo = 0;
    sol.forEach(function (s) { s.tarefas.forEach(function (t) { if (!t.aberta) { tarefasConcl++; if (t.prazo) { tarefasComPrazo++; if (!t.atrasada) tarefasConclPrazo++; } } }); });

    return {
      consulta: consulta,
      kpis: {
        andamento: abertas.length,
        concluidas: concl.length,
        atraso: tarefasAbertasAtrasadas,
        ciclo: ciclos.length ? ciclos.reduce(function (a, b) { return a + b; }, 0) / ciclos.length : null
      },
      gauges: [
        { rot: "Tarefas no prazo", v: tarefasComPrazo ? tarefasConclPrazo / tarefasComPrazo : null, cor: "#fec53e" },
        { rot: "Concluídas", v: abertasNoPeriodo.length ? abertasNoPeriodo.filter(function (s) { return !s.ativo && !s.cancelada; }).length / abertasNoPeriodo.length : null, cor: "#a99cf0" },
        { rot: "Canceladas", v: (concl.length + canc.length) ? canc.length / (concl.length + canc.length) : null, cor: "#ff8a80" }
      ],
      etapas: etapas, analistas: analistas, faixas: faixas, serie: serie
    };
  }

  // ======================= CARGA =======================
  async function carregar(manterFiltros) {
    var proc = lista()[S.proc];
    S.carregando = true; S.erro = ""; S.aviso = ""; S.etapaSel = null;
    if (!manterFiltros) { S.filtros = {}; S.linhas = [""]; }
    desenhar();
    var agora = new Date(), de = new Date(Math.min(S.de.getTime(), agora - 90 * 86400000));
    S.janelaDe = de;
    try {
      if (!proc || !proc.flowId) throw new Error("Informe o código do processo no campo Código.");
      try {
        if (modoAutomatico(proc.flowId) && CFG.descobertaAutomatica && !S.descobertos[proc.flowId]) {
          try { S.descobertos[proc.flowId] = await descobrirCampos(proc, de, agora); } catch (e) { S.descobertos[proc.flowId] = []; }
        }
        S.brutos = await buscarRelatorio(proc, de, agora);
        S.fonte = "Relatório (" + CFG.urlRelatorio + ")";
      } catch (e) {
        if (e.status && e.status !== 429) {
          S.aviso = "O relatório não respondeu (" + e.message + "). Mostrando só as solicitações em que você participa.";
          S.brutos = await buscarLista(proc, de);
          S.fonte = "Lista /api/2/instances (só as suas)";
        } else throw e;
      }
      S.sol = normalizar(S.brutos);
      S.consultadoEm = new Date();
      if (modoAutomatico(proc.flowId)) S.camposAuto[proc.flowId] = classificar(S.descobertos[proc.flowId] || [], S.sol);
      if (S.brutos.length) atualizarNome(proc.flowId, pega(S.brutos[0], CAMPOS.processo));
      S.diag = montarDiagnostico(S.brutos);
      if (CFG.diagnostico) console.info("[Analytics Vitru] diagnóstico", S.diag);
    } catch (e) {
      S.erro = e.message || String(e);
      S.sol = []; S.brutos = [];
    }
    S.carregando = false;
    desenhar();
  }

  function montarDiagnostico(brutos) {
    if (!brutos.length) return { total: 0 };
    var i = brutos[0], tarefas = pega(i, CAMPOS.tarefas) || [];
    var concluida = brutos.find(function (b) { return (pega(b, CAMPOS.tarefas) || []).some(function (t) { return pega(t, CAMPOS.tFim); }); }) || i;
    var tc = (pega(concluida, CAMPOS.tarefas) || []).find(function (t) { return pega(t, CAMPOS.tFim); }) || tarefas[0] || {};
    return {
      total: brutos.length,
      camposSolicitacao: Object.keys(i),
      camposTarefa: Object.keys(tc),
      camposFormulario: (function () { var c = pega(i, CAMPOS.campos); return Array.isArray(c) ? c.map(function (x) { return x.name || x.fieldName || x.id; }) : c ? Object.keys(c) : []; })(),
      camposDescobertos: (S.descobertos[(lista()[S.proc] || {}).flowId] || []).length,
      camposDeCategoria: camposDoProcesso((lista()[S.proc] || {}).flowId).map(function (c) { return c.campo; }),
      executorEncontrado: !!nomeExecutor(pega(tc, CAMPOS.tExecutor)),
      prazoEncontrado: !!pega(tc, CAMPOS.tPrazo)
    };
  }

  // ======================= EXPORTAÇÃO =======================
  function carregarScript(src) {
    return new Promise(function (ok, falha) {
      var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = falha; document.head.appendChild(s);
    });
  }
  function linhasExport() {
    var c = calcular(), proc = lista()[S.proc];
    var cab = [["Painel de analytics - " + proc.nome], ["Período: " + rotuloPeriodo()], ["Exportado por " + usuarioLogado() + " em " + fmtDataHora(new Date()) + " - USO INTERNO"], []];
    var camposForm = camposDoProcesso(proc.flowId);
    if (temFiltros()) cab.splice(2, 0, ["Filtros: " + textoFiltros()]);
    var sol = cab.concat([["ID", "Início", "Fim", "Situação", "Etapa atual", "Em atraso"].concat(camposForm.map(function (c) { return c.rotulo; }))]).concat(filtrados().map(function (s) {
      return [s.id, fmtData(s.inicio), fmtData(s.fim), s.ativo ? "Em andamento" : s.cancelada ? "Cancelada" : "Concluída", s.etapaAtual, s.atrasada ? "Sim" : "Não"].concat(camposForm.map(function (c) { return valorCampo(s, c.campo); }));
    }));
    var dist = cab.concat([["Campo", "Valor", "Solicitações", "%", "Ciclo médio (dias)", "% com atraso"]]);
    camposForm.forEach(function (c) { distribuicao(c.campo).forEach(function (d) { dist.push([c.rotulo, d.valor, d.q, Math.round(d.pct * 100) + "%", d.ciclo == null ? "" : +d.ciclo.toFixed(2), Math.round(d.pctAtraso * 100) + "%"]); }); });
    var et = cab.concat([["Etapa", "Em andamento", "Em atraso", "Concluídas", "Tempo médio (dias)", "% no prazo"]]).concat(c.etapas.map(function (e) {
      return [e.nome, e.andamento, e.atraso, e.concluidas, e.tempo == null ? "" : +e.tempo.toFixed(2), e.pctPrazo == null ? "" : Math.round(e.pctPrazo * 100) + "%"];
    }));
    var an = cab.concat([["Analista", "Concluídas", "Com o analista", "Tempo médio (dias)", "% no prazo"]]).concat(c.analistas.map(function (a) {
      return [a.nome, a.concluidas, a.comVoce, a.tempo == null ? "" : +a.tempo.toFixed(2), a.pctPrazo == null ? "" : Math.round(a.pctPrazo * 100) + "%"];
    }));
    var ind = cab.concat([["Indicador", "Valor"], ["Em andamento", c.kpis.andamento], ["Concluídas no período", c.kpis.concluidas], ["Tarefas em atraso", c.kpis.atraso], ["Ciclo médio (dias)", c.kpis.ciclo == null ? "" : +c.kpis.ciclo.toFixed(2)]])
      .concat(c.gauges.map(function (g) { return [g.rot, g.v == null ? "" : Math.round(g.v * 100) + "%"]; }))
      .concat([[], ["Envelhecimento das abertas", ""]]).concat(c.faixas.map(function (f) { return [f.rot, f.q]; }));
    return { Solicitacoes: sol, Assuntos: dist, Etapas: et, Analistas: an, Indicadores: ind };
  }
  async function exportarExcel() {
    if (!S.sol.length) return avisar("Não há dados para exportar.");
    var abas = linhasExport(), proc = lista()[S.proc];
    var nome = "Analytics " + proc.nome + " " + new Date().toISOString().slice(0, 10);
    try {
      if (!window.XLSX) await carregarScript(CFG.xlsxCdn);
      var wb = window.XLSX.utils.book_new();
      Object.keys(abas).forEach(function (k) { window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(abas[k]), k); });
      window.XLSX.writeFile(wb, nome + ".xlsx");
    } catch (e) {
      // Sem acesso ao CDN: gera CSV das solicitações (abre no Excel).
      var csv = abas.Solicitacoes.map(function (l) { return l.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
      a.download = nome + ".csv"; a.click();
      avisar("Não consegui carregar o gerador de Excel; baixei em CSV.");
    }
  }
  function exportarPdf() {
    if (!S.sol.length) return avisar("Não há dados para exportar.");
    var r = raiz.querySelector(".va-print-cab");
    r.textContent = lista()[S.proc].nome + " · " + rotuloPeriodo() + (temFiltros() ? " · " + textoFiltros() : "") + " · exportado por " + usuarioLogado() + " em " + fmtDataHora(new Date()) + " · uso interno";
    document.documentElement.classList.add("va-imprimindo");
    setTimeout(function () { window.print(); document.documentElement.classList.remove("va-imprimindo"); }, 50);
  }
  function avisar(t) { S.toast = t; desenhar(); clearTimeout(avisar._t); avisar._t = setTimeout(function () { S.toast = ""; desenhar(); }, 3500); }

  // ======================= DESENHO =======================
  function estilos() {
    if (document.getElementById("va-estilos")) return;
    var css = [
      "#vitru-analytics{position:fixed;inset:0;z-index:99999;overflow:auto;font-family:Inter,Segoe UI,system-ui,sans-serif;color:#f4f2fb;background:radial-gradient(ellipse 60% 55% at 50% 40%,#2b2452 0%,#1d1934 45%,#0f0c1f 100%)}",
      "#vitru-analytics *{box-sizing:border-box}",
      "#vitru-analytics .va-wrap{max-width:1600px;margin:0 auto;padding:18px 22px 28px}",
      "#vitru-analytics .va-cab{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:14px 18px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(254,197,62,.28);box-shadow:0 10px 30px rgba(0,0,0,.35);margin-bottom:10px}",
      "#vitru-analytics h1{margin:0;font-size:21px;font-weight:700}",
      "#vitru-analytics h2{margin:0 0 8px;font-size:14px;font-weight:600}",
      "#vitru-analytics .va-sub{font-size:12px;color:#c9c3e6}",
      "#vitru-analytics select,#vitru-analytics .va-btn{height:40px;border-radius:10px;font:600 13px Inter,Segoe UI,sans-serif;cursor:pointer}",
      "#vitru-analytics select{min-width:240px;padding:0 10px;border:1px solid rgba(254,197,62,.45);background:#241f42;color:#fff}",
      "#vitru-analytics .va-btn{padding:0 14px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#e9e5fa}",
      "#vitru-analytics .va-btn:hover{background:rgba(254,197,62,.16)}",
      "#vitru-analytics .va-btn.on{background:#fec53e;color:#1d1934;border-color:#fec53e}",
      "#vitru-analytics .va-btn.pri{background:#fec53e;color:#1d1934;border:0;box-shadow:0 6px 18px rgba(254,197,62,.35)}",
      "#vitru-analytics .va-btn.out{border-color:rgba(254,197,62,.6);color:#fec53e}",
      "#vitru-analytics .va-status{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12px;color:#a9a2cf;margin:0 4px 14px}",
      "#vitru-analytics .va-tag{padding:3px 10px;border-radius:999px;background:rgba(254,197,62,.14);color:#fec53e;border:1px solid rgba(254,197,62,.4)}",
      "#vitru-analytics .va-alerta{padding:10px 14px;border-radius:12px;background:rgba(200,48,42,.18);border:1px solid #c8302a;color:#ffd6d2;font-size:13px;margin-bottom:12px}",
      "#vitru-analytics .va-grade{display:flex;flex-wrap:wrap;gap:16px;align-items:stretch}",
      "#vitru-analytics .va-col{flex:1 1 320px;max-width:390px;min-width:0;display:flex;flex-direction:column;gap:16px}",
      "#vitru-analytics .va-centro{flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:14px}",
      "#vitru-analytics .va-card{padding:15px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);box-shadow:0 14px 32px rgba(0,0,0,.4);transition:box-shadow .2s}",
      "#vitru-analytics .va-card:hover{box-shadow:0 18px 40px rgba(0,0,0,.45),0 0 0 1px rgba(254,197,62,.35) inset}",
      "#vitru-analytics .va-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}",
      "#vitru-analytics .va-kpi{padding:13px 15px;border-radius:14px;background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 28px rgba(0,0,0,.4),0 2px 0 rgba(255,255,255,.08) inset}",
      "#vitru-analytics .va-kpi small{display:block;font-size:11px;color:#c9c3e6;text-transform:uppercase;letter-spacing:.8px}",
      "#vitru-analytics .va-kpi b{display:block;font-size:28px;margin-top:4px}",
      "#vitru-analytics .va-palco{position:relative;height:540px;border-radius:20px;background:rgba(255,255,255,.03);border:1px solid rgba(254,197,62,.22);box-shadow:0 20px 50px rgba(0,0,0,.45) inset;overflow:hidden;perspective:1100px}",
      "#vitru-analytics .va-cena{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .25s ease-out}",
      "#vitru-analytics .va-plat{position:absolute;left:50%;top:72%;width:420px;height:420px;margin:-210px 0 0 -210px;transform:rotateX(72deg);transform-style:preserve-3d}",
      "#vitru-analytics .va-r1{position:absolute;inset:0;border-radius:50%;border:2px dashed rgba(254,197,62,.55);box-shadow:0 0 40px rgba(254,197,62,.25);animation:va-gira 26s linear infinite}",
      "#vitru-analytics .va-r2{position:absolute;inset:50px;border-radius:50%;border:6px solid rgba(169,156,240,.35);border-top-color:#fec53e;animation:va-gira 40s linear infinite reverse}",
      "#vitru-analytics .va-r3{position:absolute;inset:110px;border-radius:50%;background:radial-gradient(circle,rgba(254,197,62,.55),rgba(254,197,62,0) 70%)}",
      "#vitru-analytics .va-cubo{position:absolute;left:50%;top:54%;width:130px;height:130px;margin:-65px 0 0 -65px;transform-style:preserve-3d;animation:va-cubo 18s linear infinite}",
      "#vitru-analytics .va-face{position:absolute;inset:0;background:linear-gradient(145deg,rgba(254,197,62,.30),rgba(169,156,240,.16));border:1.5px solid rgba(254,197,62,.75);box-shadow:0 0 24px rgba(254,197,62,.35) inset;display:flex;align-items:center;justify-content:center}",
      "#vitru-analytics .va-face img{width:50px;height:50px;object-fit:contain;opacity:.9}",
      "#vitru-analytics .va-no{position:absolute;transform:translate(-50%,-50%);min-width:140px;max-width:180px;padding:9px 13px;border-radius:14px;cursor:pointer;text-align:left;color:#fff;background:#221d3d;border:1px solid rgba(255,255,255,.18);box-shadow:0 14px 30px rgba(0,0,0,.45);font:inherit;transition:transform .2s,border-color .2s}",
      "#vitru-analytics .va-no:hover{transform:translate(-50%,-50%) translateY(-4px);border-color:#fec53e}",
      "#vitru-analytics .va-no.sel{background:#3d3424;border-color:#fec53e}",
      "#vitru-analytics .va-no small{display:block;font-size:11px;color:#c9c3e6}",
      "#vitru-analytics .va-no strong{display:block;font-size:13px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      "#vitru-analytics .va-no em{font-style:normal;font-size:21px;font-weight:700;color:#fec53e}",
      "#vitru-analytics .va-pill{display:inline-block;margin-top:5px;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#c8302a;color:#fff}",
      "#vitru-analytics table{width:100%;border-collapse:collapse;font-size:12px}",
      "#vitru-analytics th{color:#a9a2cf;font-weight:500;text-align:left;padding:6px 4px}",
      "#vitru-analytics td{padding:8px 4px;border-top:1px solid rgba(255,255,255,.08)}",
      "#vitru-analytics .num{text-align:right}",
      "#vitru-analytics .va-barra{height:6px;border-radius:3px;background:rgba(255,255,255,.1)}",
      "#vitru-analytics .va-barra i{display:block;height:6px;border-radius:3px}",
      "#vitru-analytics .va-det{display:flex;flex-wrap:wrap;gap:22px;align-items:center;padding:15px 20px;border-radius:16px;background:linear-gradient(120deg,rgba(254,197,62,.14),rgba(255,255,255,.04));border:1px solid rgba(254,197,62,.35)}",
      "#vitru-analytics .va-det small{display:block;font-size:11px;color:#c9c3e6}",
      "#vitru-analytics .va-det b{font-size:19px}",
      "#vitru-analytics .va-diag{font:12px/1.5 Consolas,monospace;color:#c9c3e6;white-space:pre-wrap;word-break:break-word}",
      "#vitru-analytics .va-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:12px 18px;border-radius:12px;background:#fec53e;color:#1d1934;font-weight:600;font-size:13px;box-shadow:0 12px 30px rgba(0,0,0,.45)}",
      "#vitru-analytics .va-carregando{display:flex;align-items:center;justify-content:center;height:100%;font-size:15px;color:#c9c3e6}",
      "#vitru-analytics .va-print-cab{display:none}",
      "@keyframes va-gira{to{transform:rotateZ(360deg)}}",
      "@keyframes va-cubo{from{transform:rotateX(-22deg) rotateY(0)}to{transform:rotateX(-22deg) rotateY(360deg)}}",
      "@media (prefers-reduced-motion:reduce){#vitru-analytics .va-r1,#vitru-analytics .va-r2,#vitru-analytics .va-cubo{animation:none}}",
      "@media print{html.va-imprimindo body>*:not(#vitru-analytics){display:none!important}html.va-imprimindo #vitru-analytics{position:static;overflow:visible;-webkit-print-color-adjust:exact;print-color-adjust:exact}html.va-imprimindo #vitru-analytics .va-noprint{display:none!important}html.va-imprimindo #vitru-analytics .va-print-cab{display:block;font-size:12px;margin:0 0 8px;color:#fec53e}html.va-imprimindo #vitru-analytics .va-cubo,html.va-imprimindo #vitru-analytics .va-r1,html.va-imprimindo #vitru-analytics .va-r2{animation:none}@page{size:landscape;margin:8mm}}"
    ].join("\n");
    var st = document.createElement("style"); st.id = "va-estilos"; st.textContent = css; document.head.appendChild(st);
  }

  function svgBarras(serie, largura) {
    var W = largura || 330, H = 150, base = 166, dx = 5, dy = 4;
    var bw = Math.max(4, Math.min(W > 400 ? 22 : 12, ((W - 40) / Math.max(1, serie.length) - 8 - dx) / 2));
    var max = Math.max(1, Math.max.apply(null, serie.map(function (s) { return Math.max(s.ab, s.co); }))) * 1.15;
    var passo = (W - 40) / serie.length, out = "";
    for (var g = 0; g <= 3; g++) {
      var v = Math.round(max / 3 * g), y = base - v / max * H;
      out += '<line x1="28" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="rgba(255,255,255,.08)"/><text x="22" y="' + (y + 3) + '" fill="#8f88b8" font-size="9" text-anchor="end">' + v + "</text>";
    }
    serie.forEach(function (s, i) {
      var x0 = 34 + i * passo + (passo - (bw * 2 + 4) - dx) / 2;
      [[s.ab, "#fec53e", "#c9952a", "#ffe19a"], [s.co, "#a99cf0", "#7a6cc6", "#d2c9ff"]].forEach(function (sr, j) {
        var x = x0 + j * (bw + 4), h = sr[0] / max * H, y = base - h;
        out += '<polygon points="' + (x + bw) + "," + y + " " + (x + bw + dx) + "," + (y - dy) + " " + (x + bw + dx) + "," + (base - dy) + " " + (x + bw) + "," + base + '" fill="' + sr[2] + '"/>';
        out += '<polygon points="' + x + "," + y + " " + (x + dx) + "," + (y - dy) + " " + (x + bw + dx) + "," + (y - dy) + " " + (x + bw) + "," + y + '" fill="' + sr[3] + '"/>';
        out += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" fill="' + sr[1] + '"><title>' + (j ? "Concluídas" : "Abertas") + ": " + sr[0] + "</title></rect>";
      });
      var pula = Math.ceil(serie.length / (W > 400 ? 16 : 7));
      if (i % pula === 0) out += '<text x="' + (x0 + bw + 2) + '" y="184" fill="#a9a2cf" font-size="9" text-anchor="middle">' + esc(s.rot) + "</text>";
    });
    return '<svg viewBox="0 0 ' + (W + 4) + ' 190" style="width:100%;height:auto" role="img" aria-label="Abertas e concluídas por período">' + out + "</svg>";
  }

  function gauge(g) {
    var C = 2 * Math.PI * 34, pct = g.v == null ? 0 : g.v;
    return '<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><svg viewBox="0 0 90 90" width="84" height="84" style="filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))" role="img" aria-label="' + esc(g.rot) + '"><circle cx="45" cy="45" r="34" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="9"/><circle cx="45" cy="45" r="34" fill="none" stroke="' + g.cor + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + pct * C + " " + C + '" transform="rotate(-90 45 45)"/><text x="45" y="50" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">' + (g.v == null ? "–" : Math.round(pct * 100) + "%") + '</text></svg><span style="font-size:12px;color:#c9c3e6;text-align:center">' + esc(g.rot) + "</span></div>";
  }

  function cena(etapas) {
    var lista = etapas.slice(0, 8), k = lista.length, nos = "", linhas = "";
    lista.forEach(function (e, i) {
      var ang = Math.PI + (k > 1 ? i / (k - 1) : 0.5) * Math.PI;
      var x = 50 + Math.cos(ang) * 38, y = 56 + Math.sin(ang) * 34 + ((i === 0 || i === k - 1) && k > 2 ? 16 : 0);
      var sel = S.etapaSel === e.nome;
      linhas += '<line x1="50" y1="56" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + (sel ? "#fec53e" : "rgba(254,197,62,.35)") + '" stroke-width="0.25" stroke-dasharray="1 0.8"/>';
      nos += '<button class="va-no' + (sel ? " sel" : "") + '" data-etapa="' + esc(e.nome) + '" aria-pressed="' + sel + '" style="left:' + x.toFixed(1) + "%;top:" + y.toFixed(1) + '%"><small>Etapa ' + (i + 1) + '</small><strong title="' + esc(e.nome) + '">' + esc(e.nome) + '</strong><span><em>' + fmtInt(e.andamento) + '</em> <span style="font-size:11px;color:#c9c3e6">em andamento</span></span>' + (e.atraso ? '<br><span class="va-pill">' + fmtInt(e.atraso) + " em atraso</span>" : "") + "</button>";
    });
    var faces = ["rotateY(0deg)", "rotateY(90deg)", "rotateY(180deg)", "rotateY(-90deg)", "rotateX(90deg)", "rotateX(-90deg)"].map(function (t) {
      return '<div class="va-face" style="transform:' + t + ' translateZ(65px)"><img src="' + CFG.asterisco + '" alt=""></div>';
    }).join("");
    return '<div class="va-cena"><svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">' + linhas + '</svg><div class="va-plat" aria-hidden="true"><div class="va-r1"></div><div class="va-r2"></div><div class="va-r3"></div></div><div class="va-cubo" aria-hidden="true">' + faces + "</div>" + nos + "</div>";
  }

  function desenhar() {
    if (!raiz) return;
    var proc = lista()[S.proc] || { nome: "—" };
    var opcoes = lista().map(function (p, i) { return '<option value="' + i + '"' + (i === S.proc ? " selected" : "") + ">" + esc(p.nome) + "</option>"; }).join("");
    var chips = [7, 30, 90].map(function (d) { return '<button class="va-btn' + (d === S.periodo ? " on" : "") + '" data-periodo="' + d + '">' + d + " dias</button>"; }).join("") +
      '<button class="va-btn' + (S.periodo === "custom" ? " on" : "") + '" data-acao="personalizado">Personalizado</button>';
    var cab = '<div class="va-cab"><img src="' + CFG.asterisco + '" alt="Vitru" width="36" height="36" style="object-fit:contain"><div style="margin-right:auto"><h1>Analytics de processos</h1><div class="va-sub">Automação de Processos Vitru · dados do Zeev</div></div>' +
      '<label class="va-sub va-noprint" style="display:flex;flex-direction:column;gap:4px;text-transform:uppercase;letter-spacing:.8px;font-size:11px">Processo<select data-acao="processo">' + opcoes + "</select></label>" +
      '<form class="va-noprint" data-acao="codigo" style="display:flex;flex-direction:column;gap:4px;align-self:flex-end"><label for="va-codigo" class="va-sub" style="text-transform:uppercase;letter-spacing:.8px;font-size:11px">Código</label><div style="display:flex;gap:6px"><input id="va-codigo" name="codigo" inputmode="numeric" pattern="[0-9]*" placeholder="Ex.: 106" style="width:90px;height:40px;padding:0 10px;border-radius:10px;border:1px solid rgba(254,197,62,.45);background:#241f42;color:#fff;font:600 13px Inter,Segoe UI,sans-serif"><button class="va-btn" type="submit">Abrir</button></div></form>' +
      '<div class="va-noprint" style="display:flex;gap:8px;align-self:flex-end"><button class="va-btn out" data-acao="excel">Dados em Excel</button><button class="va-btn pri" data-acao="pdf">Gráficos em PDF</button><button class="va-btn" data-acao="fechar" aria-label="Fechar painel">✕</button></div></div>';
    var status = '<div class="va-print-cab"></div><div class="va-status"><span class="va-tag">Teste · v' + CFG.versao + "</span>" +
      (S.consultadoEm ? "<span>Dados consultados em " + fmtDataHora(S.consultadoEm) + "</span><span>" + fmtInt(S.sol.length) + " solicitações</span><span>Fonte: " + esc(S.fonte) + "</span>" : "") +
      '<button class="va-btn va-noprint" data-acao="recarregar" style="height:30px;font-size:12px">Atualizar</button></div>';
    var barraFiltros = filtrosHtml(chips);
    var alertas = (S.erro ? '<div class="va-alerta" role="alert">Erro: ' + esc(S.erro) + "</div>" : "") + (S.aviso ? '<div class="va-alerta" style="background:rgba(254,197,62,.12);border-color:#fec53e;color:#ffe6a8">' + esc(S.aviso) + "</div>" : "");

    if (S.carregando || !S.sol.length) {
      raiz.innerHTML = '<div class="va-wrap">' + cab + status + barraFiltros + alertas + '<div class="va-palco"><div class="va-carregando">' + (S.carregando ? "Buscando as solicitações de " + esc(proc.nome) + "…" : "Nenhuma solicitação encontrada para " + esc(proc.nome) + " no período.") + "</div></div>" + diagHtml() + "</div>" + toastHtml();
      return;
    }

    var c = calcular();
    if (!S.etapaSel && c.etapas.length) S.etapaSel = (c.etapas.slice().sort(function (a, b) { return b.atraso - a.atraso; })[0]).nome;
    var et = c.etapas.find(function (e) { return e.nome === S.etapaSel; }) || c.etapas[0] || { nome: "—" };
    var resp = {};
    S.sol.forEach(function (s) { s.tarefas.forEach(function (t) { if (t.aberta && t.etapa === et.nome && t.executor) resp[t.executor] = (resp[t.executor] || 0) + 1; }); });
    var respTop = Object.keys(resp).sort(function (a, b) { return resp[b] - resp[a]; })[0];

    var kpis = '<div class="va-kpis">' +
      kpi("Em andamento", fmtInt(c.kpis.andamento), "solicitações abertas", "#fff") +
      kpi("Concluídas", fmtInt(c.kpis.concluidas), "no período", "#a99cf0") +
      kpi("Em atraso", fmtInt(c.kpis.atraso), "tarefas vencidas abertas", "#ff8a80") +
      kpi("Ciclo médio", fmt1(c.kpis.ciclo) + " d", "da abertura ao fim", "#fec53e") + "</div>";
    var barras = '<section class="va-card"><h2>Abertas x concluídas</h2>' + svgBarras(c.serie) + '<div class="va-sub" style="display:flex;gap:14px"><span>■ <span style="color:#fec53e">Abertas</span></span><span>■ <span style="color:#a99cf0">Concluídas</span></span></div></section>';
    var maxF = Math.max(1, Math.max.apply(null, c.faixas.map(function (f) { return f.q; })));
    var idade = '<section class="va-card"><h2>Há quanto tempo estão abertas</h2>' + c.faixas.map(function (f, i) {
      return '<div style="display:flex;align-items:center;gap:8px;margin:7px 0;font-size:12px"><span style="width:86px;color:#c9c3e6">' + f.rot + '</span><div class="va-barra" style="flex:1"><i style="width:' + (f.q / maxF * 100) + "%;background:" + ["#7fd1a3", "#fec53e", "#ff9f6b", "#ff6b5e"][i] + '"></i></div><b style="width:34px;text-align:right">' + fmtInt(f.q) + "</b></div>";
    }).join("") + "</section>";

    var palco = '<div class="va-palco" data-palco="1"><div style="position:absolute;top:14px;left:18px;right:18px;display:flex;justify-content:space-between;z-index:3"><div><div class="va-sub" style="text-transform:uppercase;letter-spacing:1px;font-size:11px">Etapas do fluxo</div><div style="font-size:19px;font-weight:700">' + esc(proc.nome) + '</div></div></div>' + cena(c.etapas) + '<div class="va-sub va-noprint" style="position:absolute;bottom:12px;left:18px;z-index:3;font-size:11px;color:#8f88b8">Passe o mouse para girar a cena · clique numa etapa para ver o detalhe' + (c.etapas.length > 8 ? " · mostrando 8 de " + c.etapas.length + " etapas (todas na tabela)" : "") + "</div></div>";
    var det = '<div class="va-det"><div style="margin-right:auto"><small style="text-transform:uppercase;letter-spacing:.8px">Etapa selecionada</small><b>' + esc(et.nome) + "</b></div>" +
      "<div><small>Em andamento</small><b>" + fmtInt(et.andamento) + "</b></div><div><small>Tempo médio</small><b>" + fmt1(et.tempo) + " d</b></div><div><small>Em atraso</small><b style=\"color:#ff8a80\">" + fmtInt(et.atraso) + "</b></div><div><small>No prazo</small><b>" + (et.pctPrazo == null ? "–" : Math.round(et.pctPrazo * 100) + "%") + "</b></div><div><small>Mais tarefas abertas com</small><b style=\"font-size:14px\">" + esc(respTop || "—") + "</b></div></div>";

    var gauges = '<section class="va-card"><h2>Indicadores do período</h2><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + c.gauges.map(gauge).join("") + "</div></section>";
    var rank = c.etapas.slice().sort(function (a, b) { return b.pctAtraso - a.pctAtraso || b.andamento - a.andamento; });
    var gargalos = '<section class="va-card"><h2>Gargalos por etapa</h2><div class="va-sub" style="margin-bottom:8px">Ordenado pelo % em atraso das abertas</div><table><thead><tr><th>Etapa</th><th class="num">Andam.</th><th class="num">Tempo</th><th style="width:90px">Atraso</th></tr></thead><tbody>' + rank.map(function (e) {
      var p = Math.round(e.pctAtraso * 100), cor = e.pctAtraso > 0.15 ? "#ff6b5e" : e.pctAtraso > 0 ? "#fec53e" : "#7fd1a3";
      return '<tr><td>' + esc(e.nome) + '</td><td class="num">' + fmtInt(e.andamento) + '</td><td class="num">' + fmt1(e.tempo) + ' d</td><td><div style="display:flex;align-items:center;gap:6px"><div class="va-barra" style="flex:1"><i style="width:' + Math.max(4, Math.min(100, p / 0.3)) + "%;background:" + cor + '"></i></div><span style="width:30px;text-align:right">' + p + "%</span></div></td></tr>";
    }).join("") + "</tbody></table></section>";
    var analistas = '<section class="va-card"><h2>Carga por analista</h2><div class="va-sub" style="margin-bottom:8px">Na versão final, visível só para o grupo "- Equipe"</div>' + (c.analistas.length ? '<table><thead><tr><th>Analista</th><th class="num">Concl.</th><th class="num">Abertas</th><th class="num">Tempo</th><th class="num">No prazo</th></tr></thead><tbody>' + c.analistas.slice(0, 12).map(function (a) {
      return "<tr><td>" + esc(a.nome) + '</td><td class="num">' + fmtInt(a.concluidas) + '</td><td class="num">' + fmtInt(a.comVoce) + '</td><td class="num">' + fmt1(a.tempo) + ' d</td><td class="num">' + (a.pctPrazo == null ? "–" : Math.round(a.pctPrazo * 100) + "%") + "</td></tr>";
    }).join("") + "</tbody></table>" : '<div class="va-sub">A API não devolveu o executor das tarefas. Confira o quadro Diagnóstico.</div>') + "</section>";

    raiz.innerHTML = '<div class="va-wrap">' + cab + status + barraFiltros + alertas + resultadoHtml(c) + '<div class="va-grade"><div class="va-col">' + kpis + barras + idade + '</div><div class="va-centro">' + palco + det + '</div><div class="va-col">' + gauges + gargalos + analistas + "</div></div>" + assuntosHtml() + diagHtml() + "</div>" + toastHtml();
  }
  // Recarrega só se o novo período começa antes do que já foi buscado.
  function aplicarPeriodo() {
    if (!S.janelaDe || S.de < S.janelaDe) carregar(true); else desenhar();
  }
  function dataInput(d) { var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); }
  function filtrosHtml(chips) {
    var cs = lista()[S.proc] ? camposDoProcesso(lista()[S.proc].flowId) : [];
    var est = "height:38px;padding:0 10px;border-radius:10px;border:1px solid rgba(254,197,62,.45);background:#241f42;color:#fff;font:600 13px Inter,Segoe UI,sans-serif";
    var datas = (S.datasAbertas || S.periodo === "custom") ? '<form data-acao="datas" style="display:flex;gap:6px;align-items:flex-end;flex-wrap:wrap"><label class="va-sub" style="display:flex;flex-direction:column;gap:4px;font-size:11px">De<input type="date" name="de" value="' + dataInput(S.de) + '" style="' + est + '"></label><label class="va-sub" style="display:flex;flex-direction:column;gap:4px;font-size:11px">Até<input type="date" name="ate" value="' + dataInput(S.ate) + '" style="' + est + '"></label><button class="va-btn" type="submit" style="height:38px">Aplicar</button></form>' : "";
    // Construtor de filtros: Campo 1, Campo 2... cada um com a escolha do campo e do valor.
    var usados = S.linhas.filter(Boolean);
    var selects = S.sol.length && cs.length ? S.linhas.map(function (campo, i) {
      var opcCampos = '<option value="">Escolha o campo</option>' + cs.filter(function (c) { return c.campo === campo || usados.indexOf(c.campo) < 0; }).map(function (c) {
        return '<option value="' + esc(c.campo) + '"' + (c.campo === campo ? " selected" : "") + ">" + esc(c.rotulo) + "</option>";
      }).join("");
      var atual = campo ? S.filtros[campo] || "" : "";
      var vals = campo ? valoresDoCampo(campo) : [];
      if (atual && !vals.some(function (v) { return v.valor === atual; })) vals.unshift({ valor: atual, q: 0 });
      var selValor = '<select data-linha-valor="' + i + '" aria-label="Valor do campo ' + (i + 1) + '"' + (campo ? "" : " disabled") + ' style="' + est + ";min-width:170px;max-width:240px" + (atual ? ";border-color:#fec53e;background:#3d3424" : "") + '"><option value="">Todos</option>' + vals.map(function (v) { return '<option value="' + esc(v.valor) + '"' + (v.valor === atual ? " selected" : "") + ">" + esc(v.valor) + " (" + v.q + ")</option>"; }).join("") + "</select>";
      return '<div style="display:flex;flex-direction:column;gap:4px"><span class="va-sub" style="font-size:11px">Campo ' + (i + 1) + '</span><div style="display:flex;gap:6px"><select data-linha-campo="' + i + '" aria-label="Campo ' + (i + 1) + '" style="' + est + ';min-width:160px;max-width:220px">' + opcCampos + "</select>" + selValor +
        (S.linhas.length > 1 ? '<button class="va-btn" data-acao="remover-linha" data-i="' + i + '" aria-label="Remover campo ' + (i + 1) + '" style="height:38px;padding:0 10px">✕</button>' : "") + "</div></div>";
    }).join("") + (S.linhas.length < 4 && usados.length < cs.length ? '<button class="va-btn" data-acao="adicionar-linha" style="height:38px">+ Campo</button>' : "") : (S.sol.length ? '<span class="va-sub">Nenhum campo de categoria encontrado neste processo. Configure em "Configurar campos", no fim da página.</span>' : "");
    return '<section class="va-card va-noprint" style="margin-bottom:14px;padding:12px 15px"><div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end">' +
      '<div style="display:flex;flex-direction:column;gap:4px"><span class="va-sub" style="font-size:11px">Período</span><div role="group" aria-label="Período" style="display:flex;gap:6px;flex-wrap:wrap">' + chips + "</div></div>" + datas + selects +
      (temFiltros() ? '<button class="va-btn" data-acao="limpar-filtro" style="height:38px">Limpar filtros</button>' : "") + "</div></section>";
  }
  function resultadoHtml(c) {
    var q = c.consulta;
    var desc = (temFiltros() ? textoFiltros() : "Todas as solicitações") + " · " + rotuloPeriodo();
    var mini = [["Em andamento", fmtInt(q.andamento), "#fff"], ["Concluídas", fmtInt(q.concluidas), "#a99cf0"], ["Canceladas", fmtInt(q.canceladas), "#c9c3e6"], ["Ciclo médio", fmt1(q.ciclo) + " d", "#fec53e"], ["Com atraso", Math.round(q.pctAtraso * 100) + "%", "#ff8a80"]]
      .map(function (m) { return '<div><small style="display:block;font-size:11px;color:#c9c3e6">' + m[0] + '</small><b style="font-size:19px;color:' + m[2] + '">' + m[1] + "</b></div>"; }).join("");
    var serie = c.serie.map(function (s) { return { rot: s.rot, ab: s.ab, co: s.co }; });
    return '<section class="va-card" style="margin-bottom:16px;display:flex;flex-wrap:wrap;gap:22px;align-items:center;background:linear-gradient(120deg,rgba(254,197,62,.12),rgba(255,255,255,.04));border-color:rgba(254,197,62,.35)">' +
      '<div style="flex:1 1 300px;min-width:0"><div class="va-sub" style="text-transform:uppercase;letter-spacing:.8px;font-size:11px">Resultado da consulta</div><div style="display:flex;align-items:baseline;gap:10px;margin:4px 0"><span style="font-size:46px;font-weight:700;color:#fec53e;line-height:1">' + fmtInt(q.total) + '</span><span style="font-size:15px">solicitações abertas</span></div><div class="va-sub" style="font-size:13px">' + esc(desc) + '</div><div style="display:flex;flex-wrap:wrap;gap:20px;margin-top:14px">' + mini + "</div></div>" +
      '<div style="flex:2 1 460px;min-width:0">' + svgBarras(serie, 720) + '<div class="va-sub" style="display:flex;gap:14px"><span>■ <span style="color:#fec53e">Abertas</span></span><span>■ <span style="color:#a99cf0">Concluídas</span></span></div></div></section>';
  }
  function kpi(r, v, s, cor) { return '<div class="va-kpi"><small>' + r + '</small><b style="color:' + cor + '">' + v + '</b><span class="va-sub">' + s + "</span></div>"; }
  function toastHtml() { return S.toast ? '<div class="va-toast" role="status">' + esc(S.toast) + "</div>" : ""; }
  function diagHtml() {
    if (!CFG.diagnostico || !S.diag) return "";
    return '<details class="va-card va-noprint" style="margin-top:16px"><summary style="cursor:pointer;font-weight:600">Diagnóstico da API (só nomes de campos, sem valores)</summary><div class="va-diag">' + esc(JSON.stringify(S.diag, null, 2)) + "</div></details>";
  }

  // ======================= EVENTOS =======================
  function ligar() {
    raiz.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      if (b.dataset.periodo) { definirDias(+b.dataset.periodo); S.datasAbertas = false; S.etapaSel = null; aplicarPeriodo(); return; }
      if (b.dataset.campoAba) { S.campoAba = b.dataset.campoAba; desenhar(); return; }
      if (b.dataset.valor !== undefined) {
        if (S.filtros[S.campoAba] === b.dataset.valor) delete S.filtros[S.campoAba];
        else {
          S.filtros[S.campoAba] = b.dataset.valor;
          if (S.linhas.indexOf(S.campoAba) < 0) {
            var vazia = S.linhas.indexOf("");
            if (vazia > -1) S.linhas[vazia] = S.campoAba; else S.linhas.push(S.campoAba);
          }
        }
        S.etapaSel = null; desenhar(); return;
      }
      if (b.dataset.etapa) { S.etapaSel = b.dataset.etapa; desenhar(); return; }
      var a = b.dataset.acao;
      if (a === "fechar") fechar();
      else if (a === "excel") exportarExcel();
      else if (a === "pdf") exportarPdf();
      else if (a === "recarregar") carregar();
      else if (a === "limpar-filtro") { S.filtros = {}; S.linhas = [""]; S.etapaSel = null; desenhar(); }
      else if (a === "adicionar-linha") { S.linhas.push(""); desenhar(); }
      else if (a === "remover-linha") { var rm = S.linhas.splice(+b.dataset.i, 1)[0]; if (rm) delete S.filtros[rm]; if (!S.linhas.length) S.linhas = [""]; S.etapaSel = null; desenhar(); }
      else if (a === "personalizado") { S.datasAbertas = !S.datasAbertas; desenhar(); }
    });
    raiz.addEventListener("change", function (ev) {
      if (ev.target.dataset.linhaCampo !== undefined) {
        var i = +ev.target.dataset.linhaCampo, antigo = S.linhas[i];
        if (antigo) delete S.filtros[antigo];
        S.linhas[i] = ev.target.value;
        if (ev.target.value) S.campoAba = ev.target.value;
        S.etapaSel = null; desenhar(); return;
      }
      if (ev.target.dataset.linhaValor !== undefined) {
        var c2 = S.linhas[+ev.target.dataset.linhaValor];
        if (c2) { if (ev.target.value) S.filtros[c2] = ev.target.value; else delete S.filtros[c2]; }
        S.etapaSel = null; desenhar(); return;
      }
      if (ev.target.dataset.filtro) {
        var campo = ev.target.dataset.filtro, v = ev.target.value;
        if (v) S.filtros[campo] = v; else delete S.filtros[campo];
        S.etapaSel = null; desenhar(); return;
      }
      if (ev.target.dataset.acao === "processo") { S.proc = +ev.target.value; marcarEndereco(lista()[S.proc].flowId); carregar(); }
    });
    raiz.addEventListener("submit", function (ev) {
      if (ev.target.dataset.acao !== "codigo") return;
      ev.preventDefault();
      selecionarCodigo(ev.target.elements.codigo.value);
    });
    raiz.addEventListener("submit", function (ev) {
      if (ev.target.dataset.acao !== "datas") return;
      ev.preventDefault();
      var f = ev.target.elements, d1 = f.de.value, d2 = f.ate.value;
      if (!d1 || !d2) return avisar("Preencha as duas datas.");
      var de = new Date(d1 + "T00:00:00"), ate = new Date(d2 + "T23:59:59");
      if (de > ate) return avisar("A data inicial é depois da final.");
      S.periodo = "custom"; S.de = de; S.ate = ate; S.etapaSel = null;
      aplicarPeriodo();
    });
    raiz.addEventListener("submit", function (ev) {
      if (ev.target.dataset.acao !== "campos") return;
      ev.preventDefault();
      var txt = ev.target.elements.lista.value, flow = lista()[S.proc].flowId;
      var novos = txt.split(/[,;\n]/).map(function (x) { return x.trim().replace(/^inp/, ""); }).filter(Boolean).map(function (x) {
        var p = x.split("="); return { campo: p[0].trim(), rotulo: (p[1] || p[0]).trim() };
      });
      try {
        if (novos.length) localStorage.setItem(CHAVE + ":campos:" + flow, JSON.stringify(novos));
        else { localStorage.removeItem(CHAVE + ":campos:" + flow); localStorage.removeItem(CHAVE + ":auto:" + flow); delete S.descobertos[flow]; }
      } catch (e) {}
      S.campoAba = null; S.filtros = {}; S.linhas = [""];
      carregar();
    });
    raiz.addEventListener("pointermove", function (ev) {
      var p = ev.target.closest && ev.target.closest("[data-palco]");
      if (!p) return;
      var r = p.getBoundingClientRect(), c = p.querySelector(".va-cena");
      if (c) c.style.transform = "rotateX(" + (-((ev.clientY - r.top) / r.height - 0.5) * 10) + "deg) rotateY(" + (((ev.clientX - r.left) / r.width - 0.5) * 14) + "deg)";
    });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && raiz && raiz.style.display !== "none") fechar(); });
  }

  function abrir() {
    estilos();
    if (!raiz) {
      raiz = document.createElement("div");
      raiz.id = "vitru-analytics";
      raiz.setAttribute("role", "dialog");
      raiz.setAttribute("aria-label", "Painel de analytics de processos");
      document.body.appendChild(raiz);
      ligar();
    }
    raiz.style.display = "";
    document.documentElement.style.overflow = "hidden";
    if (!S.consultadoEm && !S.carregando) carregar(); else desenhar();
  }
  function fechar() {
    if (raiz) raiz.style.display = "none";
    document.documentElement.style.overflow = "";
    if (location.hash.indexOf(CFG.gatilho) === 0) history.replaceState(null, "", location.pathname + location.search);
  }
  function verificar() {
    var h = location.hash;
    if (h.indexOf(CFG.gatilho) !== 0) return;
    var cod = parseInt(h.slice(CFG.gatilho.length + 1), 10);
    if (cod) {
      var l = lista(), i = l.findIndex(function (p) { return p.flowId === cod; });
      if (i < 0) { var sv = salvos(); sv.push({ flowId: cod, nome: "Processo " + cod }); guardar(sv); i = lista().findIndex(function (p) { return p.flowId === cod; }); }
      if (i !== S.proc || !S.consultadoEm) { S.proc = i; S.consultadoEm = null; }
    }
    abrir();
  }
  window.addEventListener("hashchange", verificar);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", verificar); else verificar();

  // Para testes no console: window.VitruAnalytics.cfg.processos = [...]; window.VitruAnalytics.abrir();
  window.VitruAnalytics = { cfg: CFG, campos: CAMPOS, abrir: abrir, fechar: fechar, recarregar: carregar };
})();
