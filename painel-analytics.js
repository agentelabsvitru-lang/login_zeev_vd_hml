// Painel de analytics de processos no Zeev (v0.20 - teste em homologação)
// Automação de Processos Vitru
// Abre em qualquer tela do Zeev pelo endereço com #analytics, por exemplo:
//   https://hmlvitru.zeev.it/my/services#analytics
// Para abrir direto num processo, ponha o código dele depois do sinal de igual:
//   https://hmlvitru.zeev.it/my/services#analytics=106
// Modo administrador (configurar campos, SLA e ver o diagnóstico da API): acrescente &admin
//   https://hmlvitru.zeev.it/my/services#analytics=106&admin
//   (o modo admin só organiza a tela; não é controle de acesso)
// Carregar no Código customizado:
//   <script src="https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/painel-analytics.js?v=20" defer></script>
//
// SEGURANÇA: este arquivo é público (GitHub Pages). Nunca coloque token aqui.
// Nesta versão de teste, a API é chamada com a sessão de quem está logado,
// então cada pessoa vê só o que o Zeev já permite que ela veja.
//
// O QUE MUDOU NA v0.20
// - Botão "← Voltar" no topo: volta para a tela da Zeev de onde a pessoa veio. O "Voltar" do navegador
//   também fecha o painel quando ele foi aberto na mesma página. Sem tela anterior (aba nova), só fecha o painel.
//
// O QUE MUDOU NA v0.19
// - Sem aplicativos duplicados no seletor: a lista de permissões traz o aplicativo e também os serviços do catálogo
//   que apontam para ele (mesmo código, nomes diferentes, ex.: "Assinador digital" e "Assinador Digital", ou
//   "Cancelamento de matrícula - Presencial" e "Cancelamento - Trancamento... (TESTE)", ambos 115). Agora cada código
//   aparece uma vez, com o nome do aplicativo; versões do mesmo aplicativo continuam juntas.
//
// O QUE MUDOU NA v0.18
// - Seletor de processo só com aplicativos publicados (consulta /flows/{id}/ispublished, a mesma da tela da Zeev).
//   Versões antigas entram junto quando o aplicativo tem alguma versão publicada. Resultado guardado por 12 horas.
//
// O QUE MUDOU NA v0.17
// - Nomes dos usuários pela API oficial (GET /api/2/users/{id}?$select=name, item API-017 do Diretório de APIs):
//   códigos que não aparecem nas tarefas são consultados um a um (até 60 por carga) e guardados neste navegador.
// - Campos do formulário pela API oficial (GET /api/2/flows/{id}/design/form, API-083): rótulo, tipo e etapa de
//   cada campo. Listas e caixas de seleção viram os "Sugeridos". Se a API recusar, volta a ler a tela da Zeev.
//
// O QUE MUDOU NA v0.16
// - Campos de usuário (ex.: "Analista designado") guardam o código do usuário na Zeev. O painel troca o código
//   pelo nome, usando as pessoas que aparecem nas tarefas (executores e responsáveis). Sem correspondência,
//   aparece "Usuário 1888".
//
// O QUE MUDOU NA v0.15
// - Histórico da solicitação ("Histórico" em cada linha da tabela): uma linha por interação, em ordem, com data e
//   hora até os segundos. Junta as tarefas da Zeev (etapa disponível, prazo, responsáveis, conclusão, duração e
//   situação do prazo) com a tabela de histórico do formulário (campo e valor preenchidos em cada rodada).
//   A Zeev não registra o momento em que alguém assume ou recebe a tarefa por transferência; o histórico diz isso.
//
// O QUE MUDOU NA v0.14
// - Etapa = raia + atividade: "GERENTE DE PROCESSOS - Analisar solicitação" e "ANALISTA - Analisar solicitação" deixam
//   de ser somadas como uma etapa só. Na tela aparece "Gerente de Processos · Analisar solicitação".
// - Prazo na Equipe: a Zeev não informa quando a tarefa chegou a cada pessoa, então o atraso é da etapa, não do
//   analista. A coluna mostra "Concluídas após o prazo" (sem % vermelho), e o número abre a lista para conferir.
// - Abrir o painel sem código (#analytics) mostra primeiro a escolha do processo; nada vem carregado.
//   Com código (#analytics=219) abre direto, para links compartilhados.
// - Lista do seletor de processo não é mais cortada pelo topo.
// - Explorar campos: seleção livre entre todos os campos do formulário do processo (com os rótulos da tela),
//   não só os sugeridos pelo painel. Vem um exemplo preenchido, que pode ser trocado.
//
// O QUE MUDOU NA v0.13
// - Novo visual para gestão: diagnóstico em uma frase no topo, sinais de vazão, prazo, retrabalho e satisfação,
//   indicadores com tendência, "Relógio do processo" (tempo por raia), mapa do fluxo por raia, demanda x
//   capacidade, previsibilidade (distribuição do lead time), qualidade e equipe.
// - Seletor de processo: lista só os aplicativos em que a pessoa tem permissão de relatório (mesma lista da tela
//   Monitorar > Solicitações do Zeev). Versões do mesmo aplicativo entram juntas.
// - "Explorar campos": escolha um campo do formulário, cruze com outro e meça quantidade, lead time, prazo, nota
//   ou retorno, em barras, matriz ou tendência. Consultas salvas neste navegador e exportação em CSV.
// - Raia pelo nome da tarefa ("SESMT - Analisar a ficha"): o prefixo define quem executa. "SOLICITANTE - ..." é
//   etapa do solicitante mesmo quando um analista executa (antes, em homologação, tudo virava solicitante).
//
// O QUE MUDOU NA v0.12
// - Avaliação: clicar numa nota filtra o painel inteiro; "Nota por analista" mostra quem atendeu as
//   solicitações de cada nota. Tabela de solicitações com "Atendida por" e "Nota"; Excel com as mesmas
//   colunas e a aba "Nota x Analista"; PDF com nota por analista.
// - Etapas do solicitante também pelo nome (complementar, completar, validar/avaliar atendimento, ajustar
//   solicitação) e por lista manual no modo admin.
//
// O QUE MUDOU NA v0.11
// - Solicitante x analista: quem abriu é identificado pelo requester (nome, id, usuário ou e-mail) e, na falta
//   dele, por quem executou a primeira tarefa. Cada tarefa ganha um papel: Analista, Solicitante, Etapa do
//   solicitante, Fila do grupo, Conta técnica ou Sistema.
// - Quem atendeu cada etapa: no painel (etapa selecionada e botão "Etapas" em cada solicitação), na carga por
//   analista (etapas que atendeu), no Excel resumo (aba "Etapa x Analista"), no Excel analítico (colunas
//   "Quem atendeu - etapa" e "Tempo - etapa", aba Tarefas com papel) e no PDF.
// - Excel analítico sem campos de tabela (histórico); CFG.analiticoIncluiTabelas = true para incluir.
//
// O QUE MUDOU NA v0.10 (a partir dos painéis de Falhas, Assinador Digital e Alteração de Acesso)
// - Etapas do solicitante (complementar, validar, avaliar) detectadas pelo executor = solicitante: marcadas
//   no fluxo, fora da carga por analista, e o lead time ganha a versão "com a equipe".
// - Fila de grupo: tarefa aberta com vários responsáveis não é atribuída à primeira pessoa da lista.
// - Paradas e vencidas por etapa contam solicitações, não tarefas.
// - Retorno = voltar a uma etapa depois de passar por outra (A → B → A); encaminhamento A → A não conta.
// - Avaliação do atendimento: média (nota 1–5 ou rótulo convertido), respostas, taxa de resposta,
//   distribuição e "Nota média" por valor em "Do que tratam as solicitações".
// - Campos: e-mail, CPF e telefone nos valores ficam fora; números só viram soma/média quando o nome indica
//   medida (nota, quantidade, valor...); códigos e IDs viram categoria; texto livre sai.
// - "Estoque" virou "Em aberto agora"; processo novo não é comparado com período sem dados; pico diário.
// - Resultado do fluxo some quando todas as concluídas têm o mesmo resultado.
//
// O QUE MUDOU NA v0.9
// - Tema claro e escuro: segue o sistema/navegador por padrão; o usuário pode fixar no seletor "Tema"
//   (a escolha fica salva neste navegador). A cena 3D continua escura nos dois temas.
// - Paleta: fundo chapado, amarelo só para marca, seleção e série em foco; cinza neutro para contexto;
//   verde, laranja e vermelho só para status. Sem lilás.
// - Layout: insights (3 visíveis) e indicadores; gráfico (2/3) e estoque (1/3); fluxo e tabela única de
//   etapas em largura total; resultado e carga lado a lado; gráfico sem segundo eixo (estoque vira
//   mini-tendência no card "Em andamento").
//
// O QUE MUDOU NA v0.8
// - "Relatório em PDF": apresentação 16:9 em páginas de tamanho fixo (capa, resumo, pontos principais,
//   evolução, estoque, etapas, gargalos, resultado e carga, assuntos, definições). Listas longas viram
//   mais de um slide em vez de serem cortadas. Substitui a impressão da tela, que cortava os gráficos.
// - "Excel analítico": uma linha por solicitação com todos os campos do formulário, status, resultado,
//   etapa atual, responsável e tempos; aba de tarefas; dicionário de campos. Cabeçalho na linha 1 e
//   autofiltro, pronto para tabela dinâmica.
//
// O QUE MUDOU NA v0.7
// - Período: 7, 30 e 90 dias, 12 meses, mês do calendário (últimos 13) e personalizado de até 1 ano.
// - Mês compara com o mês anterior (mês atual: mesmos dias). Até 3 meses compara com o período anterior; acima, não.
// - Em períodos acima de 100 dias, o gráfico agrupa por mês do calendário.
// - Limite da API sobe para 3.000 registros, com progresso da carga na tela.
//
// O QUE MUDOU NA v0.6
// - Duas bases separadas e nomeadas: "Fluxo do período" (respeita o período) e "Estoque agora" (ignora o período).
//   Na v0.5, etapas, analistas e indicadores usavam a janela inteira carregada (90+ dias), e o resto usava o período.
// - Tempos em mediana e P85; abaixo de 1 dia o tempo aparece em horas (na v0.5, "0,0 d" escondia horas).
// - Um único indicador de prazo no topo: SLA do processo (se configurado) ou prazo das tarefas.
// - Tempo da etapa considera também a idade das tarefas paradas nela (antes, só as concluídas).
// - Retornos (retrabalho) por etapa, distribuição dos resultados do fluxo, comparação com o período anterior.
// - Contas técnicas (integração) fora do ranking; etapas de sistema fora do fluxo.
// - Descoberta de campos separa categoria, número, data e tabela (campos repetidos).
// - Fluxo 2D sequencial como padrão; 3D vira opção.
// - Tabela de solicitações com busca, ordenação, paginação e link para a solicitação.
// - Insights por regras, com amostra mínima, e definições de cada indicador.
(function () {
  "use strict";
  if (window.__vitruAnalytics) return;
  window.__vitruAnalytics = true;

  // ======================= CONFIGURAÇÃO =======================
  var CFG = {
    versao: "0.20-teste",
    gatilho: "#analytics",
    // Processos que já aparecem no seletor. Outros podem ser abertos pelo campo "Código"
    // ou pelo endereço #analytics=CODIGO, e ficam guardados neste navegador.
    processos: [
      { flowId: 293, nome: "Solicitação de Benefícios" }
    ],
    // Campos do formulário analisados em cada processo (nome técnico, sem o "inp", e rótulo).
    // Só campos de categoria ou número. Nunca nome, CPF, e-mail, telefone, dados bancários ou de saúde.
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
    // SLA do processo inteiro (abertura até conclusão), em dias corridos, por flowId.
    // Sem SLA aqui (nem no modo admin), o indicador de prazo usa o prazo de cada tarefa.
    slaPorProcesso: {},
    // Etapas que não entram em "Carga por analista" (ex.: a abertura feita pelo solicitante).
    etapasForaDaCarga: ["Solicitação"],
    // Etapas automáticas ou de sistema: não entram no fluxo, nos gargalos nem na carga.
    etapasSistema: ["Zeev"],
    // Etapas executadas pelo próprio solicitante (complementar, validar, avaliar). O painel também as detecta
    // sozinho: etapa em que 60% ou mais das tarefas foram feitas por quem abriu a solicitação.
    etapasSolicitante: [],
    // Nomes de etapa que indicam ação do solicitante (complementar, validar, avaliar, ajustar a solicitação).
    etapasSolicitanteNome: /complement|completar|validar (o )?atendimento|avaliar (o )?atendimento|avalia[cç][aã]o do atendimento|ajustar (a )?solicita|corrigir (a )?solicita/i,
    // Avaliação do atendimento: escala dos rótulos, usada quando não houver o campo numérico (nota 1 a 5).
    escalaAvaliacao: { "muito ruim": 1, "péssimo": 1, "pessimo": 1, "ruim": 2, "regular": 3, "razoável": 3, "razoavel": 3, "bom": 4, "muito bom": 4, "ótimo": 5, "otimo": 5, "excelente": 5 },
    // Campos numéricos que viram medida (soma e média). Outros números (códigos, IDs) não são somados.
    camposMetrica: /nota|quantidade|^qtd|quant[A-Z]|valor|total|horas|minutos|dias|pontua|score|percent|peso|preco|custo/i,
    // Contas técnicas (integração, robôs, usuário do painel): saem do ranking e aparecem agrupadas.
    contasTecnicas: /integra[cç][aã]o|analytics|\bbot\b|rob[oô]|\bsistema\b/i,
    // Nome do grupo que verá o painel na versão final (seguido do nome do processo).
    grupoRestrito: "Analytics restrito - ",
    // Abaixo deste número de casos, percentuais e tempos aparecem como indicativos.
    minAmostra: 10,
    // Quanto tempo antes do início do período uma solicitação pode ter sido aberta e ainda contar.
    // Também define até onde o "Estoque agora" enxerga. Mais dias = mais chamadas à API.
    historicoDias: 90,
    porPaginaTabela: 20,
    // Nomes dos parâmetros do relatório. Se der erro 400, confira no Manual Zeev e ajuste aqui.
    parametros: {
      fluxo: "flowId",
      inicioDe: "startDateIntervalBegin",
      inicioAte: "startDateIntervalEnd",
      campos: "formFieldNames",
      pagina: "pageNumber",
      porPagina: "recordsPerPage"
    },
    descobertaAutomatica: true,
    maxValoresCategoria: 40,
    // Nomes de campo que nunca são pedidos à API na descoberta automática (dados pessoais e texto livre).
    camposSensiveis: /nome|cpf|\brg\b|e?mail|celular|telefone|fone|whats|chapa|matricula|endereco|\bcep\b|nascimento|admissao|demissao|salario|remunera|banco|agencia|conta[^t]|conta$|pix|saude|doenca|\bcid\b|laudo|anexo|arquivo|assinatura|observ|parecer|justificativa|detalhamento|comentario|mensagem|token|senha|link|url|dependente|^dep[A-Z]|informativo|orientacao|digaNos|podemosMelhorar/i,
    // Números que são códigos (não somam nem fazem média): tratados como categoria.
    camposCodigo: /codigo|^cod[A-Z]|numero|^num[A-Z]|^id[A-Z]|Id$|ano$|^ano|matricula|cep/i,
    urlRelatorio: "/api/2/instances/report",
    porPagina: 30,
    // 12 meses de um processo grande passam de 900 registros: limite de 3.000 (100 páginas de 30).
    // Se a API aceitar recordsPerPage maior, aumente porPagina para reduzir o número de chamadas.
    maxPaginas: 100,
    pausaMs: 400,
    // Excel analítico: inclui todos os campos do formulário, inclusive pessoais. A API usa a sessão de quem
    // está logado, então só sai o que a pessoa já pode ver no Zeev. Mude para false para excluir os
    // campos que batem com camposSensiveis.
    analiticoIncluiPessoais: true,
    // Campos de tabela (grids, como o histórico) ficam fora do Excel analítico. true para incluir.
    analiticoIncluiTabelas: false,
    // Comparação com o período anterior só até este tamanho (acima disso, a carga dobraria).
    maxDiasComparacao: 92,
    // Maior intervalo aceito no filtro personalizado.
    maxDiasPeriodo: 366,
    diagnostico: true,
    asterisco: "https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/vitru-asterisco.png",
    xlsxCdn: "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
    // Lista de aplicativos com permissão de relatório (API interna da tela Monitorar > Solicitações).
    // Se a Zeev mudar essa API, o seletor volta a usar CFG.processos e os abertos pelo código.
    urlPermissoes: "/api/internal/bpms/1.0/reports/ihavepermission/requests",
    // Prefixo da tarefa ("RAIA - Nome da etapa") que indica etapa do solicitante ou automática.
    raiaSolicitante: /^solicitante/i,
    raiaSistema: /^(sistema|integra|rob[oô]|autom|ia$|notifica|beni$)/i,
    // Siglas que ficam em maiúsculas no nome da raia.
    siglas: /^(sesmt|csc|rh|dp|ti|n\d|sst|cra|ead|naac|naeme|nap|unir|enade|ia|ies|ti|bi|ux|ui|pmo|coe|rd|cpa)$/i
  };

  // Onde procurar cada informação na resposta (o primeiro caminho que existir é usado).
  var CAMPOS = {
    id: ["id", "instanceId"],
    solicitante: ["requester.name", "requesterName"],
    processo: ["flow.name", "flowName", "requestName"],
    inicio: ["startDateTime", "startDate"],
    fim: ["endDateTime", "endDate"],
    ativo: ["active", "isActive"],
    resultado: ["flowResult", "result"],
    link: ["reportLink"],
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

  // Definições mostradas nas dicas, na seção "Como ler" e no Excel.
  var DEF = {
    entradas: ["Entradas", "Solicitações abertas dentro do período.", "Contagem por data de abertura (startDateTime)."],
    concluidas: ["Concluídas", "Solicitações finalizadas no período, sem cancelamento.", "Contagem por data de conclusão (endDateTime)."],
    canceladas: ["Canceladas", "Solicitações canceladas no período.", "Resultado do fluxo contém \"cancel\"; data de conclusão no período."],
    lead: ["Lead time", "Tempo da abertura à conclusão das solicitações concluídas no período.", "Mediana e P85 de (endDateTime − startDateTime), em dias corridos. P85: 85% concluíram em até esse tempo."],
    prazo: ["No prazo", "Com SLA do processo: % das concluídas no período com lead time ≤ SLA. Sem SLA: % das tarefas concluídas no período dentro do prazo da tarefa.", "Base indicada no próprio card."],
    retrabalho: ["Com retorno", "% das solicitações concluídas no período que passaram mais de uma vez pela mesma etapa.", "Tarefas da mesma etapa iniciadas com mais de 1 minuto de diferença contam como retorno; tarefas paralelas não contam."],
    leadEquipe: ["Lead time com a equipe", "Lead time sem o tempo passado em etapas do solicitante (complementar, validar, avaliar).", "Mediana de (lead time − permanência nas etapas do solicitante) das concluídas no período."],
    avaliacao: ["Avaliação", "Nota média dada pelos solicitantes às solicitações concluídas no período.", "Média do campo de nota (ou do rótulo convertido pela escala: Muito ruim = 1 … Ótimo = 5). Taxa de resposta = avaliadas ÷ concluídas."],
    andamento: ["Em andamento", "Solicitações ativas agora, independentemente do período.", "Só enxerga solicitações abertas a partir do início da janela consultada (ver aviso no topo)."],
    vencidas: ["Com tarefa vencida", "Solicitações ativas com pelo menos uma tarefa aberta e prazo vencido.", "Prazo da tarefa (expectedEndDateTime) anterior a agora."],
    idade: ["Tempo em aberto", "Há quanto tempo as solicitações ativas foram abertas.", "Mediana de (agora − startDateTime) das ativas."],
    etapaTempo: ["Tempo na etapa", "Permanência das tarefas da etapa concluídas no período.", "Mediana e P85 de (fim − início) da tarefa. É permanência, não tempo de execução: a API não informa quando o analista começou a trabalhar."],
    etapaSol: ["Etapa do solicitante", "Etapa executada por quem abriu a solicitação (complementar, validar, avaliar). Tempo aqui é espera pelo solicitante, não trabalho da equipe.", "Detectada quando 60% ou mais das tarefas da etapa foram feitas pelo solicitante, ou configurada em CFG.etapasSolicitante."],
    etapaPart: ["% do tempo", "Participação da etapa no tempo total gasto nas etapas.", "Soma da permanência das tarefas concluídas no período + idade das tarefas abertas, dividida pelo total de todas as etapas."],
    etapaRetorno: ["Retorno", "% das passagens pela etapa no período que foram retornos.", "Passagens = tarefas da etapa iniciadas no período."]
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
  var DIA = 86400000;
  function data(v) { if (!v) return null; var d = new Date(v); return isNaN(d) ? null : d; }
  function dias(a, b) { return (b - a) / DIA; }
  function entre(d, a, b) { return !!d && d >= a && d <= b; }
  function fmtDur(d) {
    if (d == null || isNaN(d)) return "–";
    if (d < 1) return (d * 24).toFixed(1).replace(".", ",") + " h";
    return d.toFixed(1).replace(".", ",") + " d";
  }
  function fmtPct(v) { return v == null || isNaN(v) ? "–" : Math.round(v * 100) + "%"; }
  function fmtNum(n) { return n == null || isNaN(n) ? "–" : (Math.round(n * 10) / 10).toLocaleString("pt-BR"); }
  function fmtInt(n) { return (n || 0).toLocaleString("pt-BR"); }
  function fmtData(d) { return d ? d.toLocaleDateString("pt-BR") : ""; }
  function fmtDataHora(d) { return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
  function iso(d) { return d.toISOString().slice(0, 19); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function soma(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function media(a) { return a.length ? soma(a) / a.length : null; }
  function quantil(a, q) {
    if (!a.length) return null;
    var s = a.slice().sort(function (x, y) { return x - y; }), p = (s.length - 1) * q, b = Math.floor(p);
    return s[b + 1] === undefined ? s[b] : s[b] + (s[b + 1] - s[b]) * (p - b);
  }
  function pequena(n) { return n < CFG.minAmostra; }
  function semAcento(x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }
  function mesmoNome(a, b) { return semAcento(a) === semAcento(b); }
  function nomeEtapa(n) {
    n = String(n || "Sem nome");
    var p = n.indexOf(" - ");
    return p > -1 ? n.slice(p + 3) : n;
  }
  // Prefixo do nome da tarefa = raia de quem executa ("SESMT - Analisar a ficha" -> "SESMT").
  function raiaDe(n) {
    n = String(n || "");
    var p = n.indexOf(" - ");
    return p > -1 ? n.slice(0, p).trim() : "";
  }
  // "GERENTE DE PROCESSOS - Analisar solicitação" -> "Gerente de Processos · Analisar solicitação"
  function rotuloEtapa(k) { var r = raiaDe(k); return r ? rotuloRaia(r) + " · " + nomeEtapa(k) : String(k || ""); }
  function rotuloRaia(r) {
    if (!r) return "Outras";
    return r.split(/\s+/).map(function (w, i) { if (CFG.siglas.test(w) || /\d/.test(w)) return w.toUpperCase(); w = w.toLowerCase(); return i && /^(de|da|do|das|dos|e|a|o|em|para)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1); }).join(" ");
  }
  function nomeExecutor(v) {
    if (!v) return null;
    if (typeof v === "string") return v;
    return v.name || v.fullName || v.nome || v.username || v.email || null;
  }
  // Identificadores de uma pessoa (id, usuário, e-mail), para comparar executor e solicitante sem depender do nome.
  function idsPessoa(o) {
    if (!o || typeof o !== "object") return [];
    return [o.id, o.uid, o.userId, o.username, o.login, o.email].filter(function (x) { return x != null && x !== ""; }).map(function (x) { return String(x).toLowerCase(); });
  }
  function cruza(a, b) { return a.some(function (x) { return b.indexOf(x) > -1; }); }
  function usuarioLogado() {
    var h = document.querySelector("#crudList h2");
    var m = h && h.textContent.match(/Ol[áa],\s*(.+)/);
    return m ? m[1].trim() : "usuário Zeev";
  }

  // ======================= ESTADO =======================
  var S = {
    proc: 0,
    periodo: 30,
    de: new Date(Date.now() - 30 * DIA),
    ate: new Date(),
    janelaDe: null,
    datasAbertas: false,
    etapaSel: null,
    campoAba: null,
    filtros: {},
    linhas: [""],
    camposAuto: {},
    todosCampos: {},
    usuarios: {},
    gradeCampos: {},
    camposNum: {},
    descobertos: {},
    grade: {},
    aval: {},
    detalhe: {},
    modo: "2d",
    busca: "",
    ordem: "idade",
    pag: 0,
    tabEtapa: null,
    truncado: false,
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

  function ehAdmin() {
    if (location.hash.indexOf("admin") > -1) return true;
    try { return localStorage.getItem(CHAVE + ":admin") === "1"; } catch (e) { return false; }
  }
  function slaDias() {
    var p = lista()[S.proc];
    if (!p) return null;
    try { var v = parseFloat(localStorage.getItem(CHAVE + ":sla:" + p.flowId)); if (v > 0) return v; } catch (e) {}
    return CFG.slaPorProcesso[p.flowId] || null;
  }

  // Lista do seletor = processos fixos da configuração + os abertos pelo código neste navegador.
  function salvos() { try { return JSON.parse(localStorage.getItem(CHAVE) || "[]"); } catch (e) { return []; } }
  function guardar(l) { try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) {} }
  function lista() {
    if (S.procs && S.procs.length) return S.procs;
    var fixos = CFG.processos.slice();
    salvos().forEach(function (p) { if (!fixos.some(function (f) { return f.flowId === p.flowId; })) fixos.push(p); });
    return fixos;
  }
  function selecionarCodigo(id) {
    id = parseInt(id, 10);
    if (!id) return avisar("Digite o código numérico do processo.");
    var i = indiceDoFluxo(id);
    if (i < 0) {
      if (S.procs && S.procs.length) S.procs.push({ flowId: id, flowIds: [id], nome: "Processo " + id });
      else { var sv = salvos(); sv.push({ flowId: id, nome: "Processo " + id }); guardar(sv); }
      i = indiceDoFluxo(id);
    }
    S.proc = i; S.procAberto = false; S.semProc = false;
    marcarEndereco(id);
    carregar();
  }
  function atualizarNome(id, nome) {
    if (!nome) return;
    var sv = salvos(), mudou = false;
    sv.forEach(function (p) { if (p.flowId === id && p.nome !== nome) { p.nome = nome; mudou = true; } });
    if (mudou) guardar(sv);
  }
  function marcarEndereco(id) {
    var adm = location.hash.indexOf("admin") > -1 ? "&admin" : "";
    // v0.14: o endereço fica só com #analytics, para a próxima abertura começar pela escolha do processo.
    // Links com código (#analytics=219) continuam abrindo direto.
    history.replaceState(null, "", location.pathname + location.search + CFG.gatilho + adm);
  }

  // Aplicativos com permissão de relatório: agrupa as versões do mesmo nome (cada versão tem um flowId).
  async function tokenAntiForgery() {
    var el = document.querySelector('input[name="__RequestVerificationToken"]');
    if (el && el.value) return el.value;
    try {
      var h = await (await fetch("/report/main", { credentials: "same-origin" })).text();
      var m = h.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/) || h.match(/value="([^"]+)"[^>]*name="__RequestVerificationToken"/);
      return m ? m[1] : "";
    } catch (e) { return ""; }
  }
  async function carregarProcessos() {
    try {
      var tk = await tokenAntiForgery();
      var r = await fetch(CFG.urlPermissoes, { credentials: "same-origin", headers: { Accept: "application/json", "X-SML-AntiForgeryToken": tk } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      var j = await r.json(), arr = Array.isArray(j) ? j : (j && j.success) || [];
      // 1) Um nome por código de fluxo: o do aplicativo (sem "cs", que é serviço do catálogo) vence o do serviço.
      var porFluxo = {};
      arr.forEach(function (x) {
        if (!x || !x.cf) return;
        var nome = String(x.dfn || "").trim().replace(/\s+v\.\s*\d+$/i, "").replace(/\s*\(todas as vers[oõ]es\)\s*$/i, "");
        var atual = porFluxo[x.cf];
        if (!atual || (atual.servico && !x.cs)) porFluxo[x.cf] = { nome: nome, servico: !!x.cs };
      });
      // 2) Versões do mesmo aplicativo (mesmo nome, sem diferenciar maiúsculas) ficam juntas.
      var grupos = {};
      Object.keys(porFluxo).forEach(function (cf) {
        var nome = porFluxo[cf].nome, k = semAcento(nome);
        var g = grupos[k] || (grupos[k] = { nome: nome, flowIds: [] });
        if (g.flowIds.indexOf(+cf) < 0) g.flowIds.push(+cf);
      });
      // Só aplicativos publicados: pelo menos uma versão publicada.
      var pub = await publicados(Object.keys(grupos).reduce(function (a, k) { return a.concat(grupos[k].flowIds); }, []), tk);
      if (pub) Object.keys(grupos).forEach(function (k) { if (!grupos[k].flowIds.some(function (id) { return pub[id] !== false; })) delete grupos[k]; });
      S.filtroPublicados = !!pub;
      var l = Object.keys(grupos).map(function (k) { var g = grupos[k]; g.flowIds.sort(function (a, b) { return b - a; }); g.flowId = (g.flowIds.filter(function (id) { return !pub || pub[id] !== false; })[0]) || g.flowIds[0]; return g; })
        .sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); });
      if (!l.length) return false;
      var atual = (lista()[S.proc] || {}).flowId;
      S.procs = l;
      var i = indiceDoFluxo(atual);
      if (i < 0 && atual && S.codigoPedido === atual) { S.procs.push({ flowId: atual, flowIds: [atual], nome: "Processo " + atual }); i = S.procs.length - 1; }
      S.proc = i > -1 ? i : 0;
      S.procsOk = true;
      return true;
    } catch (e) { S.procsOk = false; return false; }
  }
  // flowId -> publicado (true/false). Cache de 12 horas. Erro na consulta de um fluxo: não esconde o fluxo.
  async function publicados(ids, tk) {
    var chave = CHAVE + ":publicados", cache = {};
    try { var c = JSON.parse(localStorage.getItem(chave) || "null"); if (c && Date.now() - c.em < 12 * 3600000) cache = c.m || {}; } catch (e) {}
    var faltam = ids.filter(function (id) { return cache[id] === undefined; }), falhou = 0;
    for (var i = 0; i < faltam.length; i += 6) {
      await Promise.all(faltam.slice(i, i + 6).map(function (id) {
        return fetch("/api/internal/bpms/1.0/flows/" + id + "/ispublished", { credentials: "same-origin", headers: { Accept: "application/json", "X-SML-AntiForgeryToken": tk } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { var v = j && (j.success || j); if (v && typeof v.published === "boolean") cache[id] = v.published; else falhou++; })
          .catch(function () { falhou++; });
      }));
    }
    if (falhou && falhou === faltam.length && faltam.length === ids.length) return null; // API indisponível: não filtra
    try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), m: cache })); } catch (e) {}
    return cache;
  }
  function indiceDoFluxo(id) {
    id = +id;
    return lista().findIndex(function (p) { return p.flowId === id || (p.flowIds || []).indexOf(id) > -1; });
  }

  // ======================= API =======================
  async function chamar(url, opcoes) {
    for (var t = 0; t < 4; t++) {
      var r = await fetch(url, opcoes);
      if (r.status === 429) { await espera(2000 * (t + 1)); continue; }
      return r;
    }
    throw new Error("A API recusou por excesso de chamadas (429). Tente de novo em alguns minutos.");
  }

  // camposExtra: lista de campos a pedir (exportação analítica); progresso: função chamada a cada página.
  async function buscarRelatorio(proc, de, ate, camposExtra, progresso) {
    var ids = proc.flowIds && proc.flowIds.length ? proc.flowIds : [proc.flowId], junto = [], trunc = false;
    for (var v = 0; v < ids.length; v++) {
      var parte = await buscarRelatorioFluxo({ flowId: ids[v], nome: proc.nome, chave: proc.flowId }, de, ate, camposExtra, progresso);
      junto = junto.concat(parte);
      if (camposExtra ? parte.truncado : S.truncado) trunc = true;
    }
    if (camposExtra) junto.truncado = trunc; else S.truncado = trunc;
    return junto;
  }
  async function buscarRelatorioFluxo(proc, de, ate, camposExtra, progresso) {
    var P = CFG.parametros, todos = [], cheio = false;
    var fk = proc.chave || proc.flowId;
    var cf = camposExtra || (camposManuais(fk) || []).map(function (c) { return c.campo; });
    if (!camposExtra) {
      var tds = (S.todosCampos[fk] || []).map(function (c) { return c.campo; });
      var hm = camposHistorico(S.gradeCampos[fk] || []);
      if (hm) tds = tds.concat(Object.keys(hm).map(function (k) { return hm[k]; }));
      cf = cf.concat(tds.filter(function (n) { return cf.indexOf(n) < 0; }));
    }
    if (!cf.length) cf = S.descobertos[fk] || [];
    for (var pg = 1; pg <= CFG.maxPaginas; pg++) {
      var corpo = {};
      corpo[P.fluxo] = proc.flowId;
      corpo[P.inicioDe] = iso(de);
      corpo[P.inicioAte] = iso(ate);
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
      cheio = lote.length >= CFG.porPagina;
      if (progresso) progresso(todos.length, pg);
      var aviso = !camposExtra && raiz && raiz.querySelector(".va-carregando");
      if (aviso && cheio) aviso.textContent = "Buscando as solicitações de " + proc.nome + "… " + fmtInt(todos.length) + " até agora (página " + pg + ")";
      if (!cheio) break;
      await espera(CFG.pausaMs);
    }
    if (camposExtra) todos.truncado = cheio; else S.truncado = cheio;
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

  // Tabela de histórico do formulário (Rodada, Etapa, Data, Executor, Campo, Valor): cada linha da tabela
  // chega como um grupo de campos repetidos; um nome que se repete abre a linha seguinte.
  var PAPEIS_HIST = { rodada: /rodada$/i, etapa: /etapa$/i, data: /data$/i, executor: /executor$/i, campo: /campo$/i, valor: /valor$/i };
  function camposHistorico(nomes) {
    var porPrefixo = {};
    nomes.forEach(function (n) {
      Object.keys(PAPEIS_HIST).forEach(function (pp) {
        var m = n.match(new RegExp("^(.*?)(" + pp + ")$", "i"));
        if (m) { var g = porPrefixo[m[1].toLowerCase()] || (porPrefixo[m[1].toLowerCase()] = {}); g[pp] = n; }
      });
    });
    var melhor = null;
    Object.keys(porPrefixo).forEach(function (k) { var g = porPrefixo[k]; if (g.campo && g.valor && g.data && (!melhor || Object.keys(g).length > Object.keys(melhor).length)) melhor = g; });
    return melhor;
  }
  function lerHistorico(cf) {
    var mapa = S.histMapa;
    if (!mapa) return [];
    var papelDe = {};
    Object.keys(mapa).forEach(function (pp) { papelDe[mapa[pp]] = pp; });
    var linhas = [], atual = null;
    cf.forEach(function (c) {
      var pp = papelDe[c.name || c.fieldName || c.id];
      if (!pp) return;
      if (!atual || atual[pp] !== undefined) { atual = {}; linhas.push(atual); }
      atual[pp] = c.value != null ? String(c.value) : "";
    });
    return linhas.filter(function (l) { return l.campo || l.valor; }).map(function (l) {
      var m = String(l.data || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/), d = null;
      if (m) { var a = +m[3]; if (a < 100) a += 2000; d = new Date(a, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)); }
      l.quando = d && !isNaN(d) ? d : null;
      return l;
    });
  }

  // Campos do formulário pela API oficial de design (rótulo, tipo, etapa). Fica guardado por 7 dias.
  async function camposDoDesign(proc) {
    var chave = CHAVE + ":design:" + proc.flowId, lst = null;
    try { var c = JSON.parse(localStorage.getItem(chave) || "null"); if (c && Date.now() - c.em < 7 * DIA) lst = c.l; } catch (e) {}
    if (!lst) {
      try {
        var r = await fetch("/api/2/flows/" + proc.flowId + "/design/form", { credentials: "same-origin", headers: { Accept: "application/json" } });
        if (!r.ok) return false;
        var j = await r.json();
        if (!Array.isArray(j) || !j.length) return false;
        lst = j.filter(function (f) { return f && f.name && !/arquivo/i.test(f.typeName || ""); }).map(function (f) {
          return { campo: String(f.name).replace(/^inp/, ""), rotulo: String(f.label || f.name).trim().replace(/[:*?]\s*$/, ""), tipo: f.typeName || "", grupo: f.groupName || "", integ: f.integrationName || "" };
        });
        try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), l: lst })); } catch (e) {}
      } catch (e) { return false; }
    }
    var grade = S.gradeCampos[proc.flowId] || [];
    S.todosCampos[proc.flowId] = lst.filter(function (x) { return grade.indexOf(x.campo) < 0; });
    S.design = S.design || {};
    S.design[proc.flowId] = lst;
    return true;
  }
  function ehSelecao(f) { return /sele[cç][aã]o|op[cç][aã]o|radio|lista|checkbox|combo/i.test(f.tipo || ""); }

  // Códigos de usuário que não apareceram nas tarefas: consulta o nome na API oficial (até 60 por carga).
  async function buscarNomesUsuarios() {
    var faltam = {};
    try { var cache = JSON.parse(localStorage.getItem(CHAVE + ":usuarios") || "{}"); Object.keys(cache).forEach(function (k) { if (!S.usuarios[k]) S.usuarios[k] = cache[k]; }); } catch (e) {}
    (S.camposUsuarioCand || []).forEach(function (k) {
      S.sol.forEach(function (s) { var v = s.camposOrig && s.camposOrig[k]; if (v && /^\d+$/.test(v) && !S.usuarios[v]) faltam[v] = 1; });
    });
    var ids = Object.keys(faltam).slice(0, 60), novos = {};
    if (!ids.length) return !!Object.keys(S.usuarios).length;
    for (var i = 0; i < ids.length; i++) {
      try {
        var r = await fetch("/api/2/users/" + encodeURIComponent(ids[i]) + "?$select=name", { credentials: "same-origin", headers: { Accept: "application/json" } });
        if (r.status === 401 || r.status === 403) break; // sem permissão para consultar pessoas: fica o código
        if (r.ok) { var j = await r.json(); if (j && j.name) { S.usuarios[ids[i]] = j.name; novos[ids[i]] = j.name; } }
      } catch (e) {}
      await espera(120);
    }
    try { var c2 = JSON.parse(localStorage.getItem(CHAVE + ":usuarios") || "{}"); Object.keys(novos).forEach(function (k) { c2[k] = novos[k]; }); localStorage.setItem(CHAVE + ":usuarios", JSON.stringify(c2)); } catch (e) {}
    return true;
  }

  // Campo cujo valor é o código de um usuário da Zeev: troca pelo nome nas solicitações carregadas.
  function traduzirUsuarios() {
    var cont = {};
    S.sol.forEach(function (s) {
      if (!s.camposOrig) s.camposOrig = {};
      Object.keys(s.campos).forEach(function (k) {
        if (s.camposOrig[k] === undefined) s.camposOrig[k] = valorCampo(s, k);
        var v = s.camposOrig[k];
        if (!v) return;
        var c = cont[k] || (cont[k] = { n: 0, num: 0, ok: 0 });
        c.n++;
        if (/^\d+$/.test(v)) { c.num++; if (S.usuarios[v]) c.ok++; }
      });
    });
    var nomesCampo = /analista|respons|usuario|usu[aá]rio|gestor|executor|aprovador|atendente|designad|colaborador|lider|coordenador/i;
    var dz = (S.design || {})[(lista()[S.proc] || {}).flowId] || [];
    var pareceUsuario = function (k) { var f = dz.find(function (x) { return x.campo === k; }); return nomesCampo.test(k) || (f && (nomesCampo.test(f.rotulo) || /analista|usu[aá]rio|pessoa|respons|colaborador/i.test(f.integ))); };
    S.camposUsuarioCand = Object.keys(cont).filter(function (k) { var c = cont[k]; return c.num === c.n && c.n > 0 && (c.ok > 0 || pareceUsuario(k)); });
    var alvo = Object.keys(cont).filter(function (k) { var c = cont[k]; return c.num === c.n && c.n > 0 && (c.ok / c.n >= 0.5 || (pareceUsuario(k) && c.ok > 0)); });
    S.camposUsuario = alvo;
    alvo.forEach(function (k) {
      S.sol.forEach(function (s) {
        var v = s.camposOrig[k];
        if (v && /^\d+$/.test(v)) s.campos[k] = S.usuarios[v] || "Usuário " + v;
      });
    });
  }

  // ======================= NORMALIZAÇÃO =======================
  function registrarUsuario(o) {
    if (!o || typeof o !== "object") return;
    var nm = nomeExecutor(o);
    [o.userId, o.id].forEach(function (k) { if (k != null && k !== "" && nm && !/^\d+$/.test(nm)) S.usuarios[String(k)] = nm; });
  }
  function normalizar(brutos) {
    var agora = new Date();
    brutos.forEach(function (i) {
      registrarUsuario(i.requester);
      (pega(i, CAMPOS.tarefas) || []).forEach(function (t) { registrarUsuario(t.executor); (t.assignees || []).forEach(registrarUsuario); });
    });
    return brutos.filter(function (i) { return pega(i, CAMPOS.simulacao) !== true; }).map(function (i) {
      var ini = data(pega(i, CAMPOS.inicio)), fim = data(pega(i, CAMPOS.fim));
      var ativo = pega(i, CAMPOS.ativo);
      if (ativo === null) ativo = !fim;
      var resOrig = String(pega(i, CAMPOS.resultado) || "").trim();
      // Quem abriu: campo requester (nome, id, usuário ou e-mail); na falta dele, quem executou a primeira tarefa.
      var reqObj = pega(i, ["requester"]);
      var solicitante = nomeExecutor(pega(i, CAMPOS.solicitante)) || nomeExecutor(reqObj);
      var reqIds = idsPessoa(reqObj);
      var res = resOrig.toLowerCase();
      var tarefas = (pega(i, CAMPOS.tarefas) || []).map(function (t) {
        var ti = data(pega(t, CAMPOS.tInicio)), tf = data(pega(t, CAMPOS.tFim)), tp = data(pega(t, CAMPOS.tPrazo));
        var noPrazo = pega(t, CAMPOS.tNoPrazo);
        var atrasada = !tf ? (tp ? agora > tp : noPrazo === false) : (typeof noPrazo === "boolean" ? !noPrazo : (tp ? tf > tp : false));
        var exec = nomeExecutor(pega(t, CAMPOS.tExecutor)), fila = 0, execIds = idsPessoa(t.executor);
        var respNomes = (pega(t, CAMPOS.tResponsaveis) || []).map(nomeExecutor).filter(Boolean);
        if (!exec && !tf) {
          // Tarefa aberta com mais de um responsável = fila de grupo, ainda sem dono.
          var resp = pega(t, CAMPOS.tResponsaveis);
          if (Array.isArray(resp) && resp.length === 1) exec = nomeExecutor(resp[0]);
          else if (Array.isArray(resp) && resp.length > 1) fila = resp.length;
        }
        var curto = nomeEtapa(pega(t, CAMPOS.tNome)), raia = raiaDe(pega(t, CAMPOS.tNome));
        // Etapa = raia + atividade, para não juntar atividades de mesmo nome em raias diferentes.
        var etapa = raia ? raia + " - " + curto : curto;
        return {
          etapa: etapa, inicio: ti, fim: tf, prazo: tp, atrasada: atrasada, executor: exec, aberta: !tf, fila: fila,
          sistema: CFG.etapasSistema.indexOf(curto) > -1 || (!!raia && CFG.raiaSistema.test(raia)) || String((t.task && t.task.type) || "").toLowerCase() === "eventstart",
          raia: raia, responsaveis: respNomes, resultado: t.result || "",
          tecnico: !!exec && CFG.contasTecnicas.test(exec),
          porSolicitante: (!!exec && !!solicitante && mesmoNome(exec, solicitante)) || cruza(execIds, reqIds),
          retorno: false
        };
      }).sort(function (a, b) { return (a.inicio || 0) - (b.inicio || 0); });
      // Reserva: só quando a primeira tarefa é a abertura (concluída até 5 minutos depois da criação),
      // para não tomar um analista por solicitante.
      if (!solicitante) {
        var t0 = tarefas.find(function (t) { return !t.sistema && t.executor; });
        if (t0 && ini && t0.fim && t0.inicio && Math.abs(t0.inicio - ini) <= 60000 && t0.fim - ini <= 300000) { solicitante = t0.executor; tarefas.forEach(function (t) { if (t.executor && mesmoNome(t.executor, solicitante)) t.porSolicitante = true; }); }
      }
      // Retorno: a solicitação volta a uma etapa depois de passar por outra (A → B → A).
      // A mesma etapa repetida em seguida (A → A: encaminhamento, troca de responsável) e tarefas
      // paralelas não contam como retorno.
      var vistas = {}, anterior = null, retornos = 0;
      tarefas.forEach(function (t) {
        if (t.sistema) return;
        if (vistas[t.etapa] && anterior !== t.etapa) { t.retorno = true; retornos++; }
        vistas[t.etapa] = 1; anterior = t.etapa;
      });
      var abertas = tarefas.filter(function (t) { return t.aberta && !t.sistema; });
      var atual = abertas.length ? abertas[abertas.length - 1] : null;
      var campos = {};
      var cf = pega(i, CAMPOS.campos);
      if (Array.isArray(cf)) {
        var vistos = {};
        cf.forEach(function (c) {
          var k = c.name || c.fieldName || c.id;
          if (!k) return;
          if (vistos[k]) S.grade[k] = 1; // campo repetido = linha de tabela (grid)
          vistos[k] = 1;
          campos[k] = c.value != null ? c.value : c.values;
        });
      } else if (cf && typeof cf === "object") campos = cf;
      var cancelada = res.indexOf("cancel") > -1;
      var hist = Array.isArray(cf) ? lerHistorico(cf) : [];
      return {
        hist: hist,
        id: pega(i, CAMPOS.id),
        link: pega(i, CAMPOS.link),
        solicitante: solicitante,
        inicio: ini,
        fim: fim,
        ativo: !!ativo,
        cancelada: cancelada,
        resultado: resOrig,
        tarefas: tarefas,
        retornos: retornos,
        etapaAtual: atual ? atual.etapa : (ativo ? "—" : (cancelada ? "Cancelada" : "Concluída")),
        tarefaAtual: atual,
        responsavel: atual ? atual.executor : null,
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
  // Campos de categoria em uso: os classificados após a carga; antes dela, os configurados.
  function camposDoProcesso(flowId) {
    return S.camposAuto[flowId] || camposManuais(flowId) || [];
  }
  function camposNumericos(flowId) { return S.camposNum[flowId] || []; }
  function modoAutomatico(flowId) { return !camposManuais(flowId); }
  var ACENTOS = { solicitacao: "solicitação", descricao: "descrição", observacao: "observação", beneficio: "benefício", area: "área", duvida: "dúvida", codigo: "código", numero: "número", necessario: "necessário", alteracao: "alteração", inclusao: "inclusão", exclusao: "exclusão", operacao: "operação", aprovacao: "aprovação", aprovada: "aprovada", servico: "serviço", periodo: "período", acao: "ação", gestao: "gestão", situacao: "situação", avaliacao: "avaliação", ia: "IA", epi: "EPI", voce: "você", usuario: "usuário", funcao: "função", integracao: "integração", validacao: "validação", responsavel: "responsável", analise: "análise", tecnico: "técnico", gerencia: "gerência", sesmt: "SESMT", asua: "a sua", polo: "polo", historico: "histórico", concurso: "concurso" };
  function rotuloAuto(nome) {
    var t = nome.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2").replace(/_/g, " ").toLowerCase().split(" ").map(function (w) { return ACENTOS[w] || w; }).join(" ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // Lê os nomes dos campos no formulário de uma solicitação (página de detalhe do próprio Zeev).
  async function descobrirCampos(proc, de, ate) {
    var chave = CHAVE + ":auto2:" + proc.flowId;
    try {
      var c = JSON.parse(localStorage.getItem(chave) || "null");
      if (c && c.campos && c.todos && Date.now() - c.em < 7 * DIA) { (c.grade || []).forEach(function (g) { S.grade[g] = 1; }); S.todosCampos[proc.flowId] = c.todos; S.gradeCampos[proc.flowId] = c.grade || []; return c.campos; }
    } catch (e) {}
    var P = CFG.parametros, corpo = {};
    corpo[P.fluxo] = proc.flowId; corpo[P.inicioDe] = iso(de); corpo[P.inicioAte] = iso(ate); corpo[P.pagina] = 1; corpo[P.porPagina] = 5;
    var r = await chamar(CFG.urlRelatorio, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    if (!r.ok) return [];
    var lote = await r.json();
    var link = Array.isArray(lote) && lote.length ? lote[0].reportLink : null;
    if (!link) return [];
    var html = await (await fetch(link, { credentials: "same-origin" })).text();
    var doc = new DOMParser().parseFromString(html, "text/html"), vistos = {}, nomes = [], grade = [], todos = [];
    doc.querySelectorAll("[xname]").forEach(function (e) {
      var n = String(e.getAttribute("xname")).replace(/^inp/, "");
      if (!n) return;
      if (vistos[n]) { if (grade.indexOf(n) < 0) grade.push(n); return; } // repetido na tela = coluna de tabela
      vistos[n] = 1;
      // Rótulo da tela: primeira célula da linha do campo no detalhe da Zeev.
      var tr = e.closest("tr"), rot = tr && tr.children.length ? String(tr.children[0].textContent || "").replace(/\s+/g, " ").trim() : "";
      if (!rot || rot.length > 80 || tr.children[0].contains(e)) rot = rotuloAuto(n);
      todos.push({ campo: n, rotulo: rot.replace(/[:*]\s*$/, "") });
      if (!CFG.camposSensiveis.test(n)) nomes.push(n);
    });
    grade.forEach(function (g) { S.grade[g] = 1; });
    S.gradeCampos[proc.flowId] = grade;
    todos = todos.filter(function (x) { return grade.indexOf(x.campo) < 0; });
    S.todosCampos[proc.flowId] = todos;
    try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), campos: nomes, grade: grade, todos: todos })); } catch (e) {}
    return nomes;
  }
  var RX_PESSOAL = /^[^\s@]+@[^\s@]+\.[^\s@]+$|^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$|^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$/;
  function tipoValores(nome, vals) {
    // E-mail, CPF ou telefone nos valores: dado pessoal, nunca vira categoria.
    if (vals.filter(function (v) { return RX_PESSOAL.test(v); }).length >= vals.length * 0.5) return "pessoal";
    var num = vals.every(function (v) { return /^-?\d+([.,]\d+)?$/.test(v); });
    if (num) return CFG.camposCodigo.test(nome) || !CFG.camposMetrica.test(nome) ? "cat" : "num";
    if (vals.every(function (v) { return /^\d{4}-\d{2}-\d{2}|^\d{2}\/\d{2}\/\d{4}/.test(v); })) return "data";
    return "cat";
  }
  // Separa categoria e número; descarta datas, tabelas (campos repetidos) e, na descoberta automática,
  // texto livre (valores longos ou quase todos diferentes).
  function classificar(campos, sol, auto) {
    var cat = [], num = [];
    campos.forEach(function (c) {
      var n = c.campo;
      if (S.grade[n]) return;
      var vals = [];
      sol.forEach(function (s) { var v = valorCampo(s, n); if (v) vals.push(v); });
      if (!vals.length) { if (!auto) cat.push(c); return; }
      var tipo = tipoValores(n, vals);
      if (tipo === "num") { num.push(c); return; }
      if (tipo === "data" || tipo === "pessoal") return;
      if (!auto) { cat.push(c); return; }
      var cont = {}, tam = 0;
      vals.forEach(function (v) { cont[v] = 1; tam += v.length; });
      var dist = Object.keys(cont).length;
      if (dist < 2 || dist > CFG.maxValoresCategoria) return;
      if (tam / vals.length > 60) return;
      if (dist === vals.length && vals.length >= 8) return;
      if (vals.length >= 5 && dist / vals.length > 0.6) return; // quase todos diferentes: texto livre ou identificador
      cat.push(c);
    });
    return { cat: cat, num: num };
  }
  // Avaliação do atendimento: campo numérico (nota) ou, na falta dele, rótulo convertido pela escala.
  function detectarAvaliacao(nomes, sol) {
    var nota = null, rotulo = null, max = 5;
    nomes.forEach(function (n) {
      if (nota || !/nota|avalia|satisf|csat/i.test(n) || S.grade[n]) return;
      var v = sol.map(function (s) { return numero(valorCampo(s, n)); }).filter(function (x) { return x != null; });
      if (v.length && v.every(function (x) { return x >= 0 && x <= 10; })) { nota = n; max = Math.max.apply(null, v) > 5 ? 10 : 5; }
    });
    nomes.forEach(function (n) {
      if (rotulo || !/avalia|satisf/i.test(n) || n === nota) return;
      var v = sol.map(function (s) { return semAcento(valorCampo(s, n)); }).filter(Boolean);
      if (v.length && v.filter(function (x) { return CFG.escalaAvaliacao[x] != null; }).length >= v.length * 0.8) rotulo = n;
    });
    return nota || rotulo ? { nota: nota, rotulo: rotulo, max: nota ? max : 5 } : null;
  }
  function rotuloNota(n) { var r = ["", "Muito ruim", "Ruim", "Regular", "Bom", "Ótimo"][n]; var av = S.aval[lista()[S.proc].flowId]; return av && av.max === 5 && r ? r + " (" + n + ")" : String(n); }
  function notaDe(s) {
    var av = S.aval[lista()[S.proc].flowId];
    if (!av) return null;
    if (av.nota) { var x = numero(valorCampo(s, av.nota)); if (x != null) return x; }
    if (av.rotulo) { var r = CFG.escalaAvaliacao[semAcento(valorCampo(s, av.rotulo))]; if (r != null) return r; }
    return null;
  }
  function valorCampo(s, campo) {
    var v = s.campos[campo];
    if (Array.isArray(v)) v = v.join(", ");
    return v == null ? "" : String(v).trim();
  }
  function numero(v) { var n = parseFloat(String(v).replace(",", ".")); return isNaN(n) ? null : n; }
  function passaFiltros(s, ignorar) {
    if (S.filtroNota != null && ignorar !== "__nota") { var nt = notaDe(s); if (nt == null || Math.round(nt) !== S.filtroNota) return false; }
    for (var k in S.filtros) {
      if (k !== ignorar && (valorCampo(s, k) || "Não informado") !== S.filtros[k]) return false;
    }
    return true;
  }
  function filtrados() { return S.sol.filter(function (s) { return passaFiltros(s); }); }
  function temFiltros() { return Object.keys(S.filtros).length > 0 || S.filtroNota != null; }
  function rotuloCampo(campo) {
    var fl = lista()[S.proc].flowId;
    var c = camposDoProcesso(fl).find(function (x) { return x.campo === campo; }) || (S.todosCampos[fl] || []).find(function (x) { return x.campo === campo; });
    return c ? c.rotulo : campo;
  }
  function textoFiltros() {
    var t = Object.keys(S.filtros).map(function (k) { return rotuloCampo(k) + " = " + S.filtros[k]; });
    if (S.filtroNota != null) t.push("Avaliação = " + rotuloNota(S.filtroNota));
    return t.join(" · ");
  }
  function noPeriodo(d) { return entre(d, S.de, S.ate); }
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function rotuloPeriodo() {
    if (S.periodo === "custom") return fmtData(S.de) + " a " + fmtData(S.ate);
    if (S.periodo === "mes") return MESES[S.de.getMonth()] + " de " + S.de.getFullYear() + (S.ate.getMonth() === S.de.getMonth() && S.ate < fimDoMes(S.de) ? " (até hoje)" : "");
    if (S.periodo === 365) return "últimos 12 meses";
    return "últimos " + S.periodo + " dias";
  }
  function definirDias(n) {
    S.periodo = n; S.ate = new Date(); S.de = new Date(Date.now() - n * DIA);
  }
  function fimDoMes(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999); }
  // "AAAA-MM" -> mês do calendário inteiro (ou até agora, se for o mês atual).
  function definirMes(am) {
    var p = am.split("-"), de = new Date(+p[0], +p[1] - 1, 1, 0, 0, 0);
    S.periodo = "mes"; S.mes = am; S.de = de; S.ate = new Date(Math.min(fimDoMes(de).getTime(), Date.now()));
  }
  // Período anterior comparável, ou null quando o período é longo demais para valer a carga extra.
  function periodoAnterior() {
    if (S.periodo === "mes") {
      var de = new Date(S.de.getFullYear(), S.de.getMonth() - 1, 1);
      // Mês atual (incompleto): compara com os mesmos dias do mês anterior.
      var ate = new Date(Math.min(fimDoMes(de).getTime(), de.getTime() + (S.ate - S.de)));
      return { de: de, ate: ate };
    }
    var dur = S.ate - S.de;
    if (dur > CFG.maxDiasComparacao * DIA) return null;
    return { de: new Date(S.de.getTime() - dur), ate: S.de };
  }
  // Início da janela que precisa estar carregada: período anterior (se houver) + histórico antes dele.
  function inicioNecessario() {
    var ant = periodoAnterior();
    return new Date((ant ? ant.de : S.de).getTime() - CFG.historicoDias * DIA);
  }
  function opcoesMes() {
    var out = [], d = new Date();
    for (var i = 0; i < 13; i++) {
      var m = new Date(d.getFullYear(), d.getMonth() - i, 1);
      out.push([m.getFullYear() + "-" + String(m.getMonth() + 1).padStart(2, "0"), MESES[m.getMonth()].charAt(0).toUpperCase() + MESES[m.getMonth()].slice(1) + "/" + String(m.getFullYear()).slice(2)]);
    }
    return out;
  }
  function valoresDoCampo(campo) {
    var m = {};
    S.sol.forEach(function (s) {
      if (!noPeriodo(s.inicio) || !passaFiltros(s, campo)) return;
      var v = valorCampo(s, campo) || "Não informado";
      m[v] = (m[v] || 0) + 1;
    });
    return Object.keys(m).map(function (k) { return { valor: k, q: m[k] }; }).sort(function (a, b) { return b.q - a.q; });
  }
  // Distribuição de um campo nas entradas do período (ignora o filtro do próprio campo).
  function distribuicao(campo) {
    var base = S.sol.filter(function (s) { return noPeriodo(s.inicio) && passaFiltros(s, campo); });
    var m = {};
    base.forEach(function (s) {
      var v = valorCampo(s, campo) || "Não informado";
      var d = m[v] || (m[v] = { valor: v, q: 0, lts: [], atraso: 0, notas: [] });
      d.q++;
      var nt = notaDe(s); if (nt != null) d.notas.push(nt);
      if (s.atrasada) d.atraso++;
      if (!s.ativo && !s.cancelada && s.inicio && s.fim) d.lts.push(dias(s.inicio, s.fim));
    });
    return Object.keys(m).map(function (k) {
      var d = m[k];
      return { valor: d.valor, q: d.q, pct: base.length ? d.q / base.length : 0, lead: quantil(d.lts, 0.5), nLead: d.lts.length, pctAtraso: d.q ? d.atraso / d.q : 0, nota: media(d.notas), nNota: d.notas.length };
    }).sort(function (a, b) {
      // O próprio campo de avaliação fica na ordem da escala (melhor primeiro).
      var av = S.aval[lista()[S.proc].flowId];
      if (av && campo === av.rotulo) return (CFG.escalaAvaliacao[semAcento(b.valor)] || 0) - (CFG.escalaAvaliacao[semAcento(a.valor)] || 0);
      return b.q - a.q;
    });
  }

  // ======================= CÁLCULOS =======================
  // Papel de cada etapa: do solicitante quando ele mesmo executa 60% ou mais das tarefas.
  function papelEtapas() {
    var papel = {}, raias = {};
    S.sol.forEach(function (s) {
      s.tarefas.forEach(function (t) {
        if (t.raia) { var rr = raias[t.etapa] || (raias[t.etapa] = {}); rr[t.raia] = (rr[t.raia] || 0) + 1; }
        if (t.sistema || !t.executor) return;
        var p = papel[t.etapa] || (papel[t.etapa] = { sol: 0, tot: 0 });
        p.tot++; if (t.porSolicitante) p.sol++;
      });
    });
    S.papel = papel;
    S.raias = {};
    Object.keys(raias).forEach(function (e) { S.raias[e] = Object.keys(raias[e]).sort(function (a, b) { return raias[e][b] - raias[e][a]; })[0]; });
    S.etSol = etSolManual();
  }
  // Lista manual (modo admin, por processo) manda; sem ela: configuração, nome da etapa ou execução pelo solicitante.
  function etSolManual() { try { var v = JSON.parse(localStorage.getItem(CHAVE + ":etsol:" + lista()[S.proc].flowId) || "null"); return Array.isArray(v) ? v : null; } catch (e) { return null; } }
  function ehSolAuto(n) { var rz = (S.raias || {})[n]; if (rz) return CFG.raiaSolicitante.test(rz); var p = (S.papel || {})[n]; return CFG.etapasSolicitante.indexOf(n) > -1 || CFG.etapasSolicitanteNome.test(n) || (!!p && p.tot >= 3 && p.sol / p.tot >= 0.6); }
  function ehSol(n) { var m = S.etSol; return m ? m.indexOf(n) > -1 : ehSolAuto(n); }
  // Papel de quem executou uma tarefa, pela identidade da pessoa.
  function papelTarefa(t) {
    if (t.sistema) return "Sistema";
    if (t.porSolicitante) return "Solicitante";
    if (t.aberta && t.fila) return "Fila do grupo";
    if (t.tecnico) return "Conta técnica";
    if (ehSol(t.etapa)) return "Etapa do solicitante";
    return t.executor ? "Analista" : "";
  }
  function quemTarefa(t) { return t.aberta && t.fila ? "Fila do grupo (" + t.fila + " pessoas)" : t.executor || ""; }
  // Com quem a solicitação está agora: aguardando o solicitante, na fila do grupo ou com um analista.
  function comQuem(s) {
    var t = s.tarefaAtual;
    if (!s.ativo || !t) return "";
    if (t.porSolicitante || ehSol(t.etapa)) return "Aguardando o solicitante";
    if (t.fila) return "Fila do grupo (" + t.fila + " pessoas)";
    return t.executor || "";
  }
  function plural(n, um, varios) { return fmtInt(n) + " " + (n === 1 ? um : varios); }
  function calcular() {
    var agora = new Date(), de = S.de, ate = S.ate, H = CFG.historicoDias * DIA;
    var pa = periodoAnterior();
    var todos = filtrados(), sla = slaDias(), flow = lista()[S.proc].flowId, av = S.aval[flow];

    // Tempo da solicitação passado em etapas do solicitante (para separar o tempo com a equipe).
    function tempoSol(s) {
      return soma(s.tarefas.filter(function (t) { return !t.sistema && ehSol(t.etapa) && t.inicio; }).map(function (t) { return dias(t.inicio, t.fim || agora); }));
    }

    // Processo novo: sem solicitações no período anterior inteiro, não há comparação justa.
    var primeira = S.sol.reduce(function (m, s) { return s.inicio && (!m || s.inicio < m) ? s.inicio : m; }, null);
    S.semAnt = !!(pa && primeira && primeira > new Date(pa.de.getTime() + DIA));

    function fluxo(a, b) {
      var piso = new Date(a.getTime() - H);
      var pool = todos.filter(function (s) { return s.inicio && s.inicio >= piso; });
      var ent = pool.filter(function (s) { return entre(s.inicio, a, b); });
      var concl = pool.filter(function (s) { return !s.ativo && !s.cancelada && entre(s.fim, a, b); });
      var canc = pool.filter(function (s) { return s.cancelada && entre(s.fim, a, b); });
      var lt = concl.map(function (s) { return dias(s.inicio, s.fim); });
      var ltEq = concl.map(function (s) { return Math.max(0, dias(s.inicio, s.fim) - tempoSol(s)); });
      var ltSol = concl.map(function (s) { return Math.min(dias(s.inicio, s.fim), tempoSol(s)); });
      var base = 0, ok = 0;
      if (sla) { base = lt.length; ok = lt.filter(function (x) { return x <= sla; }).length; }
      else pool.forEach(function (s) { s.tarefas.forEach(function (t) { if (!t.aberta && !t.sistema && t.prazo && entre(t.fim, a, b)) { base++; if (!t.atrasada) ok++; } }); });
      var notas = concl.map(notaDe).filter(function (x) { return x != null; });
      return {
        ent: ent, concl: concl, pool: pool,
        entradas: ent.length, concluidas: concl.length, canceladas: canc.length,
        nLt: lt.length, ltMed: quantil(lt, 0.5), ltP85: quantil(lt, 0.85), ltEqMed: quantil(ltEq, 0.5), ltSolMed: quantil(ltSol, 0.5), lts: lt,
        noPrazo: base ? ok / base : null, baseSla: base,
        retrabalho: concl.length ? concl.filter(function (s) { return s.retornos > 0; }).length / concl.length : null,
        notas: notas, notaMed: media(notas), taxaResp: concl.length ? notas.length / concl.length : null,
        pctBom: notas.length ? notas.filter(function (x) { return x >= 0.8 * (av ? av.max : 5); }).length / notas.length : null
      };
    }
    var atual = fluxo(de, ate);
    var ant = !S.semAnt && pa && S.janelaDe && new Date(pa.de.getTime() - H) >= new Date(S.janelaDe.getTime() - 1000) ? fluxo(pa.de, pa.ate) : null;

    // Em aberto agora (ignora o período; respeita os filtros de campo)
    var abertas = todos.filter(function (s) { return s.ativo; });
    var idades = abertas.filter(function (s) { return s.inicio; }).map(function (s) { return dias(s.inicio, agora); });
    var aguardandoSol = abertas.filter(function (s) { return s.tarefaAtual && ehSol(s.tarefaAtual.etapa); });
    var aberto = {
      andamento: abertas.length,
      vencidas: abertas.filter(function (s) { return s.atrasada; }).length,
      idadeMed: quantil(idades, 0.5),
      idadeMax: idades.length ? Math.max.apply(null, idades) : null,
      comSolicitante: aguardandoSol.length,
      maisAntigas: abertas.filter(function (s) { return s.inicio; }).sort(function (a, b) { return a.inicio - b.inicio; }).slice(0, 5),
      acimaP85: atual.nLt >= CFG.minAmostra ? idades.filter(function (x) { return x > atual.ltP85; }).length : null
    };
    var faixas = [["Até 2 dias", -1, 2], ["3 a 7 dias", 2, 7], ["8 a 15 dias", 7, 15], ["Mais de 15", 15, 1e9]].map(function (f) {
      return { rot: f[0], q: idades.filter(function (d) { return d > f[1] && d <= f[2]; }).length };
    });

    // Etapas: paradas e vencidas contam solicitações (não tarefas); fila de grupo e solicitante separados.
    var mapa = {}, ordem = [];
    function reg(nome) {
      if (!mapa[nome]) { mapa[nome] = { pos: [], dur: [], comPrazo: 0, noPrazo: 0, abertas: {}, vencidas: {}, idades: [], passagens: 0, retornos: 0, resp: {}, fila: 0, an: {} }; ordem.push(nome); }
      return mapa[nome];
    }
    var pisoP = new Date(de.getTime() - H);
    todos.forEach(function (s) {
      var vistaAberta = {};
      s.tarefas.forEach(function (t) {
        if (t.sistema) return;
        var e = reg(t.etapa);
        if (t.inicio && s.inicio) e.pos.push(t.inicio - s.inicio);
        if (t.aberta) {
          if (!s.ativo) return;
          e.abertas[s.id] = 1;
          if (t.atrasada) e.vencidas[s.id] = 1;
          if (t.inicio && !vistaAberta[t.etapa]) { e.idades.push(dias(t.inicio, agora)); vistaAberta[t.etapa] = 1; }
          var quem = t.porSolicitante || ehSol(t.etapa) ? "Solicitante" : t.fila ? "Fila do grupo" : t.executor && !t.tecnico ? t.executor : null;
          if (t.fila) e.fila++;
          if (quem) e.resp[quem] = (e.resp[quem] || 0) + 1;
        } else if (entre(t.fim, de, ate) && s.inicio && s.inicio >= pisoP) {
          if (t.inicio) e.dur.push(dias(t.inicio, t.fim));
          if (t.prazo) { e.comPrazo++; if (!t.atrasada) e.noPrazo++; }
        }
        if (entre(t.inicio, de, ate)) { e.passagens++; if (t.retorno) e.retornos++; }
        // Quem atendeu: só analistas (sem solicitante, conta técnica ou fila de grupo).
        if (papelTarefa(t) === "Analista" && ((t.aberta && s.ativo) || (!t.aberta && entre(t.fim, de, ate)))) {
          var x = e.an[t.executor] || (e.an[t.executor] = { nome: t.executor, concl: 0, ab: 0, dur: [], comPrazo: 0, noPrazo: 0 });
          if (t.aberta) x.ab++;
          else { x.concl++; if (t.inicio) x.dur.push(dias(t.inicio, t.fim)); if (t.prazo) { x.comPrazo++; if (!t.atrasada) x.noPrazo++; } }
        }
      });
    });
    var etapas = ordem.map(function (k) {
      var e = mapa[k], nAb = Object.keys(e.abertas).length;
      var respTop = Object.keys(e.resp).sort(function (a, b) { return e.resp[b] - e.resp[a]; })[0] || null;
      return {
        nome: k, pos: quantil(e.pos, 0.5) || 0, solicitante: ehSol(k), raia: (S.raias || {})[k] || "",
        abertas: nAb, vencidas: Object.keys(e.vencidas).length, idadeMed: quantil(e.idades, 0.5), fila: e.fila,
        concluidas: e.dur.length, med: quantil(e.dur, 0.5), p85: quantil(e.dur, 0.85),
        pctPrazo: e.comPrazo ? e.noPrazo / e.comPrazo : null, nPrazo: e.comPrazo,
        passagens: e.passagens, pctRetorno: e.passagens ? e.retornos / e.passagens : null,
        tempo: soma(e.dur) + soma(e.idades), respTop: respTop,
        porAnalista: Object.keys(e.an).map(function (n) { var x = e.an[n]; return { nome: n, concl: x.concl, ab: x.ab, med: quantil(x.dur, 0.5), p85: quantil(x.dur, 0.85), pctPrazo: x.comPrazo ? x.noPrazo / x.comPrazo : null, nPrazo: x.comPrazo }; })
          .sort(function (a, b) { return (b.concl + b.ab) - (a.concl + a.ab); })
      };
    }).filter(function (e) { return e.abertas || e.concluidas || e.passagens; })
      .sort(function (a, b) { return a.pos - b.pos; });
    var tempoTot = soma(etapas.map(function (e) { return e.tempo; }));
    var tempoEq = soma(etapas.filter(function (e) { return !e.solicitante; }).map(function (e) { return e.tempo; }));
    etapas.forEach(function (e) { e.part = tempoTot ? e.tempo / tempoTot : 0; e.partEq = !e.solicitante && tempoEq ? e.tempo / tempoEq : null; });

    // Analistas: só tarefas da equipe (sem solicitante, sem contas técnicas, sem fila de grupo)
    var am = {}, tec = { n: 0, contas: {} }, filaN = 0;
    todos.forEach(function (s) {
      s.tarefas.forEach(function (t) {
        if (t.sistema || t.porSolicitante || ehSol(t.etapa) || CFG.etapasForaDaCarga.indexOf(nomeEtapa(t.etapa)) > -1) return;
        var conta = (t.aberta && s.ativo) || (!t.aberta && entre(t.fim, de, ate));
        if (!conta) return;
        if (t.aberta && t.fila) { filaN++; return; }
        if (!t.executor) return;
        if (t.tecnico) { tec.n++; tec.contas[t.executor] = 1; return; }
        var a = am[t.executor] || (am[t.executor] = { nome: t.executor, concluidas: 0, abertas: 0, dur: [], comPrazo: 0, noPrazo: 0, etapas: {} });
        a.etapas[t.etapa] = (a.etapas[t.etapa] || 0) + 1;
        if (t.aberta) a.abertas++;
        else { a.concluidas++; if (t.inicio) a.dur.push(dias(t.inicio, t.fim)); if (t.prazo) { a.comPrazo++; if (!t.atrasada) a.noPrazo++; } }
      });
    });
    var analistas = Object.keys(am).map(function (k) {
      var a = am[k];
      return { nome: a.nome, concluidas: a.concluidas, abertas: a.abertas, med: quantil(a.dur, 0.5), pctPrazo: a.comPrazo ? a.noPrazo / a.comPrazo : null, nPrazo: a.comPrazo,
        etapas: Object.keys(a.etapas).sort(function (x, y) { return a.etapas[y] - a.etapas[x]; }).map(function (x) { return [x, a.etapas[x]]; }) };
    }).sort(function (a, b) { return (b.concluidas + b.abertas) - (a.concluidas + a.abertas); });

    // Série: entradas, conclusões e em andamento no fim de cada intervalo
    var R = Math.max(1, dias(de, ate)), passo = R <= 14 ? 1 : R <= 100 ? 7 : 30;
    var baldes = [];
    if (passo === 30) {
      for (var m = new Date(de.getFullYear(), de.getMonth(), 1); m <= ate; m = new Date(m.getFullYear(), m.getMonth() + 1, 1))
        baldes.push([new Date(Math.max(m.getTime(), de.getTime())), new Date(Math.min(fimDoMes(m).getTime(), ate.getTime()))]);
    } else {
      for (var k = 0; k < Math.ceil(R / passo); k++) {
        var i0 = new Date(de.getTime() + k * passo * DIA);
        baldes.push([i0, new Date(Math.min(ate.getTime(), i0.getTime() + passo * DIA))]);
      }
    }
    var serie = [];
    for (var b = 0; b < baldes.length; b++) {
      var iniB = baldes[b][0], fimB = baldes[b][1];
      var dentro = function (d) { return !!d && (b === 0 ? d >= iniB : d > iniB) && d <= fimB; };
      serie.push({
        rot: passo === 30 ? MESES[iniB.getMonth()].slice(0, 3) + "/" + String(iniB.getFullYear()).slice(2) : iniB.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        ab: atual.pool.filter(function (s) { return dentro(s.inicio); }).length,
        co: atual.pool.filter(function (s) { return !s.ativo && !s.cancelada && dentro(s.fim); }).length,
        wip: todos.filter(function (s) { return s.inicio && s.inicio <= fimB && (!s.fim || s.fim > fimB); }).length,
        lt: (function () { var cc = atual.pool.filter(function (s) { return !s.ativo && !s.cancelada && dentro(s.fim); }); return { med: quantil(cc.map(function (s) { return dias(s.inicio, s.fim); }), 0.5), rt: cc.length ? cc.filter(function (s) { return s.retornos > 0; }).length / cc.length : null }; })(),
        pz: (function () { var bb = 0, ok = 0; atual.pool.forEach(function (s) { s.tarefas.forEach(function (t) { if (!t.aberta && !t.sistema && t.prazo && dentro(t.fim)) { bb++; if (!t.atrasada) ok++; } }); }); return bb ? ok / bb : null; })()
      });
    }

    // Pico diário de entradas
    var porDia = {};
    atual.ent.forEach(function (s) { var d = fmtData(s.inicio); porDia[d] = (porDia[d] || 0) + 1; });
    var qd = Object.keys(porDia).map(function (d) { return [d, porDia[d]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var diasNoPeriodo = Math.max(1, Math.round(dias(de, ate)));
    var mediaDia = atual.entradas / diasNoPeriodo;
    var pico = qd.length && qd[0][1] >= Math.max(10, 4 * mediaDia) ? { dia: qd[0][0], q: qd[0][1], media: mediaDia } : null;

    // Resultados do fluxo (concluídas no período)
    var rm = {};
    atual.concl.forEach(function (s) { var r = s.resultado || "Sem resultado informado"; rm[r] = (rm[r] || 0) + 1; });
    var resultados = Object.keys(rm).map(function (k) { return { valor: k, q: rm[k], pct: rm[k] / atual.concl.length }; }).sort(function (a, b) { return b.q - a.q; });

    // Avaliação: distribuição das notas das concluídas no período
    var avaliacao = null;
    if (av) {
      var dist = {}, mx = av.max;
      // A distribuição ignora o próprio filtro de nota, para as outras notas continuarem visíveis.
      var conclTodas = S.sol.filter(function (s) { return passaFiltros(s, "__nota") && !s.ativo && !s.cancelada && entre(s.fim, de, ate) && s.inicio && s.inicio >= new Date(de.getTime() - H); });
      var notasTodas = conclTodas.map(notaDe).filter(function (x) { return x != null; });
      notasTodas.forEach(function (x) { var k = Math.round(x); dist[k] = (dist[k] || 0) + 1; });
      // Nota por analista: cada solicitação avaliada conta para todos os analistas que atuaram nela.
      var pa2 = {};
      atual.concl.forEach(function (s) {
        var nt = notaDe(s); if (nt == null) return;
        var nomes = {};
        s.tarefas.forEach(function (t) { if (papelTarefa(t) === "Analista") nomes[t.executor] = 1; });
        Object.keys(nomes).forEach(function (n) { (pa2[n] = pa2[n] || []).push(nt); });
      });
      var porAnalistaNota = Object.keys(pa2).map(function (n) {
        var v = pa2[n];
        return { nome: n, n: v.length, media: media(v), baixas: v.filter(function (x) { return x <= 0.6 * mx; }).length, altas: v.filter(function (x) { return x >= 0.8 * mx; }).length };
      }).sort(function (x, y) { return y.n - x.n; });
      var rot = {};
      if (av.rotulo) atual.concl.forEach(function (s) { var r = valorCampo(s, av.rotulo), n = CFG.escalaAvaliacao[semAcento(r)]; if (r && n != null && !rot[n]) rot[n] = r; });
      var niveis = [];
      for (var n = mx; n >= (mx === 10 ? 0 : 1); n--) niveis.push({ n: n, rot: rot[n] || (mx === 5 ? ["", "Muito ruim", "Ruim", "Regular", "Bom", "Ótimo"][n] : String(n)), q: dist[n] || 0 });
      avaliacao = { max: mx, niveis: niveis, campo: av.nota || av.rotulo, total: notasTodas.length, porAnalista: porAnalistaNota };
    }

    // Campos numéricos (entradas do período)
    var numericos = camposNumericos(flow).map(function (c) {
      var v = atual.ent.map(function (s) { return numero(valorCampo(s, c.campo)); }).filter(function (x) { return x != null; });
      return { rotulo: c.rotulo, n: v.length, soma: soma(v), media: media(v), med: quantil(v, 0.5) };
    }).filter(function (x) { return x.n; });

    var c = { serieDatas: baldes, atual: atual, ant: ant, aberto: aberto, faixas: faixas, etapas: etapas, analistas: analistas, tecnicas: tec, filaN: filaN, serie: serie, resultados: resultados, numericos: numericos, sla: sla, avaliacao: avaliacao, pico: pico, primeira: primeira, tempoTot: tempoTot, tempoEq: tempoEq };
    c.insights = insights(c);
    return c;
  }

  // Frases geradas por regras simples e auditáveis. Cada uma traz o número que a sustenta.
  function insights(c) {
    var out = [], a = c.atual, p = c.ant, min = CFG.minAmostra, e = c.aberto;
    if (S.truncado) out.push(["alerta", "A consulta atingiu o limite de páginas da API. Os números abaixo podem estar incompletos."]);
    if (a.concluidas > 0 && pequena(a.nLt)) out.push(["info", "Só " + plural(a.nLt, "solicitação concluída", "solicitações concluídas") + " no período. Tempos e percentuais ainda são indicativos (mínimo para conclusões: " + min + ")."]);
    var etSol = c.etapas.filter(function (x) { return x.solicitante; });
    var partSol = c.tempoTot ? (c.tempoTot - c.tempoEq) / c.tempoTot : 0;
    if (etSol.length && partSol >= 0.3) out.push(["alerta", Math.round(partSol * 100) + "% do tempo nas etapas está com o solicitante (" + etSol.map(function (x) { return rotuloEtapa(x.nome); }).join(", ") + ")" + (a.nLt >= min && a.ltEqMed != null ? ". Sem esse tempo, o lead time mediano cai de " + fmtDur(a.ltMed) + " para " + fmtDur(a.ltEqMed) + "." : ".")]);
    var paradosSol = S.sol.filter(function (s) { return s.ativo && s.tarefaAtual && s.tarefaAtual.inicio && etSol.some(function (x) { return x.nome === s.tarefaAtual.etapa; }) && passaFiltros(s) && dias(s.tarefaAtual.inicio, new Date()) > 7; });
    if (paradosSol.length >= 3) out.push(["alerta", plural(paradosSol.length, "solicitação aguarda", "solicitações aguardam") + " o solicitante há mais de 7 dias. Vale avaliar lembrete automático ou encerramento após um prazo sem resposta."]);
    var saidas = a.concluidas + a.canceladas;
    if (a.entradas >= min && a.entradas > saidas * 1.1) out.push(["alerta", "Entraram " + fmtInt(a.entradas) + " e saíram " + fmtInt(saidas) + " solicitações no período: o volume em aberto tende a aumentar."]);
    else if (saidas >= min && saidas > a.entradas * 1.1) out.push(["ok", "Saíram " + fmtInt(saidas) + " e entraram " + fmtInt(a.entradas) + " solicitações no período: o volume em aberto está diminuindo."]);
    if (c.pico) out.push(["info", "Pico de " + fmtInt(c.pico.q) + " entradas em " + c.pico.dia + " (média de " + fmtNum(c.pico.media) + " por dia no período). Vale verificar se foi uma carga em lote."]);
    if (p && a.nLt >= min && p.nLt >= min && p.ltMed > 0) {
      var v = (a.ltMed - p.ltMed) / p.ltMed;
      if (Math.abs(v) >= 0.15) out.push([v > 0 ? "alerta" : "ok", "O lead time mediano " + (v > 0 ? "subiu " : "caiu ") + Math.abs(Math.round(v * 100)) + "% em relação ao período anterior (" + fmtDur(p.ltMed) + " → " + fmtDur(a.ltMed) + ")."]);
    }
    var top = c.etapas.filter(function (x) { return !x.solicitante; }).sort(function (x, y) { return y.partEq - x.partEq; })[0];
    if (top && c.etapas.filter(function (x) { return !x.solicitante; }).length > 1 && top.partEq >= 0.4) out.push(["alerta", "Entre as etapas da equipe, \"" + rotuloEtapa(top.nome) + "\" concentra " + Math.round(top.partEq * 100) + "% do tempo."]);
    c.etapas.forEach(function (x) {
      if (x.passagens >= min && x.pctRetorno >= 0.1) out.push(["alerta", Math.round(x.pctRetorno * 100) + "% das passagens por \"" + rotuloEtapa(x.nome) + "\" foram retornos depois de outra etapa (" + x.passagens + " passagens no período)."]);
    });
    var filaTop = c.etapas.slice().sort(function (x, y) { return y.fila - x.fila; })[0];
    if (c.filaN >= min && filaTop) out.push(["info", plural(c.filaN, "tarefa está", "tarefas estão") + " na fila de grupo, sem responsável definido; a maior parte em \"" + rotuloEtapa(filaTop.nome) + "\"."]);
    if (e.acimaP85) out.push(["alerta", plural(e.acimaP85, "solicitação em andamento já passou", "solicitações em andamento já passaram") + " do tempo em que 85% costumam ser concluídas (" + fmtDur(a.ltP85) + ")."]);
    if (e.vencidas) {
      var ev = c.etapas.slice().sort(function (x, y) { return y.vencidas - x.vencidas; })[0];
      out.push(["alerta", plural(e.vencidas, "solicitação em andamento tem", "solicitações em andamento têm") + " tarefa vencida" + (ev && ev.vencidas ? "; a maior parte está em \"" + rotuloEtapa(ev.nome) + "\" (" + ev.vencidas + ")" + (ev.solicitante ? ", etapa do solicitante" : "") : "") + "."]);
    }
    if (c.avaliacao && a.notas.length >= min) out.push([a.notaMed >= 0.8 * c.avaliacao.max ? "ok" : "alerta", "Avaliação média de " + fmtNum(a.notaMed) + " (de " + c.avaliacao.max + ") com " + a.notas.length + " respostas; " + fmtPct(a.taxaResp) + " das concluídas foram avaliadas."]);
    return out;
  }

  // ======================= CARGA =======================
  async function carregar(manterFiltros) {
    var proc = lista()[S.proc];
    S.carregando = true; S.erro = ""; S.aviso = ""; S.etapaSel = null; S.pag = 0; S.tabEtapa = null;
    if (!manterFiltros) { S.filtros = {}; S.linhas = [""]; }
    desenhar();
    var agora = new Date(), de = inicioNecessario();
    S.janelaDe = de;
    try {
      if (!proc || !proc.flowId) throw new Error("Informe o código do processo no campo Código.");
      try {
        if (CFG.descobertaAutomatica && !S.descobertos[proc.flowId]) {
          try { S.descobertos[proc.flowId] = await descobrirCampos(proc, de, agora); } catch (e) { S.descobertos[proc.flowId] = []; }
          await camposDoDesign(proc);
        }
        S.brutos = await buscarRelatorio(proc, de, agora);
        S.fonte = "Relatório (" + CFG.urlRelatorio + ")";
      } catch (e) {
        if (e.status && e.status !== 429) {
          S.aviso = "O relatório não respondeu (" + e.message + "). Mostrando só as solicitações em que você participa.";
          S.brutos = await buscarLista(proc, de);
          S.fonte = "Lista /api/2/instances (só as suas)";
          S.truncado = false;
        } else throw e;
      }
      S.histMapa = camposHistorico(S.gradeCampos[proc.flowId] || []);
      S.sol = normalizar(S.brutos);
      traduzirUsuarios();
      if (await buscarNomesUsuarios()) traduzirUsuarios();
      papelEtapas();
      S.consultadoEm = new Date();
      var auto = modoAutomatico(proc.flowId);
      var base = auto ? (S.descobertos[proc.flowId] || []).map(function (n) { return { campo: n, rotulo: rotuloAuto(n) }; }) : camposManuais(proc.flowId);
      var cl = classificar(base, S.sol, auto);
      S.aval[proc.flowId] = detectarAvaliacao(base.map(function (x) { return x.campo; }), S.sol);
      var av = S.aval[proc.flowId];
      S.camposAuto[proc.flowId] = cl.cat;
      // A nota aparece no bloco de avaliação, não na lista de campos numéricos.
      S.camposNum[proc.flowId] = cl.num.filter(function (x) { return !av || x.campo !== av.nota; });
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
    var flow = (lista()[S.proc] || {}).flowId;
    var cf = pega(i, CAMPOS.campos);
    var nomesForm = Array.isArray(cf) ? cf.map(function (x) { return x.name || x.fieldName || x.id; }) : cf ? Object.keys(cf) : [];
    return {
      total: brutos.length,
      janelaConsultada: fmtData(S.janelaDe) + " a " + fmtData(new Date()),
      limiteDePaginasAtingido: S.truncado,
      camposSolicitacao: Object.keys(i),
      camposTarefa: Object.keys(tc),
      camposFormulario: nomesForm.filter(function (n, k) { return nomesForm.indexOf(n) === k; }),
      camposDeTabela: Object.keys(S.grade),
      camposDescobertos: (S.descobertos[flow] || []).length,
      camposDeCategoria: camposDoProcesso(flow).map(function (c) { return c.campo; }),
      camposNumericos: camposNumericos(flow).map(function (c) { return c.campo; }),
      executorEncontrado: !!nomeExecutor(pega(tc, CAMPOS.tExecutor)),
      solicitanteNaApi: brutos.filter(function (b) { return !!(nomeExecutor(pega(b, CAMPOS.solicitante)) || nomeExecutor(pega(b, ["requester"]))); }).length + " de " + brutos.length,
      camposDoSolicitante: (function () { var r = pega(i, ["requester"]); return r && typeof r === "object" ? Object.keys(r) : typeof r; })(),
      etapasDoSolicitante: Object.keys(S.papel || {}).filter(ehSol),
      prazoDaTarefaEncontrado: !!pega(tc, CAMPOS.tPrazo),
      slaDoProcessoConfigurado: slaDias()
    };
  }

  // ======================= EXPORTAÇÃO =======================
  function carregarScript(src) {
    return new Promise(function (ok, falha) {
      var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = falha; document.head.appendChild(s);
    });
  }
  function dur2(v) { return v == null ? "" : +v.toFixed(2); }
  function pct2(v) { return v == null ? "" : Math.round(v * 100) + "%"; }
  function linhasTabela() {
    var agora = new Date();
    return filtrados().filter(function (s) { return s.ativo || noPeriodo(s.inicio); }).map(function (s) {
      var t = s.tarefaAtual;
      return {
        s: s, id: s.id, link: s.link, inicio: s.inicio, fim: s.fim,
        situacao: s.ativo ? "Em andamento" : s.cancelada ? "Cancelada" : "Concluída",
        etapa: s.etapaAtual, resp: comQuem(s), solicitante: s.solicitante || "",
        tempo: s.inicio ? dias(s.inicio, s.ativo ? agora : (s.fim || agora)) : null,
        tempoEtapa: t && t.inicio ? dias(t.inicio, agora) : null,
        nota: notaDe(s),
        analistas: s.tarefas.filter(function (x) { return papelTarefa(x) === "Analista"; }).map(function (x) { return x.executor; }).filter(function (n, i, l) { return l.indexOf(n) === i; }),
        vencida: s.atrasada, retornos: s.retornos
      };
    });
  }
  function linhasExport() {
    var c = calcular(), proc = lista()[S.proc], a = c.atual;
    var cab = [["Painel de analytics - " + proc.nome], ["Período: " + rotuloPeriodo()], ["Exportado por " + usuarioLogado() + " em " + fmtDataHora(new Date()) + " - USO INTERNO"], []];
    if (temFiltros()) cab.splice(2, 0, ["Filtros: " + textoFiltros()]);
    var camposForm = camposDoProcesso(proc.flowId);
    var sol = cab.concat([["ID", "Link", "Abertura", "Conclusão", "Situação", "Solicitante", "Analistas que atenderam", "Nota da avaliação", "Etapa atual", "Com quem está", "Lead time ou idade (dias)", "Tempo na etapa atual (dias)", "Tarefa vencida", "Retornos"].concat(camposForm.map(function (f) { return f.rotulo; }))])
      .concat(linhasTabela().map(function (r) {
        return [r.id, r.link || "", fmtData(r.inicio), fmtData(r.fim), r.situacao, r.solicitante, r.analistas.join(" | "), r.nota == null ? "" : r.nota, r.etapa, r.resp, dur2(r.tempo), dur2(r.tempoEtapa), r.vencida ? "Sim" : "Não", r.retornos].concat(camposForm.map(function (f) { return valorCampo(r.s, f.campo); }));
      }));
    var dist = cab.concat([["Campo", "Valor", "Entradas", "%", "Lead time mediano (dias)", "Concluídas usadas no lead time", "% com tarefa vencida", "Nota média", "Avaliações"]]);
    camposForm.forEach(function (f) { distribuicao(f.campo).forEach(function (d) { dist.push([f.rotulo, d.valor, d.q, pct2(d.pct), dur2(d.lead), d.nLead, pct2(d.pctAtraso), d.nota == null ? "" : +d.nota.toFixed(2), d.nNota]); }); });
    var et = cab.concat([["Etapa", "Do solicitante", "Em andamento", "Vencidas", "Idade mediana das abertas (dias)", "Concluídas no período", "Tempo mediano (dias)", "Tempo P85 (dias)", "% no prazo", "Passagens no período", "% retorno", "% do tempo"]]).concat(c.etapas.map(function (e) {
      return [e.nome, e.solicitante ? "Sim" : "Não", e.abertas, e.vencidas, dur2(e.idadeMed), e.concluidas, dur2(e.med), dur2(e.p85), pct2(e.pctPrazo), e.passagens, pct2(e.pctRetorno), pct2(e.part)];
    }));
    var an = cab.concat([["Analista", "Tarefas concluídas no período", "Tarefas abertas agora", "Tempo mediano (dias)", "% no prazo", "Etapas que atendeu"]]).concat(c.analistas.map(function (x) {
      return [x.nome, x.concluidas, x.abertas, dur2(x.med), pct2(x.pctPrazo), x.etapas.map(function (e) { return e[0] + " (" + e[1] + ")"; }).join(" | ")];
    }));
    var ea = cab.concat([["Etapa", "Etapa do solicitante", "Analista", "Tarefas concluídas no período", "Tarefas abertas agora", "Tempo mediano (dias)", "Tempo P85 (dias)", "% no prazo"]]);
    c.etapas.forEach(function (e) { e.porAnalista.forEach(function (x) { ea.push([e.nome, e.solicitante ? "Sim" : "Não", x.nome, x.concl, x.ab, dur2(x.med), dur2(x.p85), pct2(x.pctPrazo)]); }); });
    if (c.tecnicas.n) an.push(["Contas técnicas (" + Object.keys(c.tecnicas.contas).join(", ") + ")", c.tecnicas.n, "", "", ""]);
    var ind = cab.concat([["Indicador", "Valor", "Período anterior", "Base"],
      ["Entradas", a.entradas, c.ant ? c.ant.entradas : "", "fluxo do período"],
      ["Concluídas", a.concluidas, c.ant ? c.ant.concluidas : "", "fluxo do período"],
      ["Canceladas", a.canceladas, c.ant ? c.ant.canceladas : "", "fluxo do período"],
      ["Lead time mediano (dias)", dur2(a.ltMed), c.ant ? dur2(c.ant.ltMed) : "", a.nLt + " concluídas"],
      ["Lead time P85 (dias)", dur2(a.ltP85), c.ant ? dur2(c.ant.ltP85) : "", a.nLt + " concluídas"],
      ["No prazo", pct2(a.noPrazo), c.ant ? pct2(c.ant.noPrazo) : "", c.sla ? "SLA do processo: " + c.sla + " dias" : "prazo das tarefas (" + a.baseSla + ")"],
      ["Com retorno", pct2(a.retrabalho), c.ant ? pct2(c.ant.retrabalho) : "", "concluídas no período"],
      ["Lead time com a equipe, mediana (dias)", dur2(a.ltEqMed), c.ant ? dur2(c.ant.ltEqMed) : "", "sem etapas do solicitante"],
      ["Avaliação média", a.notaMed == null ? "" : +a.notaMed.toFixed(2), c.ant && c.ant.notaMed != null ? +c.ant.notaMed.toFixed(2) : "", a.notas.length + " respostas"],
      ["Taxa de resposta da avaliação", pct2(a.taxaResp), c.ant ? pct2(c.ant.taxaResp) : "", "avaliadas ÷ concluídas"],
      ["Em andamento", c.aberto.andamento, "", "em aberto agora"],
      ["Aguardando o solicitante", c.aberto.comSolicitante, "", "em aberto agora"],
      ["Com tarefa vencida", c.aberto.vencidas, "", "em aberto agora"],
      ["Tempo em aberto, mediana (dias)", dur2(c.aberto.idadeMed), "", "em aberto agora"]])
      .concat([[], ["Há quanto tempo estão abertas", ""]]).concat(c.faixas.map(function (f) { return [f.rot, f.q]; }))
      .concat([[], ["Resultado do fluxo (concluídas no período)", ""]]).concat(c.resultados.map(function (r) { return [r.valor, r.q, pct2(r.pct)]; }));
    var defs = [["Indicador", "O que é", "Como é calculado"]].concat(Object.keys(DEF).map(function (k) { return DEF[k]; }));
    var ins = [["Tipo", "Insight"]].concat(c.insights.map(function (i) { return [i[0], i[1]]; }));
    var na = cab.concat([["Analista", "Solicitações avaliadas que atendeu", "Nota média", "Notas baixas", "Notas altas"]]).concat(c.avaliacao ? c.avaliacao.porAnalista.map(function (x) { return [x.nome, x.n, +x.media.toFixed(2), x.baixas, x.altas]; }) : []);
    var abas = { Indicadores: ind, Insights: ins, Solicitacoes: sol, Etapas: et, "Etapa x Analista": ea, Analistas: an, Assuntos: dist, Definicoes: defs };
    if (c.avaliacao) abas["Nota x Analista"] = na;
    return abas;
  }
  function hojeISO() { return new Date().toISOString().slice(0, 10); }
  // Gera .xlsx (ou CSV da aba principal, se o gerador não carregar). comFiltro: abas que ganham autofiltro.
  async function baixarXlsx(abas, nome, abaCsv, comFiltro) {
    try {
      if (!window.XLSX) await carregarScript(CFG.xlsxCdn);
      var X = window.XLSX, wb = X.utils.book_new();
      Object.keys(abas).forEach(function (k) {
        var dados = abas[k], ws = X.utils.aoa_to_sheet(dados, { cellDates: true, dateNF: "dd/mm/yyyy hh:mm" });
        if (comFiltro && comFiltro.indexOf(k) > -1 && dados.length > 1) ws["!autofilter"] = { ref: ws["!ref"] };
        var ref = comFiltro && comFiltro.indexOf(k) > -1 ? dados[0] : dados.reduce(function (m, l) { return l.length > m.length ? l : m; }, []);
        ws["!cols"] = (ref || []).map(function (h, c) {
          var m = comFiltro && comFiltro.indexOf(k) > -1 ? String(h || "").length : 8;
          dados.slice(0, 300).forEach(function (l) { var v = l[c]; m = Math.max(m, v instanceof Date ? 16 : String(v == null ? "" : v).length); });
          return { wch: Math.min(45, Math.max(8, m + 2)) };
        });
        X.utils.book_append_sheet(wb, ws, k.slice(0, 31));
      });
      X.writeFile(wb, nome + ".xlsx");
    } catch (e) {
      var csv = abas[abaCsv].map(function (l) { return l.map(function (v) { v = v instanceof Date ? fmtDataHora(v) : v; return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
      var el = document.createElement("a");
      el.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
      el.download = nome + ".csv"; el.click();
      avisar("Não consegui carregar o gerador de Excel; baixei a aba principal em CSV.");
    }
  }
  async function exportarExcel() {
    if (!S.sol.length) return avisar("Não há dados para exportar.");
    await baixarXlsx(linhasExport(), "Analytics " + lista()[S.proc].nome + " " + hojeISO(), "Solicitacoes");
  }

  // ---------- Excel analítico: uma linha por solicitação, todos os campos do formulário ----------
  function num2(v) { return v == null || isNaN(v) ? "" : +v.toFixed(2); }
  function valorBruto(v) {
    if (v == null) return "";
    if (Array.isArray(v)) return v.map(valorBruto).filter(function (x) { return x !== ""; }).join(" | ");
    if (typeof v === "object") return String(v.text || v.name || v.label || v.value || JSON.stringify(v));
    return String(v).trim();
  }
  // Nomes de todos os campos: tela de detalhe de uma solicitação + o que já veio da API.
  async function todosOsCampos() {
    var nomes = [], vistos = {};
    function add(n) { n = String(n || "").replace(/^inp/, ""); if (n && !vistos[n]) { vistos[n] = 1; nomes.push(n); } }
    var comLink = S.sol.find(function (x) { return x.link; });
    if (comLink) {
      try {
        var html = await (await fetch(comLink.link, { credentials: "same-origin" })).text();
        new DOMParser().parseFromString(html, "text/html").querySelectorAll("[xname]").forEach(function (e) { add(e.getAttribute("xname")); });
      } catch (e) {}
    }
    S.brutos.forEach(function (b) {
      var cf = pega(b, CAMPOS.campos);
      if (Array.isArray(cf)) cf.forEach(function (c) { add(c.name || c.fieldName || c.id); }); else if (cf) Object.keys(cf).forEach(add);
    });
    return nomes;
  }
  async function buscarComCampos(proc, nomes, progresso) {
    try { return await buscarRelatorio(proc, S.janelaDe, new Date(), nomes, progresso); }
    catch (e) {
      if (!e.status || e.status === 429 || nomes.length <= 20) throw e;
      // Lista longa recusada pela API: busca em blocos de 20 campos e junta por solicitação.
      var porId = {}, ordem = [], trunc = false;
      for (var i = 0; i < nomes.length; i += 20) {
        var lote = await buscarRelatorio(proc, S.janelaDe, new Date(), nomes.slice(i, i + 20), progresso);
        trunc = trunc || lote.truncado;
        lote.forEach(function (b) {
          var id = pega(b, CAMPOS.id), cf = [].concat(pega(b, CAMPOS.campos) || []);
          if (!porId[id]) { b.formFields = cf; porId[id] = b; ordem.push(id); }
          else porId[id].formFields = porId[id].formFields.concat(cf);
        });
      }
      var out = ordem.map(function (id) { return porId[id]; });
      out.truncado = trunc;
      return out;
    }
  }
  // Números e datas viram tipos do Excel; códigos, documentos e valores com zero à esquerda ficam como texto.
  var NAO_NUMERO = /cpf|cnpj|telefone|celular|fone|whats|\brg\b|cep|matricula|chapa|conta|agencia|pix|protocolo/i;
  function tipar(nome, v) {
    if (typeof v !== "string" || !v || v.indexOf(" | ") > -1) return v;
    if (/^-?\d+([.,]\d+)?$/.test(v) && !/^-?0\d/.test(v) && !CFG.camposCodigo.test(nome) && !NAO_NUMERO.test(nome) && v.replace(/\D/g, "").length < 12) return numero(v);
    var m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/) || null;
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) { var d = new Date(v); if (!isNaN(d)) return d; }
    return v;
  }
  function linhasAnaliticas(brutos, nomes, incluirSens) {
    var agora = new Date(), ids = {};
    linhasTabela().forEach(function (r) { ids[String(r.id)] = r; }); // período, filtros e em andamento
    var ehTabela = function (n) { return !!S.grade[n] || /^hist[A-Z_]/.test(n); };
    var usar = nomes.filter(function (n) { return (incluirSens || !CFG.camposSensiveis.test(n)) && (CFG.analiticoIncluiTabelas || !ehTabela(n)); });
    // Etapas na ordem típica do fluxo, para as colunas "Quem atendeu" e "Tempo" por etapa.
    var ordemEt = calcular().etapas.map(function (e) { return e.nome; });
    Object.keys(S.papel || {}).forEach(function (n) { if (ordemEt.indexOf(n) < 0) ordemEt.push(n); });
    var excluidos = nomes.filter(function (n) { return usar.indexOf(n) < 0; });
    var fixos = ["ID", "Link", "Abertura", "Conclusão", "Status", "Resultado do fluxo", "Solicitante", "Analistas que atenderam", "Etapa atual", "Com quem está", "Nota da avaliação", "Lead time ou idade (dias)", "Tempo na etapa atual (dias)", "Tarefa vencida", "Retornos"];
    var colEt = [];
    ordemEt.forEach(function (n) { colEt.push("Quem atendeu - " + n, "Tempo - " + n + " (dias)"); });
    var cab = fixos.concat(colEt).concat(usar.map(rotuloAuto));
    var linhas = [], tarefas = [["ID da solicitação", "Solicitante", "Etapa", "Quem atendeu", "Papel", "Início", "Fim", "Prazo", "Situação", "No prazo", "Duração ou idade (dias)", "Retorno"]];
    brutos.forEach(function (b) {
      var r = ids[String(pega(b, CAMPOS.id))];
      if (!r) return;
      var vals = {}, cf = pega(b, CAMPOS.campos);
      if (Array.isArray(cf)) cf.forEach(function (c) { var k = c.name || c.fieldName || c.id; if (k) (vals[k] = vals[k] || []).push(c.value != null ? c.value : c.values); });
      else if (cf) Object.keys(cf).forEach(function (k) { vals[k] = [cf[k]]; });
      var porEt = ordemEt.map(function (n) {
        var ts = r.s.tarefas.filter(function (t) { return t.etapa === n && !t.sistema; });
        if (!ts.length) return ["", ""];
        var quem = [];
        ts.forEach(function (t) { var q = t.porSolicitante ? "Solicitante" : quemTarefa(t); if (q && quem.indexOf(q) < 0) quem.push(q); });
        return [quem.join(" | "), num2(soma(ts.map(function (t) { return t.inicio ? dias(t.inicio, t.fim || agora) : 0; })))];
      }).reduce(function (a, x) { return a.concat(x); }, []);
      linhas.push([r.id, r.link || "", r.inicio || "", r.fim || "", r.situacao, r.s.resultado || "", r.solicitante, r.analistas.join(" | "), r.etapa, r.resp, r.nota == null ? "" : r.nota, num2(r.tempo), r.s.ativo ? num2(r.tempoEtapa) : "", r.vencida ? "Sim" : "Não", r.retornos].concat(porEt).concat(usar.map(function (n) { return tipar(n, valorBruto(vals[n])); })));
      r.s.tarefas.forEach(function (t) {
        tarefas.push([r.id, r.solicitante, t.etapa, quemTarefa(t), papelTarefa(t), t.inicio || "", t.fim || "", t.prazo || "", t.aberta ? "Aberta" : "Concluída", t.prazo ? (t.atrasada ? "Não" : "Sim") : "", num2(t.inicio ? dias(t.inicio, t.fim || agora) : null), t.retorno ? "Sim" : ""]);
      });
    });
    var dic = [["Nome técnico", "Coluna no Excel", "Situação"]].concat(nomes.map(function (n) {
      return [n, rotuloAuto(n), usar.indexOf(n) > -1 ? (ehTabela(n) ? "Incluído (campo de tabela: valores separados por |)" : "Incluído") : ehTabela(n) ? "Excluído: campo de tabela/histórico (CFG.analiticoIncluiTabelas)" : "Excluído: dado pessoal (CFG.analiticoIncluiPessoais)"];
    }));
    return { cab: cab, linhas: linhas, tarefas: tarefas, dic: dic, excluidos: excluidos };
  }
  async function exportarAnalitico() {
    if (!S.sol.length) return avisar("Não há dados para exportar.");
    if (S.exportando) return avisar("Já existe uma exportação em andamento.");
    S.exportando = true;
    var proc = lista()[S.proc];
    try {
      avisar("Lendo os campos do processo…", true);
      var nomes = await todosOsCampos();
      var brutos = await buscarComCampos(proc, nomes, function (n) { avisar("Buscando dados analíticos… " + fmtInt(n) + " solicitações", true); });
      var A = linhasAnaliticas(brutos, nomes, CFG.analiticoIncluiPessoais);
      var sobre = [
        ["Dados analíticos - " + proc.nome],
        ["Solicitações: abertas no período (" + rotuloPeriodo() + ") e todas em andamento" + (temFiltros() ? " · filtros: " + textoFiltros() : "")],
        ["Exportado por " + usuarioLogado() + " em " + fmtDataHora(new Date()) + " - USO INTERNO"],
        ["Solicitações: " + A.linhas.length + " · tarefas: " + (A.tarefas.length - 1)],
        ["Colunas \"Quem atendeu - etapa\": analistas de cada etapa (\"Solicitante\" quando foi quem abriu; vários nomes separados por |). Aba Tarefas: uma linha por tarefa, com o papel de quem atendeu."],
        [A.excluidos.length ? "Campos excluídos (" + A.excluidos.length + "), detalhes na aba Campos: " + A.excluidos.join(", ") : "Nenhum campo excluído."],
        [CFG.analiticoIncluiPessoais ? "Pode conter dados pessoais. Uso interno: não envie para fora da área nem guarde em pasta compartilhada sem controle de acesso." : ""],
        [brutos.truncado ? "ATENÇÃO: a API atingiu o limite de páginas; podem faltar solicitações." : ""],
        ["Datas no fuso do navegador. Tempos em dias corridos. Campos de tabela trazem os valores separados por |."]
      ].filter(function (l) { return l[0]; });
      await baixarXlsx({ Solicitacoes: [A.cab].concat(A.linhas), Tarefas: A.tarefas, Campos: A.dic, Sobre: sobre }, "Dados analiticos " + proc.nome + " " + hojeISO(), "Solicitacoes", ["Solicitacoes", "Tarefas"]);
      avisar("Excel analítico gerado: " + fmtInt(A.linhas.length) + " solicitações, " + (A.cab.length - 15) + " colunas de etapas e campos.");
    } catch (e) {
      avisar("Não consegui gerar o Excel analítico: " + (e.message || e));
    }
    S.exportando = false;
  }

  // ---------- Relatório em PDF no formato de slides (16:9) ----------
  // Cada slide tem tamanho fixo e conteúdo dividido em partes que cabem nele: nada é cortado entre páginas.
  function partes(l, n) { var out = []; for (var i = 0; i < l.length; i += n) out.push(l.slice(i, i + n)); return out.length ? out : [[]]; }
  function htmlRelatorio() {
    var c = calcular(), a = c.atual, p = c.ant || {}, proc = lista()[S.proc], e = c.aberto;
    var contexto = proc.nome + " · " + rotuloPeriodo() + (temFiltros() ? " · " + textoFiltros() : "");
    var slides = [];
    function slide(titulo, sub, corpo) { slides.push({ t: titulo, s: sub, c: corpo }); }
    function k(chave, valor, sub, dlt, cor) { return '<div class="k"><small>' + esc(DEF[chave][0]) + '</small><b style="color:' + (cor || "#1d1934") + '">' + valor + "</b><span>" + sub + "</span>" + (dlt || "") + "</div>"; }
    function barra(v, max, cor) { return '<div class="bar"><i style="width:' + (max ? Math.max(1.5, v / max * 100) : 0) + "%;background:" + cor + '"></i></div>'; }

    // Resumo
    var subPrazo = c.sla ? "SLA de " + fmtNum(c.sla) + " dias · " + a.baseSla + " concluídas" : "prazo das tarefas · " + a.baseSla + " tarefas";
    var comp = S.semAnt ? "Sem comparação: primeira solicitação em " + fmtData(c.primeira) : periodoAnterior() ? (S.periodo === "mes" ? "Comparação com o mês anterior" + (S.ate < fimDoMes(S.de) ? " (mesmos dias)" : "") : "Comparação com o período anterior de mesmo tamanho") : "Sem comparação com o período anterior em períodos acima de 3 meses";
    slide("Resumo do período", comp,
      '<div class="lbl">Fluxo do período</div><div class="ks">' +
      k("entradas", fmtInt(a.entradas), "abertas no período", delta(a.entradas, p.entradas, Math.max(a.entradas, CFG.minAmostra), Math.max(p.entradas || 0, CFG.minAmostra), null, false)) +
      k("concluidas", fmtInt(a.concluidas), "finalizadas no período", delta(a.concluidas, p.concluidas, Math.max(a.concluidas, CFG.minAmostra), Math.max(p.concluidas || 0, CFG.minAmostra), true, false)) +
      k("canceladas", fmtInt(a.canceladas), "no período") +
      k("lead", ind(fmtDur(a.ltMed), a.nLt), "mediana · P85 " + fmtDur(a.ltP85) + " · " + a.nLt + " casos" + (c.tempoTot > c.tempoEq && a.ltEqMed != null ? " · com a equipe " + fmtDur(a.ltEqMed) : ""), delta(a.ltMed, p.ltMed, a.nLt, p.nLt || 0, false, false)) +
      k("prazo", ind(fmtPct(a.noPrazo), a.baseSla), subPrazo, delta(a.noPrazo, p.noPrazo, a.baseSla, p.baseSla || 0, true, true)) +
      k("retrabalho", ind(fmtPct(a.retrabalho), a.concluidas), "das concluídas", delta(a.retrabalho, p.retrabalho, a.concluidas, p.concluidas || 0, false, true)) +
      '</div><div class="lbl" style="margin-top:14px">Em aberto agora (independe do período)</div><div class="ks">' +
      k("andamento", fmtInt(e.andamento), "solicitações ativas" + (e.comSolicitante ? " · " + fmtInt(e.comSolicitante) + " aguardando o solicitante" : "")) +
      k("vencidas", fmtInt(e.vencidas), "ativas com tarefa vencida", "", e.vencidas ? "#c8302a" : "#1d1934") +
      (c.avaliacao ? k("avaliacao", a.notaMed == null ? "–" : ind(fmtNum(a.notaMed), a.notas.length) + ' <span style="display:inline;font-size:16px">/ ' + c.avaliacao.max + "</span>", a.notas.length + " respostas · " + fmtPct(a.taxaResp) + " das concluídas", delta(a.notaMed, p.notaMed, a.notas.length, (p.notas || []).length, true, false)) : k("idade", fmtDur(e.idadeMed), "mediana · mais antiga " + fmtDur(e.idadeMax))) + "</div>");

    // Insights
    var cores = { alerta: "#d93a3f", ok: "#2e9e6a", info: "#9a97ad" };
    if (c.insights.length) partes(c.insights, 5).forEach(function (grupo, i, todos) {
      slide("Principais pontos" + (todos.length > 1 ? " (" + (i + 1) + "/" + todos.length + ")" : ""), "Gerados por regras sobre os números do relatório; só aparecem com amostra suficiente",
        '<ul class="ins">' + grupo.map(function (x) { return '<li><i style="background:' + cores[x[0]] + '"></i><span>' + esc(x[1]) + "</span></li>"; }).join("") + "</ul>");
    });

    // Evolução
    slide("Entradas e conclusões", esc(rotuloPeriodo()), '<div class="graf">' + svgSerie(c.serie, 1100, 300) + "</div>");

    // Estoque
    var maxF = Math.max(1, Math.max.apply(null, c.faixas.map(function (f) { return f.q; })));
    slide("Em aberto agora", fmtInt(e.andamento) + " solicitações em andamento · " + fmtInt(e.vencidas) + " com tarefa vencida" + (e.comSolicitante ? " · " + fmtInt(e.comSolicitante) + " aguardando o solicitante" : ""),
      '<div class="cols"><div><div class="lbl">Há quanto tempo estão abertas</div>' + c.faixas.map(function (f, i) {
        return '<div class="lin"><span style="width:120px">' + f.rot + "</span>" + barra(f.q, maxF, ["#2e9e6a", "#9a97ad", "#e07a22", "#d93a3f"][i]) + '<b class="n">' + fmtInt(f.q) + "</b></div>";
      }).join("") + '</div><div><div class="lbl">Mais antigas em andamento</div>' + (e.maisAntigas.length ? '<table><thead><tr><th>Nº</th><th>Etapa atual</th><th>Responsável</th><th class="n">Idade</th></tr></thead><tbody>' + e.maisAntigas.map(function (x) {
        return "<tr><td>#" + esc(x.id) + "</td><td>" + esc(x.etapaAtual) + "</td><td>" + esc(x.responsavel || "") + '</td><td class="n">' + fmtDur(dias(x.inicio, new Date())) + "</td></tr>";
      }).join("") + "</tbody></table>" : '<p class="sub">Nenhuma solicitação em andamento.</p>') + "</div></div>");

    // Fluxo das etapas (cards)
    partes(c.etapas, 8).forEach(function (g, i, todos) {
      var base = i * 8, maxPart = Math.max.apply(null, c.etapas.map(function (x) { return x.part; }).concat([0.0001]));
      slide("Etapas do fluxo" + (todos.length > 1 ? " (" + (i + 1) + "/" + todos.length + ")" : ""), "Ordem típica das etapas · % do tempo = concluídas no período + tarefas paradas",
        '<div class="etapas">' + g.map(function (x, j) {
          return '<div class="et"><small>Etapa ' + (base + j + 1) + (x.solicitante ? " · solicitante" : "") + "</small><strong>" + esc(x.nome) + '</strong><div class="big">' + fmtInt(x.abertas) + ' <span>paradas agora</span></div>' + (x.vencidas ? '<span class="pill">' + (x.vencidas === 1 ? "1 vencida" : fmtInt(x.vencidas) + " vencidas") + "</span>" : '<span class="pill vazio"></span>') + '<div class="mini"><span>Mediana</span><b>' + ind(fmtDur(x.med), x.concluidas) + '</b></div><div class="mini"><span>% do tempo</span><b>' + fmtPct(x.part) + "</b></div>" + barra(x.part, maxPart, (x.part >= 0.35 ? "#d93a3f" : x.part >= 0.2 ? "#e07a22" : "#9a97ad")) + "</div>";
        }).join("") + "</div>");
    });

    // Gargalos (tabela)
    var rank = c.etapas.slice().sort(function (x, y) { return y.part - x.part; });
    partes(rank, 8).forEach(function (g, i, todos) {
      slide("Gargalos por etapa" + (todos.length > 1 ? " (" + (i + 1) + "/" + todos.length + ")" : ""), "Ordenado pela participação no tempo total",
        '<table class="grande"><thead><tr><th>Etapa</th><th class="n">Paradas</th><th class="n">Vencidas</th><th class="n">Idade das paradas</th><th class="n">Mediana</th><th class="n">P85</th><th class="n">No prazo</th><th class="n">Retorno</th><th style="width:170px">% do tempo</th></tr></thead><tbody>' + g.map(function (x) {
          var cor = x.part >= 0.35 ? "#d93a3f" : x.part >= 0.2 ? "#e07a22" : "#9a97ad";
          return "<tr><td>" + esc(x.nome) + (x.solicitante ? ' <span style="font-size:11px;color:#5f5a78">(solicitante)</span>' : "") + '</td><td class="n">' + fmtInt(x.abertas) + '</td><td class="n">' + fmtInt(x.vencidas) + '</td><td class="n">' + fmtDur(x.idadeMed) + '</td><td class="n">' + ind(fmtDur(x.med), x.concluidas) + '</td><td class="n">' + fmtDur(x.p85) + '</td><td class="n">' + ind(fmtPct(x.pctPrazo), x.nPrazo) + '</td><td class="n">' + ind(fmtPct(x.pctRetorno), x.passagens) + '</td><td><div class="lin" style="margin:0">' + barra(x.part, 1, cor) + '<b class="n">' + fmtPct(x.part) + "</b></div></td></tr>";
        }).join("") + "</tbody></table>");
    });

    // Quem atende cada etapa
    var etAn = c.etapas.filter(function (x) { return x.porAnalista.length; });
    partes(etAn, 7).forEach(function (g, i, todos) {
      if (!g.length) return;
      slide("Quem atende cada etapa" + (todos.length > 1 ? " (" + (i + 1) + "/" + todos.length + ")" : ""), "Analistas com tarefas concluídas no período ou paradas agora · sem solicitante, contas técnicas e fila de grupo",
        '<table class="grande"><thead><tr><th style="width:30%">Etapa</th><th>Analistas (concluídas · mediana)</th></tr></thead><tbody>' + g.map(function (x) {
          return "<tr><td>" + esc(x.nome) + (x.solicitante ? ' <span style="font-size:11px;color:#5f5a78">(solicitante)</span>' : "") + "</td><td>" + x.porAnalista.slice(0, 3).map(function (a) { return esc(a.nome) + ' <span style="color:#5f5a78">(' + a.concl + " · " + fmtDur(a.med) + ")</span>"; }).join(" · ") + (x.porAnalista.length > 3 ? ' <span style="color:#5f5a78">+ ' + (x.porAnalista.length - 3) + "</span>" : "") + "</td></tr>";
        }).join("") + "</tbody></table>");
    });

    // Avaliação
    if (c.avaliacao) {
      var maxNv = Math.max(1, Math.max.apply(null, c.avaliacao.niveis.map(function (x) { return x.q; })));
      var pan2 = c.avaliacao.porAnalista.slice(0, 8);
      slide("Avaliação do atendimento", a.notaMed == null ? "Nenhuma avaliação no período" : "Média " + fmtNum(a.notaMed) + " de " + c.avaliacao.max + " · " + a.notas.length + " respostas · " + fmtPct(a.taxaResp) + " das concluídas avaliadas",
        '<div class="cols"><div><div class="lbl">Distribuição das notas</div>' + c.avaliacao.niveis.map(function (x) {
          var cor = x.n >= 0.8 * c.avaliacao.max ? "#2e9e6a" : x.n >= 0.6 * c.avaliacao.max ? "#9a97ad" : x.n >= 0.4 * c.avaliacao.max ? "#e07a22" : "#d93a3f";
          return '<div class="lin"><span style="width:150px">' + esc(x.rot) + "</span>" + barra(x.q, maxNv, cor) + '<b class="n">' + fmtInt(x.q) + '</b><span class="n sub" style="width:44px">' + fmtPct(a.notas.length ? x.q / a.notas.length : null) + "</span></div>";
        }).join("") + "</div>" + (pan2.length ? '<div><div class="lbl">Nota por analista</div><table><thead><tr><th>Analista</th><th class="n">Avaliadas</th><th class="n">Média</th><th class="n">Baixas</th></tr></thead><tbody>' + pan2.map(function (x) {
          return "<tr><td>" + esc(x.nome) + '</td><td class="n">' + fmtInt(x.n) + '</td><td class="n">' + ind(fmtNum(x.media), x.n) + '</td><td class="n">' + fmtInt(x.baixas) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : "") + "</div>");
    }

    // Resultado + carga
    var maxR = c.resultados.length ? c.resultados[0].q : 1;
    slide(c.resultados.length > 1 ? "Resultado das concluídas e carga por analista" : "Carga por analista", fmtInt(a.concluidas) + " concluídas no período · volume não mede desempenho: compare com o tipo de demanda",
      '<div class="cols"><div><div class="lbl">Resultado do fluxo</div>' + (c.resultados.length === 1 ? '<p class="sub">Todas as ' + fmtInt(a.concluidas) + ' concluídas tiveram o mesmo resultado: ' + esc(c.resultados[0].valor) + '. Este campo não diferencia os desfechos deste processo; um campo do formulário (ex.: situação ou tratativa) pode cumprir esse papel em "Do que tratam as solicitações".</p>' : c.resultados.length ? c.resultados.slice(0, 8).map(function (r) {
        return '<div class="lin"><span style="width:190px" class="corta">' + esc(r.valor) + "</span>" + barra(r.q, maxR, "#9a97ad") + '<b class="n">' + fmtInt(r.q) + '</b><span class="n sub" style="width:44px">' + fmtPct(r.pct) + "</span></div>";
      }).join("") : '<p class="sub">Nenhuma conclusão no período.</p>') + '</div><div><div class="lbl">Carga por analista</div>' + (c.analistas.length ? '<table><thead><tr><th>Analista</th><th class="n">Concl.</th><th class="n">Paradas</th><th class="n">Mediana</th><th class="n">No prazo</th></tr></thead><tbody>' + c.analistas.slice(0, 8).map(function (x) {
        return "<tr><td>" + esc(x.nome) + '</td><td class="n">' + fmtInt(x.concluidas) + '</td><td class="n">' + fmtInt(x.abertas) + '</td><td class="n">' + ind(fmtDur(x.med), x.concluidas) + '</td><td class="n">' + ind(fmtPct(x.pctPrazo), x.nPrazo) + "</td></tr>";
      }).join("") + "</tbody></table>" + (c.analistas.length > 8 ? '<p class="sub">+ ' + (c.analistas.length - 8) + ' analistas (lista completa no Excel resumo)</p>' : "") : '<p class="sub">Nenhuma tarefa de analista no período.</p>') + "</div></div>");

    // Assuntos: dois campos por slide
    var cs = camposDoProcesso(proc.flowId).slice(0, 8);
    partes(cs, 2).forEach(function (g) {
      if (!g.length) return;
      slide("Do que tratam as solicitações", "Entradas no período · lead time mediano das concluídas de cada valor",
        '<div class="cols">' + g.map(function (f) {
          var d = distribuicao(f.campo), max = d.length ? d[0].q : 1;
          return '<div><div class="lbl">' + esc(f.rotulo) + "</div>" + (d.length ? d.slice(0, 8).map(function (x) {
            return '<div class="lin"><span style="width:170px" class="corta">' + esc(x.valor) + "</span>" + barra(x.q, max, "#9a97ad") + '<b class="n">' + fmtInt(x.q) + '</b><span class="n sub" style="width:44px">' + fmtPct(x.pct) + '</span><span class="n sub" style="width:62px">' + ind(fmtDur(x.lead), x.nLead) + "</span></div>";
          }).join("") + (d.length > 8 ? '<p class="sub">+ ' + (d.length - 8) + " outros valores</p>" : "") : '<p class="sub">Sem entradas no período.</p>') + "</div>";
        }).join("") + "</div>");
    });
    if (c.numericos.length) slide("Campos numéricos", "Entradas no período",
      '<table class="grande"><thead><tr><th>Campo</th><th class="n">Preenchidos</th><th class="n">Soma</th><th class="n">Média</th><th class="n">Mediana</th></tr></thead><tbody>' + c.numericos.slice(0, 8).map(function (n) {
        return "<tr><td>" + esc(n.rotulo) + '</td><td class="n">' + fmtInt(n.n) + '</td><td class="n">' + fmtNum(n.soma) + '</td><td class="n">' + fmtNum(n.media) + '</td><td class="n">' + fmtNum(n.med) + "</td></tr>";
      }).join("") + "</tbody></table>");

    // Definições
    var defs = Object.keys(DEF).map(function (x) { return "<dt>" + esc(DEF[x][0]) + "</dt><dd>" + esc(DEF[x][1]) + " " + esc(DEF[x][2]) + "</dd>"; });
    defs.push("<dt>Amostra pequena (*)</dt><dd>Menos de " + CFG.minAmostra + " casos na base do número: indicativo, não conclusão.</dd>");
    defs.push("<dt>Janela consultada</dt><dd>Solicitações abertas desde " + fmtData(S.janelaDe) + ". Ativas abertas antes disso não aparecem em \"Em aberto agora\".</dd>");
    partes(defs, 8).forEach(function (g, i, todos) { slide("Como ler os indicadores" + (todos.length > 1 ? " (" + (i + 1) + "/" + todos.length + ")" : ""), "Definições e regras de cálculo", '<dl>' + g.join("") + "</dl>"); });

    var total = slides.length + 1, gerado = fmtDataHora(new Date()), quem = usuarioLogado();
    var rodape = function (n) { return '<div class="rod"><span>' + esc(contexto) + "</span><span>Uso interno · " + n + " / " + total + "</span></div>"; };
    var capa = '<section class="slide capa"><div class="faixa"></div><img src="' + CFG.asterisco + '" alt="" class="logo-capa"><div class="capa-txt"><div class="lbl">Relatório de analytics de processos</div><h1>' + esc(proc.nome) + '</h1><p class="per">' + esc(rotuloPeriodo()) + (temFiltros() ? " · " + esc(textoFiltros()) : "") + '</p><p class="sub">Gerado em ' + gerado + " por " + esc(quem) + " · dados do Zeev consultados em " + fmtDataHora(S.consultadoEm || new Date()) + '</p></div><div class="assin">Automação de Processos Vitru</div>' + rodape(1) + "</section>";
    var corpo = slides.map(function (x, i) {
      return '<section class="slide"><div class="faixa"></div><header><img src="' + CFG.asterisco + '" alt=""><div><h2>' + esc(x.t) + '</h2><p class="sub">' + esc(x.s) + '</p></div></header><div class="conteudo">' + x.c + "</div>" + rodape(i + 2) + "</section>";
    }).join("");
    var css = [
      "@page{size:13.333in 7.5in;margin:0}",
      "*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
      "html,body{margin:0;padding:0;background:#fff}",
      "body{font-family:Inter,Segoe UI,system-ui,sans-serif;color:#1d1934}",
      ".slide{width:13.333in;height:7.5in;padding:.42in .55in .5in;position:relative;overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column;background:#fff}",
      ".slide:last-child{page-break-after:auto;break-after:auto}",
      ".faixa{position:absolute;left:0;top:0;right:0;height:8px;background:linear-gradient(90deg,#1d1934 0 70%,#fec53e 70%)}",
      "header{display:flex;gap:14px;align-items:center;margin-bottom:18px}",
      "header img{width:40px;height:40px;object-fit:contain}",
      "h2{margin:0;font-size:32px;font-weight:700}",
      ".sub{color:#5f5a78;font-size:15px;margin:2px 0 0}",
      ".lbl{font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#1d1934;font-weight:700;margin-bottom:10px}",
      ".conteudo{flex:1;min-height:0;zoom:1.3}",
      ".rod{position:absolute;left:.55in;right:.55in;bottom:.2in;display:flex;justify-content:space-between;font-size:12px;color:#8a85a3;border-top:1px solid #e6e3f0;padding-top:6px}",
      ".ks{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}",
      ".k{border:1px solid #e6e3f0;border-radius:12px;padding:11px 16px;background:#faf9fd}",
      ".k small{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.8px;color:#5f5a78}",
      ".k b{display:block;font-size:30px;line-height:1.1;margin-top:2px}",
      ".k span{display:block;font-size:13px;color:#5f5a78}",
      ".va-delta{display:block;margin-top:6px;font-size:12px;color:#5f5a78}.va-delta.bom{color:#2e8b57}.va-delta.ruim{color:#c8302a}",
      ".va-ind{font-style:normal;opacity:.7}",
      ".ins{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}",
      ".ins li{display:flex;gap:14px;align-items:flex-start;font-size:18px;line-height:1.45;padding:12px 16px;border-radius:12px;background:#faf9fd;border:1px solid #e6e3f0}",
      ".ins i{flex:none;width:12px;height:12px;border-radius:50%;margin-top:8px}",
      ".graf svg{width:100%;height:auto;max-height:4.9in}",
      ":root{--ctx:#b4b1c6;--acc:#f2b51c}",
      ".graf svg .eixo{fill:#4b4566}.graf svg .grade{stroke:#eceaf3}.graf svg .base{stroke:#cfcce0}.graf svg .s1{fill:#b4b1c6}.graf svg .s2{fill:#f2b51c}",
      ".va-leg{display:flex;gap:16px;font-size:13px;color:#4b4566;margin-top:6px}.va-leg i{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:6px;vertical-align:-1px}",
      ".graf .va-sub{font-size:13px;color:#4b4566;margin-top:6px}",
      ".cols{display:grid;grid-template-columns:1fr 1fr;gap:40px}",
      ".lin{display:flex;align-items:center;gap:10px;margin:10px 0;font-size:14px}",
      ".bar{flex:1;height:10px;border-radius:5px;background:#eeecf5}.bar i{display:block;height:10px;border-radius:5px}",
      ".n{text-align:right;white-space:nowrap;min-width:36px}",
      ".corta{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-block}",
      "table{width:100%;border-collapse:collapse;font-size:14px}",
      "th{text-align:left;color:#5f5a78;font-weight:600;font-size:12px;padding:6px;border-bottom:2px solid #e6e3f0}",
      "td{padding:9px 6px;border-bottom:1px solid #eeecf5;vertical-align:middle}",
      "table.grande td{font-size:14px}",
      ".etapas{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}",
      ".et{border:1px solid #e6e3f0;border-radius:12px;padding:12px;background:#faf9fd;display:flex;flex-direction:column;gap:5px}",
      ".et small{font-size:11px;color:#5f5a78}",
      ".et strong{font-size:14px;line-height:1.3;min-height:37px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
      ".et .big{font-size:28px;font-weight:700;color:#b07d00}.et .big span{font-size:12px;font-weight:400;color:#5f5a78}",
      ".pill{align-self:flex-start;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#c8302a;color:#fff;min-height:19px}.pill.vazio{background:none}",
      ".mini{display:flex;justify-content:space-between;font-size:12px;color:#5f5a78}.mini b{color:#1d1934}",
      "dl{margin:0;display:grid;grid-template-columns:170px 1fr;gap:7px 20px;font-size:12px;line-height:1.4}dt{font-weight:700}dd{margin:0;color:#4b4566}",
      ".capa{background:#1d1934;color:#fff;justify-content:center}",
      ".capa .faixa{background:#fec53e}",
      ".logo-capa{position:absolute;right:.8in;top:.8in;width:120px;height:120px;object-fit:contain;opacity:.95}",
      ".capa h1{font-size:46px;margin:8px 0 10px;max-width:9.5in;line-height:1.15}",
      ".capa .lbl{color:#fec53e}",
      ".capa .per{font-size:22px;margin:0 0 18px;color:#e9e5fa}",
      ".capa .sub{color:#bdb6e0}",
      ".assin{position:absolute;left:.55in;bottom:.6in;font-size:14px;color:#fec53e;font-weight:600}",
      ".capa .rod{color:#8f88b8;border-color:rgba(255,255,255,.15)}"
    ].join("\n");
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc("Relatório " + proc.nome + " - " + rotuloPeriodo()) + "</title><style>" + css + "</style></head><body>" + capa + corpo + "</body></html>";
  }
  function exportarRelatorio() {
    if (!S.sol.length) return avisar("Não há dados para exportar.");
    var fr = document.createElement("iframe");
    fr.setAttribute("aria-hidden", "true");
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
    document.body.appendChild(fr);
    var d = fr.contentDocument;
    d.open(); d.write(htmlRelatorio()); d.close();
    var imgs = Array.prototype.slice.call(d.images);
    Promise.race([Promise.all(imgs.map(function (im) { return im.complete ? 1 : new Promise(function (ok) { im.onload = im.onerror = ok; }); })), espera(3000)]).then(function () {
      fr.contentWindow.focus();
      fr.contentWindow.print();
      setTimeout(function () { fr.remove(); }, 60000);
    });
    avisar("Na janela de impressão, escolha \"Salvar como PDF\".");
  }
  // fixo: mantém a mensagem até a próxima (usado no progresso das exportações).
  function avisar(t, fixo) {
    S.toast = t; clearTimeout(avisar._t);
    var el = raiz && raiz.querySelector(".va-toast");
    if (el) el.textContent = t; else desenhar();
    if (!fixo) avisar._t = setTimeout(function () { S.toast = ""; desenhar(); }, 4500);
  }

  // ======================= DESENHO =======================
  function estilos() {
    if (document.getElementById("va-estilos")) return;
    var R = "#vitru-analytics";
    var css = [
      // Paleta: escura (padrão) e clara. Amarelo = marca, seleção e série em foco; nunca alerta.
      R + "{--bg:#14112a;--card:#1f1b38;--campo:#262145;--borda:rgba(255,255,255,.10);--borda2:rgba(255,255,255,.22);--tx:#f2f1f7;--tx2:#b4b2c2;--tx3:#8d8a9f;--acc:#fec53e;--acc-txt:#fec53e;--acc-on:#14112a;--acc-bg:rgba(254,197,62,.14);--ctx:#6e6b85;--trilho:#3a3654;--grade:#2a2645;--ok:#3fb37f;--ok-txt:#5fd39a;--at:#f08c3a;--cr:#e5484d;--cr-tx:#ff8f8f;color-scheme:dark}",
      R + "[data-tema=claro]{--bg:#f4f3f8;--card:#ffffff;--campo:#ffffff;--borda:#e4e2ec;--borda2:#c9c6d8;--tx:#1d1934;--tx2:#55516b;--tx3:#7d7a90;--acc-txt:#8a5e00;--acc-on:#1d1934;--acc-bg:#fff3d1;--ctx:#a9a6bb;--trilho:#ebe9f2;--grade:#eeecf4;--ok:#2e9e6a;--ok-txt:#1f7a4f;--at:#e07a22;--cr:#d93a3f;--cr-tx:#c42f34;color-scheme:light}",
      R + "{position:fixed;inset:0;z-index:99999;overflow:auto;font-family:Inter,Segoe UI,system-ui,sans-serif;color:var(--tx);background:var(--bg)}",
      R + " *{box-sizing:border-box}",
      R + " .va-wrap{max-width:1600px;margin:0 auto;padding:18px 22px 28px}",
      R + " .va-cab{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:var(--card);border:1px solid var(--borda);margin-bottom:10px}",
      R + " h1{margin:0;font-size:21px;font-weight:700}",
      R + " h2{margin:0 0 4px;font-size:15px;font-weight:600}",
      R + " .va-sub{font-size:12.5px;color:var(--tx2)}",
      R + " .va-rot{font-size:12px;color:var(--tx2)}",
      R + " .va-sec{font-size:12px;letter-spacing:.3px;color:var(--acc-txt);font-weight:700;margin:0 0 10px}",
      R + " .va-sec span{color:var(--tx2);font-weight:400}",
      R + " select,#vitru-analytics .va-btn{height:40px;border-radius:10px;font:600 13px Inter,Segoe UI,sans-serif;cursor:pointer}",
      R + " select{min-width:200px;padding:0 10px;border:1px solid var(--borda2);background:var(--campo);color:var(--tx)}",
      R + " .va-btn{padding:0 14px;border:1px solid var(--borda2);background:transparent;color:var(--tx)}",
      R + " .va-btn:hover{background:var(--acc-bg)}",
      R + " .va-btn.on{background:var(--acc);color:var(--acc-on);border-color:var(--acc)}",
      R + " .va-btn.pri{background:var(--acc);color:var(--acc-on);border:0}",
      R + " .va-btn.out{border-color:var(--acc);color:var(--acc-txt)}",
      R + " .va-btn.mini{height:30px;font-size:12px;padding:0 10px}",
      R + " .va-btn:disabled{opacity:.4;cursor:default}",
      R + " select.on{background:var(--acc);color:var(--acc-on);border-color:var(--acc)}",
      R + " .va-status{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12px;color:var(--tx2);margin:0 4px 14px}",
      R + " .va-tag{padding:3px 10px;border-radius:999px;background:var(--acc-bg);color:var(--acc-txt);border:1px solid var(--acc)}",
      R + " .va-alerta{padding:10px 14px;border-radius:12px;background:var(--card);border:1px solid var(--cr);color:var(--tx);font-size:13px;margin-bottom:12px}",
      R + " .va-alerta.aviso{border-color:var(--at)}",
      R + " .va-card{padding:16px;border-radius:14px;background:var(--card);border:1px solid var(--borda)}",
      R + " .va-l2{display:grid;grid-template-columns:minmax(0,2fr) minmax(300px,1fr);gap:16px;margin-top:16px}",
      R + " .va-l11{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:16px}",
      "@media (max-width:1000px){" + R + " .va-l2," + R + " .va-l11{grid-template-columns:1fr}}",
      R + " .va-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}",
      R + " .va-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}",
      R + " .va-kpi{padding:12px 14px;border-radius:12px;background:var(--bg);border:1px solid var(--borda);cursor:help}",
      R + " .va-kpi small{display:block;font-size:12px;color:var(--tx2)}",
      R + " .va-kpi b{display:block;font-size:26px;margin-top:4px;line-height:1.15}",
      R + " .va-kpi .va-sub{display:block;margin-top:2px}",
      R + " .va-delta{display:block;margin-top:6px;font-size:12px;color:var(--tx2)}",
      R + " .va-delta.bom{color:var(--ok-txt)}",
      R + " .va-delta.ruim{color:var(--cr-tx)}",
      R + " .va-ind{opacity:.75;font-style:normal}",
      R + " .va-ins{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}",
      R + " .va-ins li{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.45;padding:8px 10px;border-radius:10px;background:var(--bg)}",
      R + " .va-ins i{flex:none;width:8px;height:8px;border-radius:50%;margin-top:6px}",
      R + " .va-fluxo{display:flex;flex-wrap:wrap;align-items:stretch;gap:8px 6px;padding:4px 2px 6px}",
      R + " .va-etapa{flex:0 0 168px;display:flex;flex-direction:column;gap:5px;padding:11px 12px;border-radius:12px;cursor:pointer;text-align:left;color:var(--tx);background:var(--bg);border:1px solid var(--borda);font:inherit}",
      R + " .va-etapa:hover{border-color:var(--acc)}",
      R + " .va-etapa.sel{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}",
      R + " .va-etapa small{font-size:11.5px;color:var(--tx2)}",
      R + " .va-etapa strong{font-size:13px;line-height:1.3;min-height:34px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
      R + " .va-etapa em{font-style:normal;font-size:24px;font-weight:700}",
      R + " .va-etapa .linha{display:flex;justify-content:space-between;font-size:12px;color:var(--tx2)}",
      R + " .va-etapa .linha b{color:var(--tx);font-weight:600}",
      R + " .va-sol{display:inline-block;padding:0 6px;border-radius:999px;border:1px solid var(--borda2);color:var(--tx2);font-size:10.5px;line-height:16px}",
      R + " .va-seta{flex:none;align-self:center;color:var(--tx3);font-size:18px}",
      // 3D: cena sempre escura (modo apresentação), nos dois temas.
      R + " .va-palco{position:relative;height:540px;border-radius:14px;background:#14112a;border:1px solid rgba(254,197,62,.22);overflow:hidden;perspective:1100px}",
      R + " .va-cena{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .25s ease-out}",
      R + " .va-plat{position:absolute;left:50%;top:72%;width:420px;height:420px;margin:-210px 0 0 -210px;transform:rotateX(72deg);transform-style:preserve-3d}",
      R + " .va-r1{position:absolute;inset:0;border-radius:50%;border:2px dashed rgba(254,197,62,.55);animation:va-gira 26s linear infinite}",
      R + " .va-r2{position:absolute;inset:50px;border-radius:50%;border:6px solid rgba(110,107,133,.45);border-top-color:var(--acc-txt);animation:va-gira 40s linear infinite reverse}",
      R + " .va-r3{position:absolute;inset:110px;border-radius:50%;background:radial-gradient(circle,var(--borda2),rgba(254,197,62,0) 70%)}",
      R + " .va-cubo{position:absolute;left:50%;top:54%;width:130px;height:130px;margin:-65px 0 0 -65px;transform-style:preserve-3d;animation:va-cubo 18s linear infinite}",
      R + " .va-face{position:absolute;inset:0;background:rgba(254,197,62,.18);border:1.5px solid rgba(254,197,62,.75);display:flex;align-items:center;justify-content:center}",
      R + " .va-face img{width:50px;height:50px;object-fit:contain;opacity:.9}",
      R + " .va-no{position:absolute;transform:translate(-50%,-50%);min-width:140px;max-width:180px;padding:9px 13px;border-radius:14px;cursor:pointer;text-align:left;color:#f2f1f7;background:#1f1b38;border:1px solid rgba(255,255,255,.18);font:inherit;transition:transform .2s,border-color .2s}",
      R + " .va-no:hover{transform:translate(-50%,-50%) translateY(-4px);border-color:var(--acc-txt)}",
      R + " .va-no.sel{border-color:var(--acc-txt)}",
      R + " .va-no small{display:block;font-size:11px;color:#b4b2c2}",
      R + " .va-no strong{display:block;font-size:13px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      R + " .va-no em{font-style:normal;font-size:21px;font-weight:700;color:var(--acc-txt)}",
      R + " .va-pill{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--cr);color:#fff;align-self:flex-start}",
      R + " table{width:100%;border-collapse:collapse;font-size:12.5px}",
      R + " th{color:var(--tx2);font-weight:500;text-align:left;padding:6px 4px;vertical-align:bottom}",
      R + " td{padding:8px 4px;border-top:1px solid var(--borda)}",
      R + " tr.sel td{background:var(--acc-bg)}",
      R + " .num{text-align:right;white-space:nowrap}",
      R + " a{color:var(--acc-txt)}",
      R + " .va-lk{background:none;border:0;padding:0;font:inherit;color:var(--tx);text-align:left;cursor:pointer;text-decoration:underline;text-decoration-color:var(--borda2);text-underline-offset:3px}",
      R + " .va-lk:hover{color:var(--acc-txt)}",
      R + " .va-barra{height:6px;border-radius:3px;background:var(--trilho)}",
      R + " .va-barra i{display:block;height:6px;border-radius:3px}",
      R + " .va-diag{font:12px/1.5 Consolas,monospace;color:var(--tx2);white-space:pre-wrap;word-break:break-word}",
      R + " .va-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:12px 18px;border-radius:12px;background:var(--acc);color:#14112a;font-weight:600;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.3)}",
      R + " .va-carregando{display:flex;align-items:center;justify-content:center;height:300px;font-size:15px;color:var(--tx2);border-radius:14px;background:var(--card);border:1px solid var(--borda)}",
      R + " input.va-in{height:34px;padding:0 10px;border-radius:10px;border:1px solid var(--borda2);background:var(--campo);color:var(--tx);font:13px Inter,Segoe UI,sans-serif}",
      R + " textarea{border-radius:10px;border:1px solid var(--borda2);background:var(--campo);color:var(--tx)}",
      R + " input[type=date]{color-scheme:inherit}",
      R + " dl{margin:0;display:grid;grid-template-columns:minmax(140px,220px) 1fr;gap:6px 16px;font-size:12.5px}",
      R + " dt{font-weight:600}",
      R + " dd{margin:0;color:var(--tx2)}",
      R + " svg .eixo{fill:var(--tx2)}",
      R + " svg .grade{stroke:var(--grade)}",
      R + " svg .base{stroke:var(--trilho)}",
      R + " svg .s1{fill:var(--ctx)}",
      R + " svg .s2{fill:var(--acc)}",
      R + " svg .spk{stroke:var(--tx);fill:none}",
      R + " svg .spk-p{fill:var(--tx)}",
      R + " .va-leg{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--tx2);margin-top:4px}",
      R + " .va-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}",
      "@keyframes va-gira{to{transform:rotateZ(360deg)}}",
      "@keyframes va-cubo{from{transform:rotateX(-22deg) rotateY(0)}to{transform:rotateX(-22deg) rotateY(360deg)}}",
      "@media (prefers-reduced-motion:reduce){" + R + " .va-r1," + R + " .va-r2," + R + " .va-cubo{animation:none}}"
    ].join("\n");
    var st = document.createElement("style"); st.id = "va-estilos"; st.textContent = css; document.head.appendChild(st);
  }

  // Entradas (contexto, cinza) e concluídas (foco, amarelo), um único eixo.
  function svgSerie(serie, largura, altura) {
    var W = largura || 330, H = altura || 140, topo = 24, base = topo + H, esq = 30, dir = 8, area = W - esq - dir, out = "";
    var maxB = Math.max(1, Math.max.apply(null, serie.map(function (s) { return Math.max(s.ab, s.co); }))) * 1.15;
    for (var g = 0; g <= 3; g++) {
      var y = base - H / 3 * g;
      out += '<line class="' + (g ? "grade" : "base") + '" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + y + '" y2="' + y + '"/>';
      out += '<text class="eixo" x="' + (esq - 6) + '" y="' + (y + 3) + '" font-size="10" text-anchor="end">' + Math.round(maxB / 3 * g) + "</text>";
    }
    var passo = area / serie.length, bw = Math.max(3, Math.min(22, (passo - 12) / 2));
    serie.forEach(function (s, i) {
      var cx = esq + i * passo + passo / 2;
      [[s.ab, "s1", "Entradas"], [s.co, "s2", "Concluídas"]].forEach(function (sr, j) {
        var h = sr[0] / maxB * H, x = cx - bw - 1 + j * (bw + 2);
        out += '<rect class="' + sr[1] + '" x="' + x.toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + s.rot + " · " + sr[2] + ": " + sr[0] + "</title></rect>";
      });
      var pula = Math.ceil(serie.length / (W > 400 ? 14 : 7));
      if (i % pula === 0) out += '<text class="eixo" x="' + cx + '" y="' + (base + 15) + '" font-size="10" text-anchor="middle">' + esc(s.rot) + "</text>";
    });
    return '<svg viewBox="0 0 ' + W + " " + (base + 22) + '" style="width:100%;height:auto" role="img" aria-label="Entradas e conclusões por intervalo">' + out + "</svg>" +
      '<div class="va-leg"><span><i class="s1" style="background:var(--ctx)"></i>Entradas</span><span><i style="background:var(--acc)"></i>Concluídas</span></div>';
  }
  // Mini-tendência do estoque (em andamento no fim de cada intervalo).
  function svgSpark(serie) {
    var v = serie.map(function (s) { return s.wip; }), W = 120, H = 30;
    if (v.length < 2) return "";
    var max = Math.max.apply(null, v), min = Math.min.apply(null, v), amp = Math.max(1, max - min);
    var pts = v.map(function (x, i) { return [(i / (v.length - 1) * (W - 6) + 3).toFixed(1), (H - 4 - (x - min) / amp * (H - 8)).toFixed(1)]; });
    var ult = pts[pts.length - 1];
    return '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" style="display:block;margin-top:6px" role="img" aria-label="Tendência das solicitações em aberto: de ' + v[0] + " para " + v[v.length - 1] + '"><polyline class="spk" stroke-width="1.6" stroke-linejoin="round" points="' + pts.map(function (p) { return p.join(","); }).join(" ") + '"/><circle class="spk-p" cx="' + ult[0] + '" cy="' + ult[1] + '" r="2.6"/></svg>';
  }

  function cena(etapas) {
    var lst = etapas.slice(0, 8), k = lst.length, nos = "", linhas = "";
    lst.forEach(function (e, i) {
      var ang = Math.PI + (k > 1 ? i / (k - 1) : 0.5) * Math.PI;
      var x = 50 + Math.cos(ang) * 38, y = 56 + Math.sin(ang) * 34 + ((i === 0 || i === k - 1) && k > 2 ? 16 : 0);
      var sel = S.etapaSel === e.nome;
      linhas += '<line x1="50" y1="56" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + (sel ? "#fec53e" : "rgba(254,197,62,.35)") + '" stroke-width="0.25" stroke-dasharray="1 0.8"/>';
      nos += '<button class="va-no' + (sel ? " sel" : "") + '" data-etapa="' + esc(e.nome) + '" aria-pressed="' + sel + '" style="left:' + x.toFixed(1) + "%;top:" + y.toFixed(1) + '%"><small>Etapa ' + (i + 1) + '</small><strong title="' + esc(e.nome) + '">' + esc(e.nome) + '</strong><span><em>' + fmtInt(e.abertas) + '</em> <span style="font-size:11px;color:#b4b2c2">em andamento</span></span>' + (e.vencidas ? '<br><span class="va-pill">' + (e.vencidas === 1 ? "1 vencida" : fmtInt(e.vencidas) + " vencidas") + "</span>" : "") + "</button>";
    });
    var faces = ["rotateY(0deg)", "rotateY(90deg)", "rotateY(180deg)", "rotateY(-90deg)", "rotateX(90deg)", "rotateX(-90deg)"].map(function (t) {
      return '<div class="va-face" style="transform:' + t + ' translateZ(65px)"><img src="' + CFG.asterisco + '" alt=""></div>';
    }).join("");
    return '<div class="va-cena"><svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">' + linhas + '</svg><div class="va-plat" aria-hidden="true"><div class="va-r1"></div><div class="va-r2"></div><div class="va-r3"></div></div><div class="va-cubo" aria-hidden="true">' + faces + "</div>" + nos + "</div>";
  }

  // Valor com marca de "indicativo" quando a amostra é pequena.
  function ind(txt, n) { return pequena(n) && n > 0 ? '<span title="Amostra pequena (' + n + ' casos): indicativo">' + txt + '<sup class="va-ind">*</sup></span>' : txt; }

  function fluxo2d(etapas) {
    if (!etapas.length) return '<div class="va-sub">Nenhuma etapa com movimento no período.</div>';
    var maxPart = Math.max.apply(null, etapas.map(function (e) { return e.part; })) || 1;
    return '<div class="va-fluxo" role="list">' + etapas.map(function (e, i) {
      var sel = S.etapaSel === e.nome, cor = e.part >= 0.35 ? "var(--cr)" : e.part >= 0.2 ? "var(--at)" : "var(--ctx)";
      return '<button role="listitem" class="va-etapa' + (sel ? " sel" : "") + '" data-etapa="' + esc(e.nome) + '" aria-pressed="' + sel + '" title="' + esc(e.nome) + '">' +
        "<small>Etapa " + (i + 1) + (e.solicitante ? ' · <span class="va-sol">solicitante</span>' : "") + "</small><strong>" + esc(e.nome) + "</strong>" +
        '<span><em>' + fmtInt(e.abertas) + '</em> <span style="font-size:12px;color:var(--tx2)">' + (e.solicitante ? "aguardando" : "paradas agora") + "</span></span>" +
        (e.vencidas ? '<span class="va-pill">' + (e.vencidas === 1 ? "1 vencida" : fmtInt(e.vencidas) + " vencidas") + "</span>" : '<span style="height:19px"></span>') +
        '<span class="linha" style="margin-top:2px"><span>% do tempo</span><b>' + fmtPct(e.part) + "</b></span>" +
        '<span class="va-barra"><i style="width:' + Math.max(2, e.part / maxPart * 100) + "%;background:" + cor + '"></i></span></button>';
    }).join('<span class="va-seta" aria-hidden="true">›</span>') + "</div>";
  }

  function tile(chave, valor, sub, extra, cor) {
    var d = DEF[chave];
    return '<div class="va-kpi" title="' + esc(d[1] + " " + d[2]) + '"><small>' + esc(d[0]) + '</small><b style="color:' + (cor || "var(--tx)") + '">' + valor + '</b><span class="va-sub">' + sub + "</span>" + (extra || "") + "</div>";
  }
  // Variação contra o período anterior. sobeBom: true/false/null (neutro). pp: diferença em pontos percentuais.
  function delta(v, vAnt, n, nAnt, sobeBom, pp) {
    if (!periodoAnterior() || S.semAnt) return "";
    var sem = '<span class="va-delta">sem base de comparação</span>';
    if (v == null || vAnt == null || pequena(n) || pequena(nAnt)) return sem;
    var d = pp ? v - vAnt : (vAnt ? (v - vAnt) / vAnt : null);
    if (d == null) return sem;
    var r = Math.round(Math.abs(d) * 100);
    if (r === 0) return '<span class="va-delta">estável vs. período anterior</span>';
    var cls = sobeBom == null ? "" : ((d > 0) === sobeBom ? " bom" : " ruim");
    return '<span class="va-delta' + cls + '">' + (d > 0 ? "▲ +" : "▼ −") + r + (pp ? " p.p." : "%") + " vs. período anterior</span>";
  }

  // ---------- Tema: segue o sistema; o usuário pode fixar claro ou escuro (salvo neste navegador) ----------
  var MQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function temaSalvo() { try { return localStorage.getItem(CHAVE + ":tema") || "auto"; } catch (e) { return "auto"; } }
  function temaResolvido() { return "claro"; } // v0.13: visual único claro, com topo roxo
  function aplicarTema() { if (raiz) raiz.setAttribute("data-tema", temaResolvido()); }
  if (MQ) { var aoMudar = function () { if (temaSalvo() === "auto") aplicarTema(); }; if (MQ.addEventListener) MQ.addEventListener("change", aoMudar); else if (MQ.addListener) MQ.addListener(aoMudar); }

  // ======================= DESENHO v0.13 (visual de gestão) =======================
  var CORES_SERIE = ["#211A38", "#F7C744", "#8a82ad", "#d9a514", "#c9c4dc", "#4a3f75", "#efe3b5"];
  var TXT_SERIE = ["#fff", "#211A38", "#fff", "#211A38", "#211A38", "#fff", "#211A38"];

  function estilosV13() {
    if (document.getElementById("va-estilos-v13")) return;
    var R = "#vitru-analytics";
    var css = [
      R + "{--nv:#211A38;--nv2:#4a3f75;--am:#F7C744;--lv:#F5F4F9;--br:#fff;--cz:#6b6585;--cz2:#5d5878;--ln:#e7e4f0;--ln2:#efedf5;--vd:#1e6b34;--vdbg:#e3f2e7;--vm:#a8211a;--vmbg:#fde3e1;--lj:#8a3b0b;--ljbg:#fde9d8;--amtx:#6b4e00;--ambg:#fff5d6;background:var(--lv);color:var(--nv)}",
      R + " .vx-hero{background:var(--nv);color:#fff;padding:22px 28px 92px;position:relative}",
      R + " .vx-deco{position:absolute;inset:0;overflow:hidden;pointer-events:none}",
      R + " .vx-hero .vx-ast{position:absolute;right:-80px;top:-90px;width:420px;opacity:.07;pointer-events:none}",
      R + " .vx-in{max-width:1440px;margin:0 auto;position:relative}",
      R + " .vx-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px}",
      R + " .vx-marca{display:flex;align-items:center;gap:14px;min-width:0}",
      R + " .vx-eyebrow{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--am);font-weight:600}",
      R + " .vx-proc{position:relative}",
      R + " .vx-proc-bt{display:flex;align-items:center;gap:10px;background:transparent;border:0;padding:0;color:#fff;cursor:pointer;font:600 25px 'Space Grotesk',Inter,Segoe UI,sans-serif;text-align:left;max-width:640px}",
      R + " .vx-proc-bt i{flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.12);font-style:normal;color:var(--am);font-size:14px}",
      R + " .vx-menu{position:absolute;top:calc(100% + 10px);left:0;z-index:20;width:440px;max-width:90vw;background:#fff;color:var(--nv);border-radius:16px;padding:10px;box-shadow:0 24px 48px -12px rgba(0,0,0,.45)}",
      R + " .vx-menu input{width:100%;height:40px;border:0;border-radius:10px;background:var(--lv);padding:0 12px;font:14px Inter,Segoe UI,sans-serif;color:var(--nv);outline:none}",
      R + " .vx-menu .vx-lista{max-height:340px;overflow:auto;margin-top:6px}",
      R + " .vx-menu button.vx-op{display:flex;width:100%;justify-content:space-between;gap:12px;border:0;border-radius:10px;padding:10px;background:transparent;cursor:pointer;text-align:left;font:14px Inter,Segoe UI,sans-serif;color:var(--nv)}",
      R + " .vx-menu button.vx-op:hover{background:var(--lv)}",
      R + " .vx-menu button.vx-op.on{background:var(--ambg)}",
      R + " .vx-pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
      R + " .vx-voltar{display:inline-flex;align-items:center;gap:6px;flex:none;height:34px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;padding:0 14px 0 10px;font:600 13px Inter,Segoe UI,sans-serif;cursor:pointer;margin-right:4px}.vx-voltar span{font-size:17px;line-height:1}.vx-voltar:hover,.vx-voltar:focus-visible{background:#F7C744;border-color:#F7C744;color:#211A38;outline:none}",
      R + " .vx-pill{height:36px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#fff;padding:0 15px;font:600 13px Inter,Segoe UI,sans-serif;cursor:pointer}",
      R + " .vx-pill.on,.vx-hero select.on{background:var(--am)!important;color:var(--nv)!important;border-color:var(--am)!important}",
      R + " .vx-pill.br{background:#fff;color:var(--nv);border-color:#fff}",
      R + " .vx-hero select{height:36px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#fff;padding:0 12px;font:600 13px Inter,Segoe UI,sans-serif;min-width:0}",
      R + " .vx-hero select option{color:var(--nv)}",
      R + " .vx-diag{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-end;justify-content:space-between;margin-top:24px}",
      R + " .vx-diag h1{margin:8px 0 0;font:600 34px/1.15 'Space Grotesk',Inter,Segoe UI,sans-serif;max-width:820px}",
      R + " .vx-diag h1 b{color:var(--am);font-weight:600}",
      R + " .vx-sinais{flex:0 1 470px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
      R + " .vx-sinal{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:11px 14px}",
      R + " .vx-sinal small{display:flex;align-items:center;gap:8px;font-size:12px;color:#c9c4dc}",
      R + " .vx-sinal small i{width:8px;height:8px;border-radius:50%}",
      R + " .vx-sinal div{font-size:14px;margin-top:4px}",
      R + " .vx-status{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12px;color:#c9c4dc;margin-top:14px}",
      R + " .vx-status .va-tag{background:rgba(247,199,68,.16);color:var(--am);border-color:transparent}",
      R + " .vx-main{max-width:1440px;margin:-62px auto 0;padding:0 28px 48px;display:flex;flex-direction:column;gap:20px;position:relative;z-index:1}",
      R + " .vx-menu .vx-lista{max-height:min(420px,60vh)}",
      R + " .vx-escolha{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px;margin-top:14px}",
      R + " .vx-escolha button{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;border:1px solid var(--ln);border-radius:14px;background:#fff;padding:14px 16px;cursor:pointer;font:600 14px Inter,Segoe UI,sans-serif;color:var(--nv);min-height:64px}",
      R + " .vx-escolha button:hover{border-color:var(--nv);box-shadow:0 8px 20px -12px rgba(33,26,56,.35)}",
      R + " .vx-escolha button small{font:500 12px Inter,sans-serif;color:var(--cz)}",
      R + " .vx-card{background:#fff;border-radius:20px;padding:22px;box-shadow:0 1px 0 rgba(33,26,56,.06),0 12px 32px -18px rgba(33,26,56,.25);min-width:0}",
      R + " .vx-card h2{margin:0;font:600 19px 'Space Grotesk',Inter,Segoe UI,sans-serif;color:var(--nv)}",
      R + " .vx-sub{font-size:13px;color:var(--cz2);margin:4px 0 0;line-height:1.45}",
      R + " .vx-ey{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--cz)}",
      R + " .vx-num{font-family:'Space Grotesk',Inter,Segoe UI,sans-serif;font-variant-numeric:tabular-nums}",
      R + " .vx-linha{display:flex;flex-wrap:wrap;gap:20px}",
      R + " .vx-cab{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:flex-end}",
      R + " .vx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}",
      R + " .vx-kpi{background:#fff;border-radius:18px;padding:16px 18px;box-shadow:0 1px 0 rgba(33,26,56,.06),0 12px 32px -18px rgba(33,26,56,.25);display:flex;flex-direction:column;gap:6px;cursor:help}",
      R + " .vx-kpi b{font:600 31px 'Space Grotesk',Inter,Segoe UI,sans-serif;line-height:1.1}",
      R + " .vx-kpi b span{font:500 14px Inter,Segoe UI,sans-serif;color:var(--cz)}",
      R + " .vx-kpi .rod{display:flex;align-items:center;justify-content:space-between;gap:8px}",
      R + " .vx-kpi .va-delta{margin:0;display:inline-flex;white-space:nowrap;border-radius:999px;padding:3px 9px;font-weight:600;background:var(--lv);color:var(--cz2)}",
      R + " .vx-kpi .va-delta.bom{background:var(--vdbg);color:var(--vd)}",
      R + " .vx-kpi .va-delta.ruim{background:var(--vmbg);color:var(--vm)}",
      R + " .vx-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600}",
      R + " .vx-relogio{display:flex;height:56px;border-radius:14px;overflow:hidden;margin-top:18px}",
      R + " .vx-relogio>div{display:flex;flex-direction:column;justify-content:center;padding:0 12px;min-width:0;overflow:hidden;white-space:nowrap}",
      R + " .vx-relogio b{font:600 15px 'Space Grotesk',Inter,sans-serif}",
      R + " .vx-relogio span{font-size:12px;opacity:.85;overflow:hidden;text-overflow:ellipsis}",
      R + " .vx-mapa{display:grid;gap:12px;align-items:stretch}",
      R + " .vx-raia{border-radius:14px;padding:14px;display:flex;flex-direction:column;justify-content:center;gap:2px;font-size:12px}",
      R + " .vx-raia b{font-size:14px}",
      R + " .vx-no{border:1px solid var(--ln);border-radius:16px;padding:12px 13px;display:flex;flex-direction:column;gap:5px;text-align:left;font:inherit;color:var(--nv);cursor:pointer;min-width:0}",
      R + " .vx-no:hover{border-color:var(--nv)}",
      R + " .vx-no.sel{outline:2px solid var(--nv);outline-offset:1px}",
      R + " .vx-no strong{font-size:13px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
      R + " .vx-no em{font:600 26px 'Space Grotesk',Inter,sans-serif;font-style:normal}",
      R + " .vx-no small{font-size:12px;color:#3d3756}",
      R + " .vx-no.gargalo{border:2px solid #d64541;animation:vx-pulso 1.8s ease-out 3}",
      R + " .vx-col{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--cz)}",
      R + " .vx-col span{width:24px;height:24px;border-radius:50%;background:var(--nv);color:var(--am);display:inline-flex;align-items:center;justify-content:center;font-weight:600;flex:none}",
      R + " .vx-col i{flex:1;height:2px;background:linear-gradient(90deg,var(--nv),var(--am))}",
      R + " .vx-sel{margin-top:16px;background:var(--lv);border-radius:14px;padding:16px 18px;display:flex;flex-wrap:wrap;gap:22px}",
      R + " .vx-acoes{background:var(--nv);color:#fff}",
      R + " .vx-acoes h2{color:#fff}",
      R + " .vx-acoes .vx-sub{color:#c9c4dc}",
      R + " .vx-acao{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:1.5}",
      R + " .vx-grid-acoes{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-top:16px}",
      R + " .vx-idade{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:14px}",
      R + " .vx-idade div{border-radius:12px;padding:12px}",
      R + " .vx-idade b{display:block;font:600 25px 'Space Grotesk',Inter,sans-serif}",
      R + " .vx-idade span{font-size:12px}",
      R + " .vx-explorar{padding:0;overflow:hidden}",
      R + " .vx-ex-corpo{display:flex;flex-wrap:wrap;border-top:1px solid var(--ln2);margin-top:18px}",
      R + " .vx-ex-lado{flex:1 1 300px;max-width:380px;background:var(--lv);padding:18px 22px;display:flex;flex-direction:column;gap:16px}",
      R + " .vx-ex-res{flex:999 1 560px;min-width:0;padding:18px 22px 22px;display:flex;flex-direction:column;gap:14px}",
      R + " .vx-ops{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}",
      R + " .vx-op2{height:34px;border-radius:10px;padding:0 12px;cursor:pointer;font:600 13px Inter,Segoe UI,sans-serif;border:1px solid var(--ln);background:#fff;color:var(--nv)}",
      R + " .vx-op2.on{background:var(--nv);color:#fff;border-color:var(--nv)}",
      R + " .vx-seg{display:flex;gap:6px;background:#fff;border-radius:12px;padding:4px;margin-top:8px}",
      R + " .vx-seg button{flex:1;height:34px;border-radius:9px;border:0;cursor:pointer;font:600 13px Inter,Segoe UI,sans-serif;background:transparent;color:var(--nv)}",
      R + " .vx-seg button.on{background:var(--am)}",
      R + " .vx-achado{display:flex;gap:12px;align-items:flex-start;background:var(--nv);color:#fff;border-radius:14px;padding:13px 16px;font-size:14px;line-height:1.5}",
      R + " .vx-achado img{width:20px;height:20px;flex:none;margin-top:1px}",
      R + " .vx-barras{display:flex;flex-direction:column;gap:11px}",
      R + " .vx-br{display:grid;grid-template-columns:minmax(110px,180px) minmax(0,1fr) 86px;gap:12px;align-items:center}",
      R + " .vx-br>span:first-child{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      R + " .vx-trilho{display:flex;height:26px;border-radius:8px;overflow:hidden;background:var(--lv)}",
      R + " .vx-trilho button{height:100%;border:0;padding:0;display:flex;align-items:center;justify-content:center;font:600 11px Inter,sans-serif;overflow:hidden;cursor:pointer;min-width:0}",
      R + " .vx-trilho button:hover{filter:brightness(1.12)}",
      R + " .vx-leg2{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--cz2)}",
      R + " .vx-leg2 i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}",
      R + " .vx-tab{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px;color:var(--nv)}",
      R + " .vx-tab th{font-size:11.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--cz);text-align:left;padding:9px 10px;border-bottom:1px solid var(--ln);border-top:0}",
      R + " .vx-tab td{padding:10px;border-bottom:1px solid var(--ln2);border-top:0}",
      R + " .vx-tab tbody tr:last-child td{border-bottom:0}",
      R + " .vx-tab .num{text-align:right}",
      R + " .vx-tend{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}",
      R + " .vx-tend>div{border:1px solid var(--ln2);border-radius:14px;padding:13px}",
      R + " .vx-salvas{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:14px 22px 0}",
      R + " .vx-salvas button{height:30px;border-radius:999px;border:1px dashed #c9c4dc;background:var(--lv);padding:0 12px;font:500 12px Inter,sans-serif;color:var(--nv);cursor:pointer}",
      R + " .vx-filtros{display:flex;flex-wrap:wrap;gap:10px;align-items:center}",
      R + " .vx-vazio{padding:28px;text-align:center;color:var(--cz2);font-size:14px}",
      R + " .va-btn{border-color:var(--ln);color:var(--nv)}",
      R + " .va-btn.on{background:var(--am);color:var(--nv);border-color:var(--am)}",
      R + " .va-card{border-radius:20px;border:0;box-shadow:0 1px 0 rgba(33,26,56,.06),0 12px 32px -18px rgba(33,26,56,.25);padding:22px}",
      R + " .va-card h2{font:600 19px 'Space Grotesk',Inter,Segoe UI,sans-serif}",
      R + " a{color:var(--nv)}",
      "@keyframes vx-pulso{0%{box-shadow:0 0 0 0 rgba(214,69,65,.45)}100%{box-shadow:0 0 0 14px rgba(214,69,65,0)}}",
      "@media (prefers-reduced-motion:reduce){" + R + " .vx-no.gargalo{animation:none}}",
      "@media (max-width:760px){" + R + " .vx-diag h1{font-size:26px}" + R + " .vx-hero{padding:18px 16px 84px}" + R + " .vx-main{padding:0 14px 32px}" + R + " .vx-idade{grid-template-columns:repeat(2,minmax(0,1fr))}}"
    ].join("\n");
    var fontes = document.createElement("link");
    fontes.rel = "stylesheet";
    fontes.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap";
    document.head.appendChild(fontes);
    var st = document.createElement("style"); st.id = "va-estilos-v13"; st.textContent = css; document.head.appendChild(st);
  }

  // ---------- pequenos desenhos ----------
  function spark(v, cor) {
    v = v.filter(function (x) { return x != null && !isNaN(x); });
    if (v.length < 2) return "";
    var mx = Math.max.apply(null, v), mn = Math.min.apply(null, v), amp = mx - mn || 1;
    var pts = v.map(function (x, i) { return (i * 84 / (v.length - 1) + 1).toFixed(1) + "," + (23 - (x - mn) / amp * 20).toFixed(1); }).join(" ");
    return '<svg width="86" height="26" viewBox="0 0 86 26" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + (cor || "#211A38") + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function kpi(chave, valor, unid, sub, dlt, serie, cor) {
    var d = DEF[chave];
    return '<div class="vx-kpi" title="' + esc(d[1] + " " + d[2]) + '"><div class="vx-ey">' + esc(d[0]) + '</div><b style="color:' + (cor || "var(--nv)") + '">' + valor + (unid ? " <span>" + unid + "</span>" : "") + "</b>" +
      '<div class="rod">' + (dlt ? dlt.replace(" vs. período anterior", "") : '<span></span>') + spark(serie || []) + '</div><div class="vx-sub" style="margin:0;font-size:12px">' + sub + "</div></div>";
  }
  function corSinal(nivel) { return nivel === "ok" ? "#3fb96a" : nivel === "at" ? "#F7C744" : nivel === "cr" ? "#e0605b" : "#8a82ad"; }
  function sinal(rot, nivel, txt) { return '<div class="vx-sinal"><small><i style="background:' + corSinal(nivel) + '"></i>' + esc(rot) + "</small><div>" + txt + "</div></div>"; }

  function diagnostico(c) {
    var a = c.atual, sol = c.etapas.filter(function (x) { return !x.solicitante; });
    if (!a.nLt) return a.entradas ? "Nenhuma solicitação concluída no período. Veja abaixo o que está em aberto e onde está parado." : "Sem movimento no período escolhido.";
    var topo = c.etapas.slice().sort(function (x, y) { return y.part - x.part; })[0];
    var t = "Lead time mediano de <b>" + fmtDur(a.ltMed) + "</b>";
    if (c.tempoTot > c.tempoEq && a.ltEqMed != null) t += ", sendo <b>" + fmtDur(a.ltEqMed) + "</b> com a equipe";
    t += ".";
    if (topo && topo.part >= 0.25) t += " A etapa que mais pesa é <b>" + esc(nomeEtapa(topo.nome)) + "</b>" + (topo.raia ? " (" + esc(rotuloRaia(topo.raia)) + ")" : "") + ", com " + Math.round(topo.part * 100) + "% do tempo.";
    else if (sol.length) t += " O tempo está distribuído entre as etapas, sem um gargalo único.";
    return t;
  }

  // ---------- relógio do processo: tempo por raia ----------
  function relogioHtml(c) {
    var g = {}, ordem = [];
    c.etapas.forEach(function (e) {
      var k = e.solicitante ? "__sol" : (e.raia || "__outras");
      if (!g[k]) { g[k] = { k: k, nome: e.solicitante ? "Solicitante" : rotuloRaia(e.raia), tempo: 0, etapas: [], sol: e.solicitante }; ordem.push(k); }
      g[k].tempo += e.tempo; g[k].etapas.push(nomeEtapa(e.nome));
    });
    var tot = c.tempoTot || 0;
    if (!tot) return "";
    var equipe = ordem.filter(function (k) { return !g[k].sol; }), cores = ["#211A38", "#4a3f75", "#8a82ad", "#6b6585", "#2f2650"], i = 0;
    var blocos = ordem.map(function (k) {
      var x = g[k], pct = x.tempo / tot;
      if (pct < 0.005) return "";
      var st = x.sol ? "background:#F7C744;color:#211A38;background-image:repeating-linear-gradient(135deg,rgba(33,26,56,.07) 0 8px,transparent 8px 16px)" : "background:" + cores[i++ % cores.length] + ";color:#fff";
      return '<div style="width:' + (pct * 100).toFixed(2) + "%;" + st + '" title="' + esc(x.nome + ": " + Math.round(pct * 100) + "% do tempo · " + x.etapas.join(", ")) + '">' + (pct >= 0.06 ? "<b>" + Math.round(pct * 100) + "%</b><span>" + esc(x.nome) + "</span>" : "") + "</div>";
    }).join("");
    var a = c.atual;
    var rod = [];
    rod.push("Equipe: <b>" + (a.ltEqMed != null ? fmtDur(a.ltEqMed) : "–") + "</b> por solicitação (mediana)" + (c.sla ? " · SLA do processo " + fmtNum(c.sla) + " d" : ""));
    if (g.__sol) rod.push("Solicitante: <b>" + (a.ltSolMed != null ? fmtDur(a.ltSolMed) : "–") + "</b> de espera (mediana). Esse tempo não é da equipe");
    return '<section class="vx-card" aria-label="Relógio do processo"><div class="vx-cab"><div><h2>Relógio do processo</h2><p class="vx-sub">Com quem o tempo ficou, por raia. Soma da permanência nas etapas (concluídas no período e paradas agora). A raia vem do nome da tarefa, como "SESMT - Analisar a ficha".</p></div>' +
      '<div class="vx-num" style="font-size:14px;color:var(--cz2)">Lead time <b style="color:var(--nv);font-size:18px">' + fmtDur(a.ltMed) + "</b> · P85 " + fmtDur(a.ltP85) + "</div></div>" +
      '<div class="vx-relogio">' + blocos + '</div><div style="display:flex;flex-wrap:wrap;gap:18px;margin-top:12px;font-size:13px;color:var(--cz2)">' + rod.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div></section>";
  }

  // ---------- mapa do fluxo por raia ----------
  function mapaHtml(c) {
    var etapas = c.etapas;
    if (!etapas.length) return '<section class="vx-card"><h2>Mapa do fluxo</h2><p class="vx-sub">Nenhuma etapa com movimento no período.</p></section>';
    var raias = [], idx = {};
    etapas.forEach(function (e) { var k = e.solicitante ? "__sol" : (e.raia || "__outras"); if (idx[k] == null) { idx[k] = raias.length; raias.push({ k: k, nome: e.solicitante ? "Solicitante" : rotuloRaia(e.raia), tempo: 0 }); } raias[idx[k]].tempo += e.tempo; });
    // Solicitante por último
    raias.sort(function (a, b) { return (a.k === "__sol") - (b.k === "__sol"); });
    raias.forEach(function (r, i) { idx[r.k] = i; });
    var maxPart = Math.max.apply(null, etapas.map(function (e) { return e.part; })) || 1;
    var garg = etapas.slice().sort(function (x, y) { return y.part - x.part; })[0];
    if (!(garg && garg.part >= 0.25)) garg = null;
    var cols = etapas.length, corRaia = ["#211A38", "#4a3f75", "#6b6585", "#8a82ad", "#2f2650"], ci = 0;
    var html = '<div style="overflow-x:auto;margin-top:16px"><div class="vx-mapa" style="min-width:' + (150 + cols * 168) + "px;grid-template-columns:150px repeat(" + cols + ',minmax(150px,1fr))"><div></div>';
    etapas.forEach(function (e, i) { html += '<div class="vx-col" style="grid-row:1;grid-column:' + (i + 2) + '"><span>' + (i + 1) + "</span><i></i></div>"; });
    raias.forEach(function (r, i) {
      var sol = r.k === "__sol", cor = sol ? "#F7C744" : corRaia[ci++ % corRaia.length];
      html += '<div class="vx-raia" style="grid-row:' + (i + 2) + ";grid-column:1;background:" + cor + ";color:" + (sol ? "#211A38" : "#fff") + '"><b>' + esc(r.nome) + "</b><span>" + (c.tempoTot ? Math.round(r.tempo / c.tempoTot * 100) + "% do tempo" : "") + "</span></div>";
    });
    etapas.forEach(function (e, i) {
      var k = e.solicitante ? "__sol" : (e.raia || "__outras"), t = e.part / maxPart;
      var fundo = t > 0.75 ? "#fbd9d4" : t > 0.45 ? "#fbe7a6" : t > 0.2 ? "#fdf3d0" : "#f6f4fb";
      var sel = S.etapaSel === e.nome;
      var alertas = (e.vencidas ? '<span class="vx-chip" style="background:var(--vmbg);color:var(--vm);align-self:flex-start">' + (e.vencidas === 1 ? "1 vencida" : fmtInt(e.vencidas) + " vencidas") + "</span>" : "") +
        (e.passagens >= CFG.minAmostra && e.pctRetorno >= 0.1 ? '<span class="vx-chip" style="background:var(--ambg);color:var(--amtx);align-self:flex-start">↺ ' + fmtPct(e.pctRetorno) + " retorno</span>" : "");
      html += '<button type="button" class="vx-no' + (sel ? " sel" : "") + (garg && garg.nome === e.nome ? " gargalo" : "") + '" data-etapa="' + esc(e.nome) + '" aria-pressed="' + sel + '" style="grid-row:' + (idx[k] + 2) + ";grid-column:" + (i + 2) + ";background:" + fundo + '" title="' + esc(e.nome) + '">' +
        "<strong>" + esc(nomeEtapa(e.nome)) + "</strong><span><em>" + fmtInt(e.abertas) + '</em> <small>paradas</small></span><small>mediana ' + ind(fmtDur(e.med), e.concluidas) + " · " + fmtInt(e.concluidas) + " concl.</small>" +
        "<small>" + fmtPct(e.part) + " do tempo" + (e.pctPrazo != null ? " · " + fmtPct(e.pctPrazo) + " no prazo" : "") + "</small>" + (garg && garg.nome === e.nome ? '<span class="vx-chip" style="background:#d64541;color:#fff;align-self:flex-start">Gargalo</span>' : "") + alertas + "</button>";
    });
    html += "</div></div>";
    return html;
  }
  function etapaSelHtml(c) {
    var e = c.etapas.find(function (x) { return x.nome === S.etapaSel; });
    if (!e) return "";
    var max = Math.max.apply(null, e.porAnalista.map(function (x) { return x.concl + x.ab; }).concat([1]));
    var pessoas = e.porAnalista.slice(0, 8).map(function (x) {
      return '<div style="display:flex;align-items:center;gap:10px;font-size:13px"><span style="width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.nome) + '</span><span style="flex:1;height:8px;background:var(--ln);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:' + ((x.concl + x.ab) / max * 100) + '%;background:var(--nv)"></i></span><span class="vx-num" style="width:170px;text-align:right;color:var(--cz2)">' + fmtInt(x.concl) + " concl. · " + fmtInt(x.ab) + " paradas · " + ind(fmtDur(x.med), x.concl) + "</span></div>";
    }).join("");
    return '<div class="vx-sel"><div style="flex:1 1 260px"><div class="vx-ey">Etapa selecionada' + (e.raia ? " · " + esc(rotuloRaia(e.raia)) : "") + '</div><div style="font-weight:600;margin-top:4px">' + esc(nomeEtapa(e.nome)) + '</div><p class="vx-sub">' +
      fmtInt(e.abertas) + " paradas agora · " + fmtInt(e.vencidas) + " vencidas · mediana " + fmtDur(e.med) + " · P85 " + fmtDur(e.p85) + (e.pctRetorno != null ? " · " + fmtPct(e.pctRetorno) + " de retorno" : "") + "</p>" +
      (e.abertas ? '<button class="va-btn mini" data-acao="ver-etapa" data-nome="' + esc(e.nome) + '" style="margin-top:8px">Ver as ' + fmtInt(e.abertas) + " paradas</button>" : "") + "</div>" +
      '<div style="flex:2 1 380px;display:flex;flex-direction:column;gap:8px">' + (e.solicitante ? '<p class="vx-sub" style="margin:0">Etapa do solicitante: quem executa é quem abriu a solicitação.</p>' : "") + (pessoas || '<p class="vx-sub" style="margin:0">Nenhum analista atuou nesta etapa no período.</p>') + "</div></div>";
  }

  // ---------- demanda x capacidade ----------
  function demandaSvg(serie) {
    var W = 760, H = 180, topo = 18, base = topo + H, esq = 34, dir = 10, area = W - esq - dir;
    var maxV = Math.max(1, Math.max.apply(null, serie.map(function (s) { return Math.max(s.ab, s.co, s.wip); }))) * 1.12;
    var y = function (v) { return base - v / maxV * H; }, out = "";
    for (var g = 0; g <= 4; g++) { var vv = maxV / 4 * g; out += '<line x1="' + esq + '" x2="' + (W - dir) + '" y1="' + y(vv).toFixed(1) + '" y2="' + y(vv).toFixed(1) + '" stroke="#efedf5"/><text x="' + (esq - 6) + '" y="' + (y(vv) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#6b6585">' + Math.round(vv) + "</text>"; }
    var passo = area / serie.length, bw = Math.max(3, Math.min(18, (passo - 10) / 2)), pts = [];
    serie.forEach(function (s, i) {
      var cx = esq + i * passo + passo / 2;
      out += '<rect x="' + (cx - bw - 1).toFixed(1) + '" y="' + y(s.ab).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (base - y(s.ab)).toFixed(1) + '" rx="3" fill="#c9c4dc"><title>' + esc(s.rot) + " · entradas: " + s.ab + "</title></rect>";
      out += '<rect x="' + (cx + 1).toFixed(1) + '" y="' + y(s.co).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (base - y(s.co)).toFixed(1) + '" rx="3" fill="#F7C744"><title>' + esc(s.rot) + " · concluídas: " + s.co + "</title></rect>";
      pts.push(cx.toFixed(1) + "," + y(s.wip).toFixed(1));
      var pula = Math.ceil(serie.length / 13);
      if (i % pula === 0) out += '<text x="' + cx.toFixed(1) + '" y="' + (base + 16) + '" text-anchor="middle" font-size="11" fill="#6b6585">' + esc(s.rot) + "</text>";
    });
    if (pts.length) { var ult = pts[pts.length - 1].split(","); out += '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#211A38" stroke-width="2.5" stroke-linejoin="round"/><circle cx="' + ult[0] + '" cy="' + ult[1] + '" r="5" fill="#211A38"/><text x="' + ult[0] + '" y="' + (+ult[1] - 10) + '" text-anchor="end" font-size="12" font-weight="600" fill="#211A38">' + serie[serie.length - 1].wip + " em aberto</text>"; }
    return '<svg viewBox="0 0 ' + W + " " + (base + 24) + '" role="img" aria-label="Entradas, conclusões e solicitações em aberto por intervalo" style="width:100%;height:auto;margin-top:10px;font-family:Inter,sans-serif">' + out + "</svg>";
  }

  // ---------- previsibilidade: distribuição do lead time ----------
  function histHtml(c) {
    var lts = c.atual.lts || [];
    if (lts.length < 3) return '<section class="vx-card" style="flex:1 1 520px"><h2>Previsibilidade</h2><p class="vx-sub">Poucas solicitações concluídas no período para mostrar a distribuição do lead time.</p></section>';
    var F = [[0, 1, "0–1"], [1, 2, "1–2"], [2, 3, "2–3"], [3, 5, "3–5"], [5, 7, "5–7"], [7, 10, "7–10"], [10, 15, "10–15"], [15, 30, "15–30"], [30, 1e9, "30+"]];
    var q = F.map(function (f) { return lts.filter(function (x) { return x >= f[0] && x < f[1]; }).length; });
    var mx = Math.max.apply(null, q) || 1, W = 600, Hh = 128, base = 206, bw = 54, gap = 8, x0 = 20;
    var xPara = function (d) { for (var i = 0; i < F.length; i++) if (d < F[i][1]) { var fr = F[i][1] > 1e8 ? 0.5 : (d - F[i][0]) / (F[i][1] - F[i][0]); return x0 + i * (bw + gap) + fr * bw; } return x0 + F.length * (bw + gap); };
    var sla = c.sla, med = quantil(lts, 0.5), p85 = quantil(lts, 0.85), out = "";
    q.forEach(function (n, i) {
      var h = n / mx * Hh, x = x0 + i * (bw + gap), lim = F[i][0];
      var cor = sla ? (F[i][1] <= sla ? "#211A38" : lim < sla ? "#F7C744" : "#e0605b") : (lim < p85 ? "#211A38" : "#e0605b");
      out += '<rect x="' + x + '" y="' + (base - h).toFixed(1) + '" width="' + bw + '" height="' + h.toFixed(1) + '" rx="4" fill="' + cor + '"/>' + (n ? '<text x="' + (x + bw / 2) + '" y="' + (base - h - 6).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#211A38">' + n + "</text>" : "") + '<text x="' + (x + bw / 2) + '" y="' + (base + 16) + '" text-anchor="middle" font-size="11" fill="#6b6585">' + F[i][2] + " d</text>";
    });
    function marca(d, rot, cor, yy, tr) { var x = xPara(d).toFixed(1); return '<line x1="' + x + '" x2="' + x + '" y1="' + yy + '" y2="' + base + '" stroke="' + cor + '" stroke-width="2"' + (tr ? ' stroke-dasharray="4 4"' : "") + '/><text x="' + (+x + 5) + '" y="' + (yy + 10) + '" font-size="11" font-weight="600" fill="' + cor + '">' + rot + "</text>"; }
    out += marca(med, "mediana " + fmtDur(med), "#211A38", 4, true) + marca(p85, "P85 " + fmtDur(p85), "#a8211a", 36, true) + (sla ? marca(sla, "SLA " + fmtNum(sla) + " d", "#1e6b34", 20, false) : "");
    var dentro = sla ? lts.filter(function (x) { return x <= sla; }).length / lts.length : null;
    return '<section class="vx-card" style="flex:1 1 520px" aria-label="Previsibilidade"><h2>Previsibilidade</h2><p class="vx-sub">Quantas solicitações terminaram em cada faixa de tempo (dias). Cauda longa = processo imprevisível.</p>' +
      '<svg viewBox="0 0 ' + W + ' 230" role="img" aria-label="Distribuição do lead time das concluídas" style="width:100%;height:auto;margin-top:10px;font-family:Inter,sans-serif">' + out + "</svg>" +
      '<p class="vx-sub">' + (dentro != null ? Math.round(dentro * 100) + "% terminaram dentro do SLA de " + fmtNum(sla) + " dias. " : "") + "Metade termina em até " + fmtDur(med) + "; 85% em até " + fmtDur(p85) + "." + (sla ? "" : " Cadastre o SLA no modo admin para ver a linha da meta.") + "</p></section>";
  }

  // ---------- qualidade ----------
  function qualidadeHtml(c) {
    var a = c.atual;
    if (!c.avaliacao) {
      if (c.resultados.length < 2) return "";
      var maxR = c.resultados[0].q;
      return '<section class="vx-card" style="flex:1 1 420px"><h2>Resultado das concluídas</h2><p class="vx-sub">' + fmtInt(a.concluidas) + " concluídas no período</p>" + c.resultados.slice(0, 8).map(function (r, i) {
        return '<div style="display:grid;grid-template-columns:minmax(0,1.4fr) 1fr 40px 44px;gap:8px;align-items:center;margin:8px 0;font-size:13px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.valor) + '</span><span style="height:10px;background:var(--ln2);border-radius:5px;overflow:hidden"><i style="display:block;height:100%;width:' + (r.q / maxR * 100) + "%;background:" + (i ? "#8a82ad" : "#F7C744") + '"></i></span><b class="vx-num">' + fmtInt(r.q) + '</b><span class="vx-num" style="color:var(--cz2)">' + fmtPct(r.pct) + "</span></div>";
      }).join("") + "</section>";
    }
    var av = c.avaliacao, maxN = Math.max(1, Math.max.apply(null, av.niveis.map(function (x) { return x.q; })));
    var dist = av.niveis.map(function (x) {
      var cor = x.n >= 0.8 * av.max ? "#1e6b34" : x.n >= 0.6 * av.max ? "#F7C744" : x.n >= 0.4 * av.max ? "#e0605b" : "#a8211a";
      var sel = S.filtroNota === x.n;
      return '<button data-nota="' + x.n + '" aria-pressed="' + sel + '"' + (x.q ? "" : " disabled") + ' style="display:grid;grid-template-columns:110px 1fr 70px;gap:10px;align-items:center;width:100%;padding:5px 8px;border-radius:8px;border:1px solid ' + (sel ? "#F7C744" : "transparent") + ";background:" + (sel ? "#fff5d6" : "transparent") + ';color:#211A38;font:13px Inter,sans-serif;text-align:left;cursor:' + (x.q ? "pointer" : "default") + '"><span>' + esc(x.rot) + '</span><span style="height:12px;background:var(--ln2);border-radius:6px;overflow:hidden"><i style="display:block;height:100%;width:' + (x.q / maxN * 100) + "%;background:" + cor + '"></i></span><span class="vx-num" style="text-align:right;color:var(--cz2)">' + fmtInt(x.q) + " · " + fmtPct(av.total ? x.q / av.total : null) + "</span></button>";
    }).join("");
    var com = [], sem = [];
    a.concl.forEach(function (s) { var n = notaDe(s); if (n == null) return; (s.retornos > 0 ? com : sem).push(n); });
    var comp = com.length && sem.length ? '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px"><div style="background:var(--vdbg);border-radius:14px;padding:13px"><div style="font-size:12px;color:var(--vd)">Sem retorno</div><div class="vx-num" style="font-size:25px;font-weight:600;color:var(--vd)">' + ind(fmtNum(media(sem)), sem.length) + '</div></div><div style="background:var(--vmbg);border-radius:14px;padding:13px"><div style="font-size:12px;color:var(--vm)">Com retorno</div><div class="vx-num" style="font-size:25px;font-weight:600;color:var(--vm)">' + ind(fmtNum(media(com)), com.length) + "</div></div></div>" : "";
    return '<section class="vx-card" style="flex:1 1 420px" aria-label="Qualidade e satisfação"><div class="vx-cab"><div><h2>Qualidade e satisfação</h2><p class="vx-sub">' + (av.total ? "Nota média " + fmtNum(a.notaMed) + " de " + av.max + " · " + av.total + " respostas (" + fmtPct(a.taxaResp) + " das concluídas). Clique numa nota para filtrar o painel." : "Nenhuma avaliação no período.") + "</p></div>" +
      (S.filtroNota != null ? '<button class="va-btn mini on" data-nota="' + S.filtroNota + '">Nota: ' + esc(rotuloNota(S.filtroNota)) + " ✕</button>" : "") + '</div><div style="display:flex;flex-direction:column;gap:2px;margin-top:12px">' + dist + "</div>" + comp + "</section>";
  }

  // ---------- equipe ----------
  function equipeHtml(c, proc) {
    var notas = {};
    if (c.avaliacao) c.avaliacao.porAnalista.forEach(function (x) { notas[x.nome] = x; });
    var temNota = !!c.avaliacao;
    var rows = c.analistas.slice(0, 15).map(function (x) {
      var nt = notas[x.nome];
      var apos = x.nPrazo - Math.round((x.pctPrazo || 0) * x.nPrazo);
      return "<tr><td style=\"font-weight:600\">" + esc(x.nome) + '</td><td style="color:var(--cz2)">' + x.etapas.slice(0, 3).map(function (e) { return '<div title="' + esc(e[1] + " tarefas") + '">' + esc(rotuloEtapa(e[0])) + "</div>"; }).join("") + (x.etapas.length > 3 ? '<div>+ ' + (x.etapas.length - 3) + " etapas</div>" : "") + '</td><td class="num vx-num">' + fmtInt(x.concluidas) + '</td><td class="num vx-num">' + fmtInt(x.abertas) + '</td><td class="num vx-num">' + ind(fmtDur(x.med), x.concluidas) + '</td><td class="num vx-num">' + (!x.nPrazo ? "–" : apos ? '<button class="va-lk" data-acao="ver-atrasos" data-nome="' + esc(x.nome) + '" title="Ver as solicitações. Pode ter chegado à pessoa já vencida.">' + fmtInt(apos) + " de " + fmtInt(x.nPrazo) + "</button>" : '<span style="color:#1e6b34">0 de ' + fmtInt(x.nPrazo) + "</span>") + "</td>" + (temNota ? '<td class="num vx-num">' + (nt ? ind(fmtNum(nt.media), nt.n) : "–") + "</td>" : "") + "</tr>";
    }).join("");
    return '<section class="vx-card" aria-label="Equipe"><div class="vx-cab"><div><h2>Equipe</h2><p class="vx-sub">Tarefas da equipe concluídas no período e paradas agora (sem etapas do solicitante e sem fila de grupo). Volume não mede desempenho: compare com o tipo de demanda.</p></div><span class="vx-chip" style="background:var(--lv);color:#4a3f75" title="Na versão final, visível só para o grupo ' + esc(CFG.grupoRestrito + proc.nome) + '">🔒 ' + esc(CFG.grupoRestrito.replace(/\s*-\s*$/, "")) + "</span></div>" +
      (rows ? '<div style="overflow-x:auto;margin-top:12px"><table class="vx-tab" style="min-width:680px"><thead><tr><th style="width:22%">Analista</th><th style="width:34%">Raia · atividade que atende</th><th class="num">Concl.</th><th class="num">Paradas</th><th class="num">Mediana</th><th class="num" title="Tarefas concluídas depois do prazo da etapa. A Zeev não informa quando a tarefa chegou a cada pessoa: uma tarefa assumida ou transferida já vencida também conta aqui.">Após o prazo</th>' + (temNota ? '<th class="num">Nota</th>' : "") + "</tr></thead><tbody>" + rows + "</tbody></table></div>" : '<p class="vx-sub">Nenhuma tarefa de analista no período.</p>') +
      '<p class="vx-sub">"Após o prazo" conta tarefas que a pessoa concluiu depois do prazo da etapa. A Zeev não registra quando a tarefa chegou a cada pessoa, então uma tarefa assumida ou transferida já vencida também entra: clique no número para conferir antes de tirar conclusões. O % no prazo fica na etapa e no processo.</p>' +
      (c.filaN ? '<p class="vx-sub">' + plural(c.filaN, "tarefa aberta está", "tarefas abertas estão") + " na fila de grupo, sem responsável definido.</p>" : "") +
      (c.tecnicas.n ? '<p class="vx-sub">Fora do ranking: ' + c.tecnicas.n + " tarefas de contas técnicas.</p>" : "") + "</section>";
  }

  // ---------- explorar campos ----------
  var MEDIDAS = [["qtd", "Quantidade"], ["lead", "Lead time"], ["prazo", "No prazo"], ["nota", "Nota média"], ["retorno", "Retorno"]];
  function salvasEx() { try { return JSON.parse(localStorage.getItem(CHAVE + ":consultas:" + lista()[S.proc].flowId) || "[]"); } catch (e) { return []; } }
  function guardarSalvasEx(l) { try { localStorage.setItem(CHAVE + ":consultas:" + lista()[S.proc].flowId, JSON.stringify(l)); } catch (e) {} }
  function medirGrupo(lst, med) {
    if (med === "qtd") return { v: lst.length, txt: fmtInt(lst.length), n: lst.length };
    var concl = lst.filter(function (s) { return !s.ativo && !s.cancelada && s.inicio && s.fim; });
    if (med === "lead") { var l = concl.map(function (s) { return dias(s.inicio, s.fim); }); var m = quantil(l, 0.5); return { v: m, txt: m == null ? "–" : fmtDur(m), n: l.length }; }
    if (med === "retorno") { var r = concl.length ? concl.filter(function (s) { return s.retornos > 0; }).length / concl.length : null; return { v: r, txt: fmtPct(r), n: concl.length }; }
    if (med === "nota") { var ns = concl.map(notaDe).filter(function (x) { return x != null; }); var mm = media(ns); return { v: mm, txt: mm == null ? "–" : fmtNum(mm), n: ns.length }; }
    var sla = slaDias(), b = 0, ok = 0;
    if (sla) { concl.forEach(function (s) { b++; if (dias(s.inicio, s.fim) <= sla) ok++; }); }
    else lst.forEach(function (s) { s.tarefas.forEach(function (t) { if (!t.aberta && !t.sistema && t.prazo) { b++; if (!t.atrasada) ok++; } }); });
    return { v: b ? ok / b : null, txt: b ? fmtPct(ok / b) : "–", n: b };
  }
  function ruimQuandoAlto(med) { return med === "lead" || med === "retorno"; }
  function explorar() {
    var flow = lista()[S.proc].flowId, avc = S.aval[flow] || {};
    // Sugeridos: campos de categoria detectados (sem a própria avaliação, que já é a medida "Nota média").
    var sug = camposDoProcesso(flow).filter(function (x) { return x.campo !== avc.nota && x.campo !== avc.rotulo; });
    ((S.design || {})[flow] || []).forEach(function (f) { if (ehSelecao(f) && !sug.some(function (x) { return x.campo === f.campo; }) && (S.gradeCampos[flow] || []).indexOf(f.campo) < 0) sug.push({ campo: f.campo, rotulo: f.rotulo }); });
    // Rótulos da tela no lugar dos nomes técnicos
    sug = sug.map(function (x) { var f = ((S.design || {})[flow] || []).find(function (d) { return d.campo === x.campo; }); return f ? { campo: x.campo, rotulo: f.rotulo } : x; });
    // Todos: cada campo do formulário do processo, com o rótulo da tela. A pessoa escolhe qualquer um.
    var todos = (S.todosCampos[flow] || []).slice();
    sug.forEach(function (x) { if (!todos.some(function (t) { return t.campo === x.campo; })) todos.push(x); });
    var cs = todos.length ? todos : sug;
    if (!cs.length) return null;
    var existe = function (c) { return cs.some(function (x) { return x.campo === c; }); };
    if (!S.exA || !existe(S.exA)) S.exA = (sug[0] || cs[0]).campo;
    if (S.exB !== "" && (!S.exB || S.exB === S.exA || !existe(S.exB))) S.exB = (sug.find(function (x) { return x.campo !== S.exA; }) || {}).campo || "";
    if (!S.exMed) S.exMed = "qtd";
    if (!S.exVis) S.exVis = "barras";
    if (S.exMed === "nota" && !S.aval[flow]) S.exMed = "qtd";
    var base = S.sol.filter(function (s) { return noPeriodo(s.inicio) && passaFiltros(s); });
    function top(campo, n) {
      var m = {};
      base.forEach(function (s) { var v = valorCampo(s, campo) || "Não informado"; m[v] = (m[v] || 0) + 1; });
      var vs = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
      return vs.length > n ? vs.slice(0, n - 1).concat(["Outros"]) : vs;
    }
    var va = top(S.exA, 10), vb = S.exB ? top(S.exB, 6) : ["Total"];
    function chave(v, lst) { return lst.indexOf(v) > -1 ? v : "Outros"; }
    var grupos = {};
    base.forEach(function (s) {
      var a = chave(valorCampo(s, S.exA) || "Não informado", va), b = S.exB ? chave(valorCampo(s, S.exB) || "Não informado", vb) : "Total";
      ((grupos[a] = grupos[a] || {})[b] = grupos[a][b] || []).push(s);
    });
    var linhas = va.map(function (a) {
      var todas = [].concat.apply([], vb.map(function (b) { return (grupos[a] || {})[b] || []; }));
      return { a: a, total: medirGrupo(todas, S.exMed), qtd: todas.length, cel: vb.map(function (b) { var l = (grupos[a] || {})[b] || []; var r = medirGrupo(l, S.exMed); r.qtd = l.length; return r; }), lst: todas };
    });
    return { campos: cs, sugeridos: sug, va: va, vb: vb, linhas: linhas, base: base };
  }
  function explorarHtml(c, proc) {
    var ex = explorar();
    if (!ex) return '<section class="vx-card"><h2>Explorar campos do processo</h2><p class="vx-sub">Nenhum campo de categoria encontrado neste processo' + (ehAdmin() ? " (configure no fim da página)." : ". Peça à Automação de Processos para configurar.") + "</p></section>";
    var rot = function (campo) { var f = ex.campos.find(function (x) { return x.campo === campo; }); return f ? f.rotulo : campo; };
    var flow = proc.flowId, med = S.exMed, nomeMed = MEDIDAS.find(function (m) { return m[0] === med; })[1];
    function opcoes(sel, tirar) {
      var sg = ex.sugeridos.filter(function (f) { return f.campo !== tirar; }), sgN = sg.map(function (f) { return f.campo; });
      var resto = ex.campos.filter(function (f) { return f.campo !== tirar && sgN.indexOf(f.campo) < 0; }).sort(function (a, b) { return a.rotulo.localeCompare(b.rotulo, "pt-BR"); });
      var op = function (f) { return '<option value="' + esc(f.campo) + '"' + (f.campo === sel ? " selected" : "") + ">" + esc(f.rotulo) + "</option>"; };
      return (sg.length ? '<optgroup label="Sugeridos (categorias)">' + sg.map(op).join("") + "</optgroup>" : "") + (resto.length ? '<optgroup label="Todos os campos do formulário">' + resto.map(op).join("") + "</optgroup>" : "");
    }
    var estSel = "width:100%;height:40px;margin-top:8px;border-radius:10px;border:1px solid var(--ln);background:#fff;color:var(--nv);padding:0 10px;font:600 13px Inter,Segoe UI,sans-serif";
    var botA = '<select data-ex-a-sel="1" aria-label="Campo para analisar" style="' + estSel + '">' + opcoes(S.exA, null) + "</select>";
    var botB = '<select data-ex-b-sel="1" aria-label="Campo para cruzar" style="' + estSel + '"><option value=""' + (!S.exB ? " selected" : "") + ">Nenhum</option>" + opcoes(S.exB, S.exA) + "</select>";
    var botM = MEDIDAS.filter(function (m) { return m[0] !== "nota" || S.aval[flow]; }).map(function (m) { return '<button type="button" class="vx-op2' + (m[0] === med ? " on" : "") + '" data-ex-med="' + m[0] + '" aria-pressed="' + (m[0] === med) + '">' + m[1] + "</button>"; }).join("");
    var botV = [["barras", "Barras"], ["matriz", "Matriz"], ["tendencia", "Tendência"]].map(function (v) { return '<button type="button" class="' + (v[0] === S.exVis ? "on" : "") + '" data-ex-vis="' + v[0] + '" aria-pressed="' + (v[0] === S.exVis) + '">' + v[1] + "</button>"; }).join("");
    var salvas = salvasEx();
    var salvasHtml = '<div class="vx-salvas"><span style="font-size:12px;color:var(--cz)">Consultas salvas</span>' + (salvas.length ? salvas.map(function (q, i) { return '<span style="display:inline-flex;gap:2px"><button type="button" data-ex-salva="' + i + '">★ ' + esc(q.nome) + '</button><button type="button" data-ex-del="' + i + '" aria-label="Apagar consulta ' + esc(q.nome) + '" style="border-style:solid;padding:0 8px">✕</button></span>'; }).join("") : '<span style="font-size:12px;color:var(--cz2)">nenhuma ainda: monte um cruzamento e clique em "Salvar consulta"</span>') + "</div>";

    // valores para cor (calor) nas medidas que não são quantidade
    var todos = [].concat.apply([], ex.linhas.map(function (l) { return l.cel.map(function (c2) { return c2.v; }); })).filter(function (x) { return x != null; });
    var hMin = Math.min.apply(null, todos), hMax = Math.max.apply(null, todos);
    function calor(v) {
      if (v == null) return ["#f6f4fb", "#6b6585"];
      var t = (v - hMin) / ((hMax - hMin) || 1);
      if (!ruimQuandoAlto(med)) t = 1 - t;
      return t > 0.75 ? ["#e0605b", "#fff"] : t > 0.5 ? ["#F7C744", "#211A38"] : t > 0.25 ? ["#fbe7a6", "#211A38"] : ["#efedf5", "#211A38"];
    }
    var maxQtd = Math.max.apply(null, ex.linhas.map(function (l) { return l.qtd; })) || 1;
    var maxCel = Math.max.apply(null, [].concat.apply([], ex.linhas.map(function (l) { return l.cel.map(function (x) { return x.qtd; }); })));
    var vis = "";
    if (S.exVis === "barras") {
      vis = '<div class="vx-barras">' + ex.linhas.map(function (l) {
        var segs = l.cel.map(function (c2, j) {
          if (!c2.qtd) return "";
          var w = med === "qtd" ? c2.qtd / l.qtd * 100 : 100 / ex.vb.length;
          var cor = med === "qtd" && S.exB ? [CORES_SERIE[j % 7], TXT_SERIE[j % 7]] : calor(c2.v);
          return '<button type="button" data-ex-seg="' + esc(l.a) + '" data-ex-segb="' + esc(ex.vb[j]) + '" title="' + esc((S.exB ? ex.vb[j] + " · " : "") + nomeMed + ": " + c2.txt + " (" + c2.qtd + " solicitações). Clique para filtrar o painel.") + '" style="width:' + w.toFixed(2) + "%;background:" + cor[0] + ";color:" + cor[1] + '">' + (w > 9 ? esc(c2.txt) : "") + "</button>";
        }).join("");
        return '<div class="vx-br"><span title="' + esc(l.a) + '">' + esc(l.a) + '</span><div class="vx-trilho"><div style="display:flex;height:100%;width:' + (med === "qtd" ? l.qtd / maxQtd * 100 : 100) + '%">' + segs + '</div></div><span class="vx-num" style="text-align:right;font-size:13px;color:#3d3756">' + l.total.txt + (med !== "qtd" ? '<small style="display:block;font-size:11px;color:var(--cz)">' + l.qtd + " solic.</small>" : "") + "</span></div>";
      }).join("") + "</div>" + (S.exB ? '<div class="vx-leg2" style="padding-left:4px">' + ex.vb.map(function (b, j) { return "<span><i style=\"background:" + (med === "qtd" ? CORES_SERIE[j % 7] : "#c9c4dc") + '"></i>' + esc(b) + "</span>"; }).join("") + (med !== "qtd" ? "<span>· cor = " + (ruimQuandoAlto(med) ? "mais alto, mais quente" : "mais baixo, mais quente") + "</span>" : "") + "</div>" : "");
    } else if (S.exVis === "matriz") {
      vis = '<div style="overflow-x:auto"><table class="vx-tab" style="min-width:' + (220 + ex.vb.length * 110) + 'px"><thead><tr><th style="width:22%">' + esc(rot(S.exA)) + "</th>" + ex.vb.map(function (b) { return '<th class="num">' + esc(b) + "</th>"; }).join("") + '<th class="num">' + (ex.vb.length > 1 ? "Total" : nomeMed) + "</th></tr></thead><tbody>" + ex.linhas.map(function (l) {
        return '<tr><td style="font-weight:600">' + esc(l.a) + "</td>" + (ex.vb.length > 1 ? l.cel.map(function (c2, j) { var k = med === "qtd" ? calorQtd(c2.qtd) : calor(c2.v); return '<td class="num vx-num" style="background:' + k[0] + ";color:" + k[1] + ';font-weight:600;cursor:pointer" data-ex-seg="' + esc(l.a) + '" data-ex-segb="' + esc(ex.vb[j]) + '" title="' + c2.qtd + ' solicitações">' + esc(c2.txt) + "</td>"; }).join("") : "") + '<td class="num vx-num" style="font-weight:600">' + l.total.txt + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    } else {
      vis = '<div class="vx-tend">' + ex.linhas.map(function (l) {
        var datas = c.serieDatas || [];
        var vals = datas.map(function (d) { var lst = l.lst.filter(function (s) { return s.inicio >= d[0] && s.inicio <= d[1]; }); var r = medirGrupo(lst, med); return r.v; });
        var v2 = vals.map(function (x) { return x == null ? 0 : x; }), mx = Math.max.apply(null, v2) || 1;
        var pts = v2.map(function (x, k) { return (k * 200 / Math.max(1, v2.length - 1)).toFixed(1) + "," + (52 - x / mx * 46).toFixed(1); });
        var ini = v2[0] || 0, fim = v2[v2.length - 1] || 0, d = fim - ini;
        return '<div><div style="display:flex;justify-content:space-between;gap:8px;font-size:13px"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(l.a) + '</b><span class="vx-num" style="color:var(--cz2)">' + l.total.txt + '</span></div><svg viewBox="0 0 200 56" preserveAspectRatio="none" style="width:100%;height:56px;margin-top:8px" role="img" aria-label="Tendência de ' + esc(l.a) + '"><polygon points="0,56 ' + pts.join(" ") + ' 200,56" fill="#fbe7a6"/><polyline points="' + pts.join(" ") + '" fill="none" stroke="#211A38" stroke-width="2" stroke-linejoin="round"/></svg><div style="font-size:12px;color:var(--cz2)">' + (pts.length > 1 ? (d > 0 ? "▲ subiu" : d < 0 ? "▼ caiu" : "estável") + " entre o início e o fim do período" : "") + "</div></div>";
      }).join("") + "</div>";
    }
    function calorQtd(q) { var t = q / (maxCel || 1); return q === 0 ? ["#f6f4fb", "#6b6585"] : t > 0.75 ? ["#211A38", "#fff"] : t > 0.5 ? ["#4a3f75", "#fff"] : t > 0.25 ? ["#c9c4dc", "#211A38"] : ["#efedf5", "#211A38"]; }

    // achado em uma frase
    var achado = "";
    var totalBase = ex.base.length;
    if (med === "qtd" && totalBase) {
      var l0 = ex.linhas.slice().sort(function (x, y) { return y.qtd - x.qtd; })[0];
      achado = esc(l0.a) + " concentra " + Math.round(l0.qtd / totalBase * 100) + "% das " + fmtInt(totalBase) + " solicitações do período";
      if (S.exB) { var j0 = l0.cel.map(function (x) { return x.qtd; }), jm = j0.indexOf(Math.max.apply(null, j0)); achado += ", e " + Math.round(j0[jm] / (l0.qtd || 1) * 100) + "% delas são \"" + esc(ex.vb[jm]) + '"'; }
      achado += ".";
    } else if (totalBase) {
      var cand = ex.linhas.filter(function (l) { return l.total.v != null && l.total.n >= Math.min(CFG.minAmostra, 3); });
      if (cand.length >= 2) {
        cand.sort(function (x, y) { return y.total.v - x.total.v; });
        var pior = ruimQuandoAlto(med) ? cand[0] : cand[cand.length - 1], melhor = ruimQuandoAlto(med) ? cand[cand.length - 1] : cand[0];
        achado = nomeMed + ": o pior resultado é " + esc(pior.a) + " (" + pior.total.txt + ") e o melhor é " + esc(melhor.a) + " (" + melhor.total.txt + ")" + (pequena(pior.total.n) ? ". Amostra pequena: use como indicativo." : ".");
      } else achado = "Poucos casos com " + nomeMed.toLowerCase() + " no período para comparar.";
    } else achado = "Nenhuma solicitação aberta no período com esses filtros.";
    var titulo = nomeMed + " por " + rot(S.exA).toLowerCase() + (S.exB ? " e " + rot(S.exB).toLowerCase() : "");

    return '<section class="vx-card vx-explorar" aria-label="Explorar campos"><div style="padding:22px 22px 0" class="vx-cab"><div><div class="vx-ey" style="color:#8a6a00">Seção dinâmica · campos de ' + esc(proc.nome) + '</div><h2 style="margin-top:6px">Explorar campos do processo</h2><p class="vx-sub">Escolha um campo, cruze com outro e meça no período selecionado. Clique numa barra ou célula para filtrar o painel inteiro.</p></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="va-btn mini" data-acao="ex-salvar">Salvar consulta</button><button type="button" class="va-btn mini on" data-acao="ex-exportar">Exportar consulta (CSV)</button></div></div>' + salvasHtml +
      '<div class="vx-ex-corpo"><div class="vx-ex-lado"><div><label class="vx-ey">1 · Analisar por' + botA + '</label></div><div><label class="vx-ey">2 · Cruzar com' + botB + '</label></div><div><div class="vx-ey">3 · Medir</div><div class="vx-ops">' + botM + '</div></div><div><div class="vx-ey">4 · Ver como</div><div class="vx-seg">' + botV + '</div></div>' +
      '<p style="margin:0;font-size:12px;color:var(--cz);line-height:1.5">Qualquer campo do formulário pode ser escolhido. Os sugeridos são listas e opções, que agrupam melhor. Até 10 valores por campo aparecem; o resto vira "Outros".</p></div>' +
      '<div class="vx-ex-res"><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><div style="font:600 18px \'Space Grotesk\',Inter,sans-serif">' + esc(titulo) + '</div><span class="vx-chip" style="background:var(--ambg);color:var(--amtx)">' + esc(rotuloPeriodo()) + " · " + fmtInt(totalBase) + " solicitações" + (temFiltros() ? " · " + esc(textoFiltros()) : "") + "</span></div>" +
      '<div class="vx-achado"><img src="' + CFG.asterisco + '" alt="" aria-hidden="true"><div>' + achado + "</div></div>" + (totalBase ? vis : "") + "</div></div></section>";
  }
  function exportarConsulta() {
    var ex = explorar();
    if (!ex) return;
    var linhas = [[rotuloCampo(S.exA)].concat(ex.vb).concat(ex.vb.length > 1 ? ["Total"] : [])];
    ex.linhas.forEach(function (l) { linhas.push([l.a].concat(l.cel.map(function (c2) { return c2.txt; })).concat(ex.vb.length > 1 ? [l.total.txt] : [])); });
    var csv = "\ufeff" + linhas.map(function (r) { return r.map(function (x) { x = String(x == null ? "" : x); return /[";\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(";"); }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "consulta-" + semAcento(lista()[S.proc].nome).replace(/[^a-z0-9]+/g, "-") + "-" + hojeISO() + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- topo ----------
  function heroHtml(c, proc, chips) {
    var l = lista(), q = semAcento(S.procBusca || "");
    var ops = l.map(function (p, i) {
      var vis = !q || semAcento(p.nome).indexOf(q) > -1;
      return '<button type="button" class="vx-op' + (i === S.proc && !S.semProc ? " on" : "") + '" data-proc-i="' + i + '" role="option" aria-selected="' + (i === S.proc) + '"' + (vis ? "" : ' style="display:none"') + "><span>" + esc(p.nome) + "</span><span style=\"font-size:12px;color:var(--cz)\">" + (p.flowIds && p.flowIds.length > 1 ? p.flowIds.length + " versões" : "") + "</span></button>";
    }).join("");
    var menu = S.procAberto ? '<div class="vx-menu" role="listbox" aria-label="Processos"><input data-acao="proc-busca" placeholder="Buscar processo" aria-label="Buscar processo" value="' + esc(S.procBusca || "") + '"><div style="font-size:12px;color:var(--cz);padding:8px 6px 2px">' + (S.procsOk ? "Só aparecem os aplicativos publicados em que você pode ver relatório (" + l.length + ")" : "Não consegui ler sua lista de permissões; mostrando os processos configurados") + '</div><div class="vx-lista">' + ops + "</div>" +
      (ehAdmin() || !S.procsOk ? '<form data-acao="codigo" style="display:flex;gap:6px;margin-top:8px;border-top:1px solid var(--ln2);padding-top:8px"><input name="codigo" inputmode="numeric" placeholder="Abrir pelo código do fluxo" aria-label="Código do fluxo" style="flex:1"><button class="va-btn mini" type="submit">Abrir</button></form>' : "") + "</div>" : "";
    var a = c ? c.atual : null, sinais = "";
    if (c) {
      var saidas = a.concluidas + a.canceladas, vaz = a.entradas ? saidas / a.entradas : null;
      sinais = sinal("Vazão", vaz == null ? "" : vaz >= 0.95 ? "ok" : vaz >= 0.8 ? "at" : "cr", vaz == null ? "Sem entradas no período" : "Saem " + Math.round(vaz * 100) + "% do que entra") +
        sinal("Prazo", a.noPrazo == null ? "" : a.noPrazo >= 0.9 ? "ok" : a.noPrazo >= 0.75 ? "at" : "cr", a.noPrazo == null ? "Sem prazo para medir" : fmtPct(a.noPrazo) + " no prazo" + (c.ant && c.ant.noPrazo != null && !pequena(a.baseSla) ? " · " + (a.noPrazo >= c.ant.noPrazo ? "▲ " : "▼ ") + Math.abs(Math.round((a.noPrazo - c.ant.noPrazo) * 100)) + " p.p." : "")) +
        sinal("Retrabalho", a.retrabalho == null ? "" : a.retrabalho <= 0.05 ? "ok" : a.retrabalho <= 0.15 ? "at" : "cr", a.retrabalho == null ? "Sem concluídas" : fmtPct(a.retrabalho) + " voltaram a uma etapa") +
        (c.avaliacao ? sinal("Satisfação", a.notaMed == null ? "" : a.notaMed >= 0.8 * c.avaliacao.max ? "ok" : a.notaMed >= 0.6 * c.avaliacao.max ? "at" : "cr", a.notaMed == null ? "Sem respostas" : fmtNum(a.notaMed) + " de " + c.avaliacao.max + " · " + fmtPct(a.taxaResp) + " respondem")
          : sinal("Em aberto", c.aberto.vencidas ? "cr" : "ok", fmtInt(c.aberto.andamento) + " em andamento · " + fmtInt(c.aberto.vencidas) + " com vencida"));
    }
    var status = '<div class="vx-status"><span class="va-tag">Teste · v' + CFG.versao + (ehAdmin() ? " · admin" : "") + "</span>" +
      (S.consultadoEm ? "<span>Dados consultados em " + fmtDataHora(S.consultadoEm) + "</span><span>" + fmtInt(S.sol.length) + " solicitações desde " + fmtData(S.janelaDe) + "</span>" : "") +
      '<button class="vx-pill" data-acao="recarregar" style="height:28px;font-size:12px">Atualizar</button></div>';
    return '<header class="vx-hero"><div class="vx-deco" aria-hidden="true"><img class="vx-ast" src="' + CFG.asterisco + '" alt=""></div><div class="vx-in"><div class="vx-top"><div class="vx-marca"><button type="button" class="vx-voltar" data-acao="voltar" aria-label="Voltar à tela anterior" title="Voltar à tela anterior"><span aria-hidden="true">←</span> Voltar</button><img src="' + CFG.asterisco + '" alt="Vitru" width="40" height="40" style="object-fit:contain;flex:none"><div class="vx-proc"><div class="vx-eyebrow">Analytics de processos</div>' +
      '<button type="button" class="vx-proc-bt" data-acao="proc-menu" aria-expanded="' + !!S.procAberto + '" aria-haspopup="listbox"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(S.semProc ? "Escolha o processo" : proc.nome) + "</span><i>▾</i></button>" + menu + "</div></div>" +
      '<div class="vx-pills">' + chips + '<button class="vx-pill" data-acao="excel" title="Indicadores, etapas, analistas e assuntos já calculados">Excel resumo</button><button class="vx-pill" data-acao="excel-analitico" title="Uma linha por solicitação, com todos os campos do formulário">Excel analítico</button><button class="vx-pill br" data-acao="pdf">Relatório em PDF</button><button class="vx-pill" data-acao="fechar" aria-label="Fechar painel">✕</button></div></div>' +
      (c ? '<div class="vx-diag"><div style="flex:1 1 520px;min-width:0"><div style="font-size:13px;color:#c9c4dc">Diagnóstico · ' + esc(rotuloPeriodo()) + (temFiltros() ? " · " + esc(textoFiltros()) : "") + "</div><h1>" + diagnostico(c) + '</h1></div><div class="vx-sinais">' + sinais + "</div></div>" : "") + status + "</div></header>";
  }

  function escolhaHtml() {
    var l = lista(), q = semAcento(S.procBusca2 || "");
    var itens = l.map(function (p, i) {
      var vis = !q || semAcento(p.nome).indexOf(q) > -1;
      return '<button type="button" data-proc-i="' + i + '"' + (vis ? "" : ' style="display:none"') + ">" + esc(p.nome) + "<small>" + (p.flowIds && p.flowIds.length > 1 ? p.flowIds.length + " versões · " : "") + "código " + p.flowId + "</small></button>";
    }).join("");
    return '<section class="vx-card"><h2>Qual processo você quer analisar?</h2><p class="vx-sub">' + (S.procsOk ? "Aparecem só os " + l.length + " aplicativos publicados em que você pode ver relatório na Zeev." + (S.filtroPublicados ? "" : " (Não consegui confirmar quais estão publicados; mostrando todos.)") : S.carregandoProcs ? "Buscando os processos em que você pode ver relatório…" : "Não consegui ler sua lista de permissões; mostrando os processos configurados.") + "</p>" +
      '<input data-acao="proc-busca2" placeholder="Buscar processo pelo nome" aria-label="Buscar processo" value="' + esc(S.procBusca2 || "") + '" style="width:100%;max-width:520px;height:44px;margin-top:14px;border-radius:12px;border:1px solid var(--ln);background:var(--lv);padding:0 14px;font:15px Inter,Segoe UI,sans-serif;color:var(--nv)">' +
      '<div class="vx-escolha">' + itens + "</div></section>";
  }
  function desenhar() {
    if (!raiz) return;
    raiz.setAttribute("data-tema", "claro");
    var proc = lista()[S.proc] || { nome: "—" };
    if (S.semProc) {
      var ch0 = [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"], [365, "12 meses"]].map(function (d) { return '<button class="vx-pill' + (d[0] === S.periodo ? " on" : "") + '" data-periodo="' + d[0] + '">' + d[1] + "</button>"; }).join("");
      raiz.innerHTML = heroHtml(null, proc, ch0) + '<main class="vx-main">' + escolhaHtml() + "</main>" + toastHtml();
      var bx = raiz.querySelector('[data-acao="proc-busca2"]');
      if (bx && S.focoBusca2) { bx.focus(); try { bx.setSelectionRange(bx.value.length, bx.value.length); } catch (e) {} }
      focoBusca();
      return;
    }
    var chips = [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"], [365, "12 meses"]].map(function (d) { return '<button class="vx-pill' + (d[0] === S.periodo ? " on" : "") + '" data-periodo="' + d[0] + '">' + d[1] + "</button>"; }).join("") +
      '<select data-acao="mes" aria-label="Mês" class="' + (S.periodo === "mes" ? "on" : "") + '"><option value="">Mês…</option>' +
      opcoesMes().map(function (o) { return '<option value="' + o[0] + '"' + (S.periodo === "mes" && S.mes === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
      '<button class="vx-pill' + (S.periodo === "custom" ? " on" : "") + '" data-acao="personalizado">Personalizado</button>';
    var alertas = (S.erro ? '<div class="va-alerta" role="alert">Erro: ' + esc(S.erro) + "</div>" : "") + (S.aviso ? '<div class="va-alerta aviso">' + esc(S.aviso) + "</div>" : "");
    var barraFiltros = filtrosHtml("");

    if (S.carregando || !S.sol.length) {
      raiz.innerHTML = heroHtml(null, proc, chips) + '<main class="vx-main">' + (temFiltros() || S.datasAbertas || S.periodo === "custom" ? barraFiltros : "") + alertas + '<div class="va-carregando">' + (S.carregando ? "Buscando as solicitações de " + esc(proc.nome) + "…" : "Nenhuma solicitação encontrada para " + esc(proc.nome) + " no período.") + "</div>" + adminHtml() + "</main>" + toastHtml();
      focoBusca();
      return;
    }

    var c = calcular(), a = c.atual, p = c.ant || {}, e = c.aberto;
    if (c.etapas.length && (!S.etapaSel || !c.etapas.some(function (x) { return x.nome === S.etapaSel; }))) S.etapaSel = c.etapas.slice().sort(function (x, y) { return y.part - x.part; })[0].nome;
    var sr = c.serie;
    var kpis = '<section class="vx-kpis" aria-label="Indicadores do período">' +
      kpi("entradas", fmtInt(a.entradas), "", "abertas no período", delta(a.entradas, p.entradas, Math.max(a.entradas, CFG.minAmostra), Math.max(p.entradas || 0, CFG.minAmostra), null, false), sr.map(function (x) { return x.ab; })) +
      kpi("concluidas", fmtInt(a.concluidas), "", (a.entradas ? Math.round(a.concluidas / a.entradas * 100) + "% das entradas" : "no período") + (a.canceladas ? " · " + fmtInt(a.canceladas) + " canceladas" : ""), delta(a.concluidas, p.concluidas, Math.max(a.concluidas, CFG.minAmostra), Math.max(p.concluidas || 0, CFG.minAmostra), true, false), sr.map(function (x) { return x.co; })) +
      kpi("andamento", fmtInt(e.andamento), "", fmtInt(e.vencidas) + " com tarefa vencida" + (e.comSolicitante ? " · " + fmtInt(e.comSolicitante) + " com o solicitante" : ""), "", sr.map(function (x) { return x.wip; }), e.vencidas ? "#a8211a" : null) +
      kpi("lead", ind(fmtDur(a.ltMed), a.nLt), "", "mediana · P85 " + fmtDur(a.ltP85) + (c.tempoTot > c.tempoEq && a.ltEqMed != null ? " · equipe " + fmtDur(a.ltEqMed) : ""), delta(a.ltMed, p.ltMed, a.nLt, p.nLt || 0, false, false), sr.map(function (x) { return x.lt && x.lt.med; })) +
      kpi("prazo", ind(fmtPct(a.noPrazo), a.baseSla), "", c.sla ? "SLA de " + fmtNum(c.sla) + " dias" : "prazo das tarefas", delta(a.noPrazo, p.noPrazo, a.baseSla, p.baseSla || 0, true, true), sr.map(function (x) { return x.pz; })) +
      kpi("retrabalho", ind(fmtPct(a.retrabalho), a.concluidas), "", "voltaram a uma etapa", delta(a.retrabalho, p.retrabalho, a.concluidas, p.concluidas || 0, false, true), sr.map(function (x) { return x.lt && x.lt.rt; })) +
      (c.avaliacao ? kpi("avaliacao", a.notaMed == null ? "–" : ind(fmtNum(a.notaMed), a.notas.length), "/ " + c.avaliacao.max, a.notas.length + " respostas · " + fmtPct(a.taxaResp), delta(a.notaMed, p.notaMed, a.notas.length, (p.notas || []).length, true, false), []) : "") +
      "</section>";

    var visao = '<div role="group" aria-label="Visualização" style="display:flex;gap:6px"><button class="va-btn mini' + (S.modo !== "3d" ? " on" : "") + '" data-modo="2d">Mapa</button><button class="va-btn mini' + (S.modo === "3d" ? " on" : "") + '" data-modo="3d">3D</button></div>';
    var mapa = '<section class="vx-card" aria-label="Mapa do fluxo"><div class="vx-cab"><div><h2>Mapa do fluxo</h2><p class="vx-sub">Cada etapa na raia de quem executa, na ordem típica. Cor = peso no tempo total; número grande = solicitações paradas agora. Clique numa etapa para ver quem atende. <sup class="va-ind">*</sup> amostra pequena</p></div>' + visao + "</div>" +
      (S.modo === "3d" ? '<div class="va-palco" data-palco="1" style="margin-top:14px">' + cena(c.etapas) + "</div>" : mapaHtml(c)) + etapaSelHtml(c) +
      '<details style="margin-top:14px"><summary style="cursor:pointer;font-size:13px;font-weight:600">Tabela das etapas</summary>' + tabelaEtapas(c) + "</details></section>";

    var maxF = Math.max(1, Math.max.apply(null, c.faixas.map(function (f) { return f.q; })));
    var corF = [["var(--vdbg)", "var(--vd)"], ["var(--ambg)", "var(--amtx)"], ["var(--ljbg)", "var(--lj)"], ["var(--vmbg)", "var(--vm)"]];
    var aberto = '<section class="vx-card" style="flex:2 1 380px" aria-label="Em aberto agora"><h2>Em aberto agora</h2><p class="vx-sub">Independe do período. Há quanto tempo cada solicitação ativa foi aberta.</p><div class="vx-idade">' +
      c.faixas.map(function (f, i) { return '<div style="background:' + corF[i][0] + ";color:" + corF[i][1] + '"><b>' + fmtInt(f.q) + "</b><span>" + esc(f.rot.toLowerCase()) + "</span></div>"; }).join("") + "</div>" +
      (e.maisAntigas.length ? '<div class="vx-ey" style="margin-top:18px">Mais antigas · agir primeiro</div><table class="vx-tab" style="margin-top:4px"><thead><tr><th>Nº</th><th>Parada em</th><th class="num">Idade</th></tr></thead><tbody>' + e.maisAntigas.map(function (s) {
        var t = s.tarefaAtual, rz = t && (S.raias || {})[t.etapa];
        return '<tr><td style="font-weight:600">' + linkSol(s) + "</td><td>" + esc(nomeEtapa(s.etapaAtual)) + '<div style="font-size:12px;color:var(--cz)">' + esc(comQuem(s) || (rz ? rotuloRaia(rz) : "")) + '</div></td><td class="num vx-num" style="color:var(--vm);font-weight:600">' + fmtDur(dias(s.inicio, new Date())) + "</td></tr>";
      }).join("") + "</tbody></table>" : "") + "</section>";
    var demanda = '<section class="vx-card" style="flex:3 1 560px" aria-label="Demanda x capacidade"><h2>Demanda x capacidade</h2><p class="vx-sub">Entradas e conclusões por intervalo. A linha é o volume em aberto: subindo, a equipe não está dando conta.</p>' + demandaSvg(sr) +
      '<div class="vx-leg2"><span><i style="background:#c9c4dc"></i>Entradas ' + fmtInt(a.entradas) + '</span><span><i style="background:#F7C744"></i>Concluídas ' + fmtInt(a.concluidas) + '</span><span><i style="background:#211A38;height:2px;vertical-align:middle"></i>Em aberto: de ' + (sr.length ? sr[0].wip + " para " + sr[sr.length - 1].wip : "–") + "</span></div></section>";

    var tipos = { alerta: ["Atenção", "rgba(224,96,91,.2)", "#ffb4b0"], ok: ["Positivo", "rgba(63,185,106,.2)", "#9be3b4"], info: ["Contexto", "rgba(247,199,68,.2)", "#F7C744"] };
    var acoes = c.insights.length ? '<section class="vx-card vx-acoes" aria-label="O que os números dizem"><div class="vx-cab"><div><h2>O que os números dizem</h2><p class="vx-sub">Regras simples e auditáveis sobre o período: cada ponto traz o número que o sustenta.</p></div><span class="vx-chip" style="background:rgba(247,199,68,.16);color:#F7C744">' + plural(c.insights.length, "ponto", "pontos") + '</span></div><div class="vx-grid-acoes">' +
      c.insights.map(function (i) { var t = tipos[i[0]] || tipos.info; return '<article class="vx-acao"><span class="vx-chip" style="background:' + t[1] + ";color:" + t[2] + ';align-self:flex-start">' + t[0] + "</span><div>" + esc(i[1]) + "</div></article>"; }).join("") + "</div></section>" : "";

    raiz.innerHTML = heroHtml(c, proc, chips) + '<main class="vx-main">' + kpis +
      (temFiltros() || S.datasAbertas || S.periodo === "custom" || camposDoProcesso(proc.flowId).length ? barraFiltros : "") + alertas +
      relogioHtml(c) + mapa + explorarHtml(c, proc) +
      '<div class="vx-linha">' + demanda + aberto + "</div>" + acoes +
      '<div class="vx-linha">' + histHtml(c) + qualidadeHtml(c) + "</div>" + equipeHtml(c, proc) +
      tabelaHtml() + definicoesHtml() + adminHtml() + "</main>" + toastHtml();
    focoBusca();
  }
  function focoBusca() {
    if (!S.procAberto) return;
    var i = raiz.querySelector('[data-acao="proc-busca"]');
    if (i) { i.focus(); var n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) {} }
  }
  function tabelaEtapas(c) {
    var rank = c.etapas.slice().sort(function (x, y) { return y.part - x.part; });
    return '<div style="overflow-x:auto;margin-top:10px"><table class="vx-tab" style="min-width:900px"><thead><tr><th>Etapa</th><th>Raia</th><th class="num">Paradas</th><th class="num">Vencidas</th><th class="num">Idade das paradas</th><th class="num">Mediana</th><th class="num">P85</th><th class="num">No prazo</th><th class="num">Retorno</th><th>Com quem está</th><th class="num">% do tempo</th><th></th></tr></thead><tbody>' + rank.map(function (x) {
      return "<tr><td><button class=\"va-lk\" data-etapa=\"" + esc(x.nome) + "\">" + esc(nomeEtapa(x.nome)) + "</button></td><td>" + esc(x.solicitante ? "Solicitante" : rotuloRaia(x.raia)) + '</td><td class="num">' + fmtInt(x.abertas) + '</td><td class="num"' + (x.vencidas ? ' style="color:var(--vm);font-weight:600"' : "") + ">" + fmtInt(x.vencidas) + '</td><td class="num">' + fmtDur(x.idadeMed) + '</td><td class="num">' + ind(fmtDur(x.med), x.concluidas) + '</td><td class="num">' + fmtDur(x.p85) + '</td><td class="num">' + ind(fmtPct(x.pctPrazo), x.nPrazo) + '</td><td class="num">' + ind(fmtPct(x.pctRetorno), x.passagens) + "</td><td>" + esc(x.respTop || "—") + '</td><td class="num">' + fmtPct(x.part) + '</td><td class="num">' + (x.abertas ? '<button class="va-btn mini" data-acao="ver-etapa" data-nome="' + esc(x.nome) + '">Ver</button>' : "") + "</td></tr>";
    }).join("") + "</tbody></table></div>";
  }


  function linkSol(s) {
    var txt = "#" + esc(s.id);
    return s.link ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener">' + txt + "</a>" : txt;
  }

  function assuntosHtml(c) {
    var flow = lista()[S.proc].flowId, cs = camposDoProcesso(flow);
    var nums = c.numericos.length ? '<div style="margin-top:14px"><div class="va-sub" style="margin-bottom:6px">Campos numéricos (entradas no período)</div><table><thead><tr><th>Campo</th><th class="num">Preenchidos</th><th class="num">Soma</th><th class="num">Média</th><th class="num">Mediana</th></tr></thead><tbody>' + c.numericos.map(function (n) {
      return "<tr><td>" + esc(n.rotulo) + '</td><td class="num">' + fmtInt(n.n) + '</td><td class="num">' + fmtNum(n.soma) + '</td><td class="num">' + fmtNum(n.media) + '</td><td class="num">' + fmtNum(n.med) + "</td></tr>";
    }).join("") + "</tbody></table></div>" : "";
    if (!cs.length) return '<section class="va-card" style="margin-top:16px"><h2>Do que tratam as solicitações</h2><div class="va-sub">Nenhum campo de categoria configurado para este processo' + (ehAdmin() ? " (configure no fim da página)." : ". Peça à Automação de Processos para configurar.") + "</div>" + nums + "</section>";
    if (!S.campoAba || !cs.some(function (x) { return x.campo === S.campoAba; })) S.campoAba = cs[0].campo;
    var abas = cs.map(function (x) { return '<button class="va-btn mini' + (x.campo === S.campoAba ? " on" : "") + '" data-campo-aba="' + esc(x.campo) + '">' + esc(x.rotulo) + "</button>"; }).join("");
    var d = distribuicao(S.campoAba), max = d.length ? d[0].q : 1, top = d.slice(0, 10);
    var temNota = !!S.aval[flow];
    var grid = "display:grid;grid-template-columns:minmax(140px,2fr) 3fr 60px 60px 90px 80px" + (temNota ? " 80px" : "") + ";gap:10px;align-items:center";
    var linhas = top.map(function (x) {
      var sel = S.filtros[S.campoAba] === x.valor;
      return '<button data-valor="' + esc(x.valor) + '" aria-pressed="' + !!sel + '" style="' + grid + ";width:100%;padding:7px 8px;border-radius:10px;border:1px solid " + (sel ? "var(--acc)" : "transparent") + ";background:" + (sel ? "var(--acc-bg)" : "transparent") + ';color:var(--tx);font:13px Inter,Segoe UI,sans-serif;text-align:left;cursor:pointer"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(x.valor) + '">' + esc(x.valor) + '</span><span class="va-barra"><i style="width:' + (x.q / max * 100) + '%;background:var(--acc)"></i></span><b class="num">' + fmtInt(x.q) + '</b><span class="num" style="color:var(--tx2)">' + fmtPct(x.pct) + '</span><span class="num" style="color:var(--tx2)">' + ind(fmtDur(x.lead), x.nLead) + '</span><span class="num" style="color:' + (x.pctAtraso ? "var(--cr-tx)" : "var(--tx2)") + '">' + fmtPct(x.pctAtraso) + "</span>" + (temNota ? '<span class="num">' + (x.nota == null ? '<span style="color:var(--tx3)">–</span>' : ind(fmtNum(x.nota), x.nNota)) + "</span>" : "") + "</button>";
    }).join("");
    var resto = d.length > 10 ? '<div class="va-sub" style="margin-top:6px">+ ' + (d.length - 10) + " outros valores (todos no Excel)</div>" : "";
    return '<section class="va-card" style="margin-top:16px"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:baseline"><div><h2>Do que tratam as solicitações</h2><div class="va-sub">Entradas no período (' + esc(rotuloPeriodo()) + ') · clique num valor para filtrar o painel inteiro</div></div><div role="group" aria-label="Campo analisado" style="display:flex;flex-wrap:wrap;gap:6px">' + abas + "</div></div>" +
      '<div style="' + grid + ';padding:10px 8px 4px;font-size:11px;color:var(--tx2)"><span>Valor</span><span></span><span class="num">Qtd.</span><span class="num">%</span><span class="num">Lead time med.</span><span class="num">Com vencida</span>' + (temNota ? '<span class="num" title="' + esc(DEF.avaliacao[2]) + '">Nota média</span>' : "") + '</div>' +
      (linhas || '<div class="va-sub" style="padding:8px">Nenhuma entrada no período.</div>') + resto + nums + "</section>";
  }

  // Tabela de solicitações: entradas do período + todas em andamento.
  function tabelaHtml() {
    var rows = linhasTabela(), q = S.busca.toLowerCase();
    if (S.tabEtapa) rows = rows.filter(function (r) { return r.s.ativo && r.etapa === S.tabEtapa; });
    if (S.atrasoDe) rows = rows.filter(function (r) { return r.s.tarefas.some(function (t) { return !t.aberta && t.atrasada && t.executor === S.atrasoDe; }); });
    if (q) rows = rows.filter(function (r) {
      var quem = r.s.tarefas.map(function (t) { return t.executor || ""; }).join(" ");
      return [r.id, r.etapa, r.resp, r.situacao, r.solicitante, quem, r.nota == null ? "" : "nota " + Math.round(r.nota)].join(" ").toLowerCase().indexOf(q) > -1;
    });
    var ord = {
      idade: function (x, y) { return (y.tempo || 0) - (x.tempo || 0); },
      etapa: function (x, y) { return (y.tempoEtapa || 0) - (x.tempoEtapa || 0); },
      abertura: function (x, y) { return (y.inicio || 0) - (x.inicio || 0); }
    };
    rows.sort(ord[S.ordem] || ord.idade);
    var porPag = CFG.porPaginaTabela, paginas = Math.max(1, Math.ceil(rows.length / porPag));
    if (S.pag >= paginas) S.pag = paginas - 1;
    var pag = rows.slice(S.pag * porPag, (S.pag + 1) * porPag);
    var opc = [["idade", "Mais tempo (lead time ou idade)"], ["etapa", "Mais tempo na etapa atual"], ["abertura", "Abertura mais recente"]].map(function (o) { return '<option value="' + o[0] + '"' + (S.ordem === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("");
    var ctrl = '<div class="va-noprint" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0">' +
      '<form data-acao="busca" style="display:flex;gap:6px"><input class="va-in" name="q" value="' + esc(S.busca) + '" placeholder="Nº, etapa, solicitante ou analista" aria-label="Buscar solicitação"><button class="va-btn mini" type="submit">Buscar</button></form>' +
      '<select data-acao="ordem" aria-label="Ordenar" style="height:34px;min-width:0">' + opc + "</select>" +
      (S.tabEtapa ? '<button class="va-btn mini on" data-acao="limpar-etapa-tab">Etapa: ' + esc(S.tabEtapa) + " ✕</button>" : "") +
      (S.busca ? '<button class="va-btn mini" data-acao="limpar-busca">Limpar busca</button>' : "") +
      (S.atrasoDe ? '<button class="va-btn mini on" data-acao="limpar-atrasos">Concluídas após o prazo por ' + esc(S.atrasoDe) + " ✕</button>" : "") + "</div>" +
      (S.atrasoDe ? '<div class="va-sub" style="margin-bottom:6px">Abra o "Histórico" de cada solicitação: compare quando a etapa ficou disponível, o prazo e quem concluiu. Se o prazo venceu antes de a tarefa chegar a ' + esc(S.atrasoDe) + ", o atraso não é dessa pessoa.</div>" : "");
    var tab = rows.length ? '<div style="overflow-x:auto"><table><thead><tr><th>Nº</th><th>Abertura</th><th>Conclusão</th><th>Situação</th><th>Solicitante</th><th>Atendida por</th><th>Etapa atual</th><th>Com quem está</th>' + (S.aval[lista()[S.proc].flowId] ? '<th class="num">Nota</th>' : "") + '<th class="num">Lead time / idade</th><th class="num">Na etapa atual</th><th>Prazo</th><th class="num">Retornos</th><th></th></tr></thead><tbody>' + pag.map(function (r) {
      var aberto = !!S.detalhe[r.id];
      var linha = "<tr><td>" + linkSol(r.s) + "</td><td>" + fmtData(r.inicio) + "</td><td>" + fmtData(r.fim) + "</td><td>" + r.situacao + "</td><td>" + esc(r.solicitante) + '</td><td style="max-width:220px">' + esc(r.analistas.join(", ")) + "</td><td>" + esc(r.etapa) + "</td><td" + (r.resp === "Aguardando o solicitante" ? ' style="color:var(--tx2)"' : "") + ">" + esc(r.resp) + "</td>" + (S.aval[lista()[S.proc].flowId] ? '<td class="num">' + (r.nota == null ? "" : fmtNum(r.nota)) + "</td>" : "") + '<td class="num">' + fmtDur(r.tempo) + '</td><td class="num">' + (r.s.ativo ? fmtDur(r.tempoEtapa) : "–") + "</td><td>" + (r.vencida ? '<span style="color:var(--cr-tx)">Vencida</span>' : r.s.ativo ? "Em dia" : "–") + '</td><td class="num">' + (r.retornos || "") + '</td><td class="num"><button class="va-btn mini" data-detalhe="' + esc(r.id) + '" aria-expanded="' + aberto + '">' + (aberto ? "Fechar" : "Histórico") + "</button></td></tr>";
      return linha + (aberto ? '<tr><td colspan="15" style="background:var(--bg);padding:10px 12px">' + detalheHtml(r.s) + "</td></tr>" : "");
    }).join("") + "</tbody></table></div>" : '<div class="va-sub" style="padding:8px">Nenhuma solicitação encontrada.</div>';
    var nav = rows.length > porPag ? '<div class="va-noprint" style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:12px"><button class="va-btn mini" data-acao="pag-ant"' + (S.pag ? "" : " disabled") + '>‹ Anterior</button><span>Página ' + (S.pag + 1) + " de " + paginas + " · " + fmtInt(rows.length) + ' solicitações</span><button class="va-btn mini" data-acao="pag-prox"' + (S.pag < paginas - 1 ? "" : " disabled") + ">Próxima ›</button></div>" : '<div class="va-sub" style="margin-top:6px">' + fmtInt(rows.length) + " solicitações</div>";
    return '<section class="va-card" id="va-tabela" style="margin-top:16px"><h2>Solicitações</h2><div class="va-sub">Entradas no período e todas em andamento. O número abre a solicitação no Zeev; "Histórico" mostra cada interação com data e hora. A busca também encontra pelo nome do solicitante ou de quem atendeu. Lista completa no Excel.</div>' + ctrl + tab + nav + "</section>";
  }

  // Linha do tempo da solicitação: cada etapa, quem atendeu e em que papel.
  function fmtSeg(d) { return d ? d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : ""; }
  function fmtDuracao(ms) {
    if (ms == null || isNaN(ms)) return "";
    var sg = Math.round(ms / 1000), d = Math.floor(sg / 86400), h = Math.floor(sg % 86400 / 3600), m = Math.floor(sg % 3600 / 60), x = sg % 60;
    return (d ? d + "d " : "") + (d || h ? h + "h " : "") + (d || h || m ? m + "min " : "") + (d ? "" : x + "s");
  }
  // Histórico da solicitação: uma linha por interação, em ordem de data e hora.
  function detalheHtml(s) {
    var agora = new Date(), ev = [];
    if (s.inicio) ev.push({ q: s.inicio, ord: 0, tipo: "Abertura", etapa: "", quem: s.solicitante || "", det: "Solicitação aberta" });
    s.tarefas.forEach(function (t) {
      if (t.sistema || !t.inicio) return;
      var et = rotuloEtapa(t.etapa), papel = papelTarefa(t);
      var prazo = t.prazo ? "prazo " + fmtSeg(t.prazo) : "sem prazo";
      ev.push({ q: t.inicio, ord: 1, tipo: t.retorno ? "Etapa disponível (retorno)" : "Etapa disponível", etapa: et,
        quem: t.responsaveis && t.responsaveis.length ? (t.responsaveis.length > 3 ? t.responsaveis.length + " responsáveis (fila do grupo)" : t.responsaveis.join(", ")) : (t.fim ? "" : "—"),
        det: prazo + (t.fila ? " · na fila do grupo, ninguém assumiu ainda" : "") });
      if (t.fim) {
        var atrasoMs = t.prazo && t.fim > t.prazo ? t.fim - t.prazo : 0;
        ev.push({ q: t.fim, ord: 3, tipo: "Etapa concluída", etapa: et, quem: (t.executor || "") + (papel && papel !== "Analista" ? " (" + papel.toLowerCase() + ")" : ""),
          det: "ficou " + fmtDuracao(t.fim - t.inicio) + " na etapa" + (t.resultado ? " · resultado: " + t.resultado : ""),
          prazoTxt: t.prazo ? (atrasoMs ? "Fora do prazo (" + fmtDuracao(atrasoMs) + " depois)" : "No prazo") : "", fora: !!atrasoMs });
      } else {
        ev.push({ q: agora, ord: 4, tipo: "Aguardando", etapa: et, quem: t.executor || (t.fila ? "Fila do grupo" : ""), det: "há " + fmtDuracao(agora - t.inicio) + " nesta etapa", prazoTxt: t.prazo ? (agora > t.prazo ? "Vencida há " + fmtDuracao(agora - t.prazo) : "Vence " + fmtSeg(t.prazo)) : "", fora: !!(t.prazo && agora > t.prazo) });
      }
    });
    // Tabela de histórico do formulário: agrupa os campos preenchidos na mesma rodada, data e executor.
    var grupos = {}, ordem = [];
    (s.hist || []).forEach(function (h) {
      var k = [h.rodada, h.data, h.executor, h.etapa].join("|");
      if (!grupos[k]) { grupos[k] = { h: h, campos: [] }; ordem.push(k); }
      grupos[k].campos.push([h.campo, h.valor]);
    });
    ordem.forEach(function (k) {
      var g = grupos[k];
      ev.push({ q: g.h.quando, ord: 2, tipo: "Campos preenchidos", etapa: g.h.etapa ? (g.h.etapa === g.h.etapa.toUpperCase() ? rotuloRaia(g.h.etapa) : rotuloEtapa(g.h.etapa)) : "", quem: g.h.executor || "",
        campos: g.campos, det: "", aprox: true });
    });
    ev.sort(function (a, b) { var ta = a.q ? a.q.getTime() : 0, tb = b.q ? b.q.getTime() : 0; return ta - tb || a.ord - b.ord; });
    var linhas = ev.map(function (e) {
      var camposHtml = e.campos ? '<div style="display:grid;grid-template-columns:minmax(140px,max-content) 1fr;gap:2px 12px">' + e.campos.map(function (c) { return '<span style="color:var(--cz2)">' + esc(String(c[0] || "").replace(/[?:]\s*$/, "")) + "</span><span>" + esc(c[1] || "—") + "</span>"; }).join("") + "</div>" : "";
      var cor = e.tipo === "Etapa concluída" ? "#1e6b34" : e.tipo === "Aguardando" ? "#8a5a00" : e.tipo === "Campos preenchidos" ? "#4a3f75" : e.tipo.indexOf("retorno") > -1 ? "#a8211a" : "#211A38";
      return '<tr><td class="vx-num" style="white-space:nowrap">' + (e.q ? (e.aprox ? fmtDataHora(e.q) + '<span title="A tabela de histórico do formulário grava até os minutos" style="color:var(--cz)"> (min)</span>' : fmtSeg(e.q)) : "—") + '</td><td style="white-space:nowrap;font-weight:600;color:' + cor + '">' + esc(e.tipo) + "</td><td>" + esc(e.etapa) + "</td><td>" + esc(e.quem) + "</td><td>" + esc(e.det) + camposHtml + "</td><td" + (e.fora ? ' style="color:#a8211a;font-weight:600"' : "") + ">" + esc(e.prazoTxt || "") + "</td></tr>";
    }).join("");
    var semHist = !(s.hist && s.hist.length);
    return '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:baseline;margin-bottom:8px"><div class="va-rot" style="font-weight:600;color:var(--nv)">Histórico da solicitação #' + esc(s.id) + " · aberta por " + esc(s.solicitante || "—") + (s.inicio ? " em " + fmtSeg(s.inicio) : "") + "</div>" + (s.link ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener" style="font-size:12px">Abrir na Zeev ↗</a>' : "") + "</div>" +
      '<div style="overflow-x:auto"><table class="vx-tab" style="min-width:980px;background:#fff;border-radius:12px"><thead><tr><th style="width:150px">Data e hora</th><th style="width:170px">Interação</th><th style="width:220px">Etapa</th><th style="width:200px">Quem</th><th>Detalhe</th><th style="width:170px">Prazo</th></tr></thead><tbody>' + linhas + "</tbody></table></div>" +
      '<div class="va-sub" style="margin-top:8px">Datas das tarefas com segundos, vindas da Zeev. "Etapa disponível" é quando a tarefa foi criada para a raia; "Quem" mostra os responsáveis naquele momento. A Zeev não registra quando alguém assume a tarefa da fila ou a recebe por transferência, então esse momento não aparece aqui.' +
      (semHist ? " Este processo não tem a tabela de histórico do formulário (Rodada, Etapa, Data, Executor, Campo, Valor), por isso os campos preenchidos em cada etapa não aparecem." : " \"Campos preenchidos\" vem da tabela de histórico do formulário, que grava até os minutos.") + "</div>";
  }


  function definicoesHtml() {
    return '<details class="va-card va-noprint" style="margin-top:16px"><summary style="cursor:pointer;font-weight:600">Como ler os indicadores</summary><dl style="margin-top:10px">' +
      Object.keys(DEF).map(function (k) { return "<dt>" + esc(DEF[k][0]) + "</dt><dd>" + esc(DEF[k][1]) + " " + esc(DEF[k][2]) + "</dd>"; }).join("") +
      "<dt>Amostra pequena (*)</dt><dd>Menos de " + CFG.minAmostra + " casos na base do número. Use como indicativo, não como conclusão.</dd>" +
      "<dt>Janela consultada</dt><dd>O painel busca solicitações abertas desde " + fmtData(S.janelaDe) + ". Solicitações abertas antes disso e ainda ativas não aparecem em \"Em aberto agora\".</dd>" +
      "</dl></details>";
  }

  // Configuração e diagnóstico: só no modo admin (#analytics=CODIGO&admin).
  function adminHtml() {
    if (!ehAdmin()) return "";
    var proc = lista()[S.proc];
    if (!proc) return "";
    var flow = proc.flowId, auto = modoAutomatico(flow);
    var texto = (camposManuais(flow) || camposDoProcesso(flow).concat(camposNumericos(flow))).map(function (x) { return x.campo + (x.rotulo !== x.campo ? "=" + x.rotulo : ""); }).join(", ");
    var est = "width:100%;margin-top:6px;border-radius:10px;border:1px solid var(--borda2);background:var(--campo);color:var(--tx);padding:8px;font:13px Consolas,monospace";
    var campos = '<form data-acao="campos" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:flex-end"><label style="flex:1 1 420px;font-size:12px;color:var(--tx2)">' + (auto ? "Campos descobertos automaticamente (categorias e números). Para fixar uma lista ou renomear, edite e salve. Deixe vazio e salve para voltar à descoberta automática. " : "Lista configurada. Deixe vazio e salve para usar a descoberta automática. ") + 'Nomes técnicos separados por vírgula; use nome=Rótulo. Números (ex.: quantidade, nota) são somados e tirados a média; datas e tabelas são ignoradas. Nunca nome, CPF, e-mail, telefone, dados bancários ou de saúde.<textarea name="lista" rows="2" style="' + est + '">' + esc(texto) + '</textarea></label><button class="va-btn" type="submit">Salvar e atualizar</button></form>';
    var sla = '<form data-acao="sla" style="display:flex;gap:8px;align-items:flex-end;margin-top:12px"><label style="font-size:12px;color:var(--tx2)">SLA do processo (dias corridos, da abertura à conclusão). Vazio = usar o prazo das tarefas. Fica salvo só neste navegador; para valer para todos, copie para CFG.slaPorProcesso.<input class="va-in" name="sla" inputmode="decimal" value="' + (slaDias() || "") + '" style="display:block;margin-top:6px;width:120px"></label><button class="va-btn" type="submit">Salvar</button></form>';
    var nomesEt = Object.keys(S.papel || {});
    var etsol = nomesEt.length ? '<form data-acao="etsol" style="margin-top:12px;font-size:12px;color:var(--tx2)"><div>Etapas do solicitante (' + (S.etSol ? "lista definida manualmente" : "detecção automática: nome da etapa ou executada pelo solicitante") + '). Fica salvo neste navegador; para valer para todos, copie para CFG.etapasSolicitante.</div><div style="display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0">' +
      nomesEt.map(function (n) { return '<label style="display:flex;gap:6px;align-items:center;color:var(--tx)"><input type="checkbox" name="et" value="' + esc(n) + '"' + (ehSol(n) ? " checked" : "") + ">" + esc(n) + "</label>"; }).join("") +
      '</div><button class="va-btn mini" type="submit">Salvar etapas</button> <button class="va-btn mini" type="button" data-acao="etsol-auto">Voltar ao automático</button></form>' : "";
    var diag = CFG.diagnostico && S.diag ? '<details style="margin-top:12px"><summary style="cursor:pointer;font-size:12px">Diagnóstico da API (só nomes de campos, sem valores)</summary><div class="va-diag">' + esc(JSON.stringify(S.diag, null, 2)) + "</div></details>" : "";
    return '<details class="va-card va-noprint" style="margin-top:16px"><summary style="cursor:pointer;font-weight:600">Administração do painel</summary>' + campos + sla + etsol + diag + "</details>";
  }

  function aplicarPeriodo() {
    S.pag = 0;
    if (!S.janelaDe || inicioNecessario() < S.janelaDe) carregar(true); else desenhar();
  }
  function dataInput(d) { var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); }
  function filtrosHtml(chips) {
    var cs = lista()[S.proc] ? camposDoProcesso(lista()[S.proc].flowId) : [];
    var est = "height:38px;padding:0 10px;border-radius:10px;border:1px solid var(--borda2);background:var(--campo);color:var(--tx);font:600 13px Inter,Segoe UI,sans-serif";
    var datas = (S.datasAbertas || S.periodo === "custom") ? '<form data-acao="datas" style="display:flex;gap:6px;align-items:flex-end;flex-wrap:wrap"><label class="va-sub" style="display:flex;flex-direction:column;gap:4px;font-size:11px">De<input type="date" name="de" value="' + dataInput(S.de) + '" style="' + est + '"></label><label class="va-sub" style="display:flex;flex-direction:column;gap:4px;font-size:11px">Até<input type="date" name="ate" value="' + dataInput(S.ate) + '" style="' + est + '"></label><button class="va-btn" type="submit" style="height:38px">Aplicar</button></form>' : "";
    var usados = S.linhas.filter(Boolean);
    var selects = S.sol.length && cs.length ? S.linhas.map(function (campo, i) {
      var opcCampos = '<option value="">Escolha o campo</option>' + cs.filter(function (c) { return c.campo === campo || usados.indexOf(c.campo) < 0; }).map(function (c) {
        return '<option value="' + esc(c.campo) + '"' + (c.campo === campo ? " selected" : "") + ">" + esc(c.rotulo) + "</option>";
      }).join("");
      var atual = campo ? S.filtros[campo] || "" : "";
      var vals = campo ? valoresDoCampo(campo) : [];
      if (atual && !vals.some(function (v) { return v.valor === atual; })) vals.unshift({ valor: atual, q: 0 });
      var selValor = '<select data-linha-valor="' + i + '" aria-label="Valor do campo ' + (i + 1) + '"' + (campo ? "" : " disabled") + ' style="' + est + ";min-width:170px;max-width:240px" + (atual ? ";border-color:var(--acc-txt);background:var(--acc-bg)" : "") + '"><option value="">Todos</option>' + vals.map(function (v) { return '<option value="' + esc(v.valor) + '"' + (v.valor === atual ? " selected" : "") + ">" + esc(v.valor) + " (" + v.q + ")</option>"; }).join("") + "</select>";
      return '<div style="display:flex;flex-direction:column;gap:4px"><span class="va-sub" style="font-size:11px">Campo ' + (i + 1) + '</span><div style="display:flex;gap:6px"><select data-linha-campo="' + i + '" aria-label="Campo ' + (i + 1) + '" style="' + est + ';min-width:160px;max-width:220px">' + opcCampos + "</select>" + selValor +
        (S.linhas.length > 1 ? '<button class="va-btn" data-acao="remover-linha" data-i="' + i + '" aria-label="Remover campo ' + (i + 1) + '" style="height:38px;padding:0 10px">✕</button>' : "") + "</div></div>";
    }).join("") + (S.linhas.length < 4 && usados.length < cs.length ? '<button class="va-btn" data-acao="adicionar-linha" style="height:38px">+ Campo</button>' : "") : "";
    return '<section class="va-card va-noprint" style="margin-bottom:14px;padding:12px 15px"><div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end">' +
      (chips ? '<div style="display:flex;flex-direction:column;gap:4px"><span class="va-sub" style="font-size:11px">Período</span><div role="group" aria-label="Período" style="display:flex;gap:6px;flex-wrap:wrap">' + chips + "</div></div>" : '<span class="vx-ey" style="align-self:center">Filtrar por campo</span>') + datas + selects +
      (temFiltros() ? '<button class="va-btn" data-acao="limpar-filtro" style="height:38px">Limpar filtros</button>' : "") + "</div></section>";
  }
  function toastHtml() { return S.toast ? '<div class="va-toast" role="status">' + esc(S.toast) + "</div>" : ""; }

  // ======================= EVENTOS =======================
  function ligar() {
    raiz.addEventListener("click", function (ev) {
      // Fecha o seletor de processo ao clicar fora dele.
      if (S.procAberto && !ev.target.closest(".vx-proc")) { S.procAberto = false; desenhar(); }
      var cel = ev.target.closest("td[data-ex-seg]");
      if (cel) { aplicarSeg(cel.dataset.exSeg, cel.dataset.exSegb); return; }
      var b = ev.target.closest("button");
      if (!b) return;
      if (b.dataset.procI !== undefined) { S.proc = +b.dataset.procI; S.semProc = false; S.procAberto = false; S.procBusca = ""; S.exA = S.exB = null; marcarEndereco(lista()[S.proc].flowId); carregar(); return; }
      if (b.dataset.exA !== undefined) { S.exA = b.dataset.exA; if (S.exB === S.exA) S.exB = null; desenhar(); return; }
      if (b.dataset.exB !== undefined) { S.exB = b.dataset.exB; desenhar(); return; }
      if (b.dataset.exMed) { S.exMed = b.dataset.exMed; desenhar(); return; }
      if (b.dataset.exVis) { S.exVis = b.dataset.exVis; desenhar(); return; }
      if (b.dataset.exSeg !== undefined) { aplicarSeg(b.dataset.exSeg, b.dataset.exSegb); return; }
      if (b.dataset.exSalva !== undefined) { var q = salvasEx()[+b.dataset.exSalva]; if (q) { S.exA = q.a; S.exB = q.b; S.exMed = q.med; S.exVis = q.vis; desenhar(); } return; }
      if (b.dataset.exDel !== undefined) { var lq = salvasEx(); lq.splice(+b.dataset.exDel, 1); guardarSalvasEx(lq); desenhar(); return; }
      if (b.dataset.periodo) { definirDias(+b.dataset.periodo); S.datasAbertas = false; S.etapaSel = null; if (S.semProc) desenhar(); else aplicarPeriodo(); return; }
      if (b.dataset.modo) { S.modo = b.dataset.modo; desenhar(); return; }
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
        S.etapaSel = null; S.pag = 0; desenhar(); return;
      }
      if (b.dataset.etapa) { S.etapaSel = b.dataset.etapa; desenhar(); return; }
      if (b.dataset.nota !== undefined) { var nv = +b.dataset.nota; S.filtroNota = S.filtroNota === nv ? null : nv; S.etapaSel = null; S.pag = 0; desenhar(); return; }
      if (b.dataset.detalhe !== undefined) { var k = b.dataset.detalhe; if (S.detalhe[k]) delete S.detalhe[k]; else S.detalhe[k] = 1; desenhar(); return; }
      var a = b.dataset.acao;
      if (a === "proc-menu") { S.procAberto = !S.procAberto; S.procBusca = ""; desenhar(); return; }
      if (a === "ex-exportar") { exportarConsulta(); return; }
      if (a === "ex-salvar") {
        var lst = salvasEx(), nm = (MEDIDAS.find(function (m) { return m[0] === S.exMed; }) || ["", "Quantidade"])[1] + " por " + rotuloCampo(S.exA).toLowerCase() + (S.exB ? " e " + rotuloCampo(S.exB).toLowerCase() : "");
        if (!lst.some(function (x) { return x.nome === nm && x.vis === S.exVis; })) { lst.push({ nome: nm, a: S.exA, b: S.exB, med: S.exMed, vis: S.exVis }); guardarSalvasEx(lst.slice(-8)); }
        avisar("Consulta salva neste navegador."); return;
      }
      if (a === "fechar") fechar();
      else if (a === "voltar") voltar();
      else if (a === "excel") exportarExcel();
      else if (a === "pdf") exportarRelatorio();
      else if (a === "excel-analitico") exportarAnalitico();
      else if (a === "recarregar") carregar(true);
      else if (a === "limpar-filtro") { S.filtros = {}; S.filtroNota = null; S.linhas = [""]; S.etapaSel = null; S.pag = 0; desenhar(); }
      else if (a === "adicionar-linha") { S.linhas.push(""); desenhar(); }
      else if (a === "remover-linha") { var rm = S.linhas.splice(+b.dataset.i, 1)[0]; if (rm) delete S.filtros[rm]; if (!S.linhas.length) S.linhas = [""]; S.etapaSel = null; S.pag = 0; desenhar(); }
      else if (a === "personalizado") { S.datasAbertas = !S.datasAbertas; desenhar(); }
      else if (a === "etsol-auto") { try { localStorage.removeItem(CHAVE + ":etsol:" + lista()[S.proc].flowId); } catch (e) {} S.etSol = null; avisar("Etapas do solicitante: detecção automática."); }
      else if (a === "ins-todos") { S.insTodos = !S.insTodos; desenhar(); }
      else if (a === "ver-etapa") { S.tabEtapa = b.dataset.nome || S.etapaSel; S.pag = 0; S.ordem = "etapa"; desenhar(); var t = raiz.querySelector("#va-tabela"); if (t) t.scrollIntoView({ behavior: "smooth" }); }
      else if (a === "limpar-etapa-tab") { S.tabEtapa = null; S.pag = 0; desenhar(); }
      else if (a === "limpar-busca") { S.busca = ""; S.pag = 0; desenhar(); }
      else if (a === "ver-atrasos") { S.atrasoDe = b.dataset.nome; S.pag = 0; S.ordem = "abertura"; desenhar(); var tb = raiz.querySelector("#va-tabela"); if (tb) tb.scrollIntoView({ behavior: "smooth" }); }
      else if (a === "limpar-atrasos") { S.atrasoDe = null; S.pag = 0; desenhar(); }
      else if (a === "pag-ant") { S.pag = Math.max(0, S.pag - 1); desenhar(); }
      else if (a === "pag-prox") { S.pag++; desenhar(); }
    });
    raiz.addEventListener("input", function (ev) {
      if (ev.target.dataset.acao === "proc-busca2") {
        S.procBusca2 = ev.target.value;
        var q2 = semAcento(S.procBusca2);
        raiz.querySelectorAll(".vx-escolha [data-proc-i]").forEach(function (o) { var p = lista()[+o.dataset.procI]; o.style.display = !q2 || semAcento(p.nome).indexOf(q2) > -1 ? "" : "none"; });
        return;
      }
      if (ev.target.dataset.acao !== "proc-busca") return;
      S.procBusca = ev.target.value;
      var q = semAcento(S.procBusca);
      raiz.querySelectorAll(".vx-menu [data-proc-i]").forEach(function (o) { var p = lista()[+o.dataset.procI]; o.style.display = !q || semAcento(p.nome).indexOf(q) > -1 ? "" : "none"; });
    });
    raiz.addEventListener("change", function (ev) {
      if (ev.target.dataset.exASel) { S.exA = ev.target.value; if (S.exB === S.exA) S.exB = null; desenhar(); return; }
      if (ev.target.dataset.exBSel) { S.exB = ev.target.value; desenhar(); return; }
      if (ev.target.dataset.linhaCampo !== undefined) {
        var i = +ev.target.dataset.linhaCampo, antigo = S.linhas[i];
        if (antigo) delete S.filtros[antigo];
        S.linhas[i] = ev.target.value;
        if (ev.target.value) S.campoAba = ev.target.value;
        S.etapaSel = null; S.pag = 0; desenhar(); return;
      }
      if (ev.target.dataset.linhaValor !== undefined) {
        var c2 = S.linhas[+ev.target.dataset.linhaValor];
        if (c2) { if (ev.target.value) S.filtros[c2] = ev.target.value; else delete S.filtros[c2]; }
        S.etapaSel = null; S.pag = 0; desenhar(); return;
      }
      if (ev.target.dataset.acao === "tema") { try { localStorage.setItem(CHAVE + ":tema", ev.target.value); } catch (e) {} aplicarTema(); return; }
      if (ev.target.dataset.acao === "mes") { if (ev.target.value) { definirMes(ev.target.value); S.datasAbertas = false; S.etapaSel = null; aplicarPeriodo(); } return; }
      if (ev.target.dataset.acao === "ordem") { S.ordem = ev.target.value; S.pag = 0; desenhar(); return; }
      if (ev.target.dataset.acao === "processo") { S.proc = +ev.target.value; marcarEndereco(lista()[S.proc].flowId); carregar(); }
    });
    raiz.addEventListener("submit", function (ev) {
      var acao = ev.target.dataset.acao, f = ev.target.elements;
      if (!acao) return;
      ev.preventDefault();
      if (acao === "codigo") { selecionarCodigo(f.codigo.value); return; }
      if (acao === "busca") { S.busca = f.q.value.trim(); S.pag = 0; desenhar(); return; }
      if (acao === "datas") {
        var d1 = f.de.value, d2 = f.ate.value;
        if (!d1 || !d2) return avisar("Preencha as duas datas.");
        var de = new Date(d1 + "T00:00:00"), ate = new Date(d2 + "T23:59:59");
        if (de > ate) return avisar("A data inicial é depois da final.");
        if (ate - de > CFG.maxDiasPeriodo * DIA) return avisar("O período pode ter no máximo 1 ano.");
        S.periodo = "custom"; S.de = de; S.ate = ate; S.etapaSel = null;
        aplicarPeriodo();
        return;
      }
      if (acao === "etsol") {
        var marcadas = Array.prototype.slice.call(ev.target.querySelectorAll('input[name="et"]:checked')).map(function (x) { return x.value; });
        try { localStorage.setItem(CHAVE + ":etsol:" + lista()[S.proc].flowId, JSON.stringify(marcadas)); } catch (e) {}
        S.etSol = marcadas; avisar("Etapas do solicitante salvas neste navegador."); return;
      }
      if (acao === "sla") {
        var v = parseFloat(String(f.sla.value).replace(",", ".")), flow = lista()[S.proc].flowId;
        try { if (v > 0) localStorage.setItem(CHAVE + ":sla:" + flow, String(v)); else localStorage.removeItem(CHAVE + ":sla:" + flow); } catch (e) {}
        avisar(v > 0 ? "SLA de " + v + " dias salvo neste navegador." : "SLA removido: usando o prazo das tarefas.");
        return;
      }
      if (acao === "campos") {
        var txt = f.lista.value, fl = lista()[S.proc].flowId;
        var novos = txt.split(/[,;\n]/).map(function (x) { return x.trim().replace(/^inp/, ""); }).filter(Boolean).map(function (x) {
          var p = x.split("="); return { campo: p[0].trim(), rotulo: (p[1] || p[0]).trim() };
        });
        try {
          if (novos.length) localStorage.setItem(CHAVE + ":campos:" + fl, JSON.stringify(novos));
          else { localStorage.removeItem(CHAVE + ":campos:" + fl); localStorage.removeItem(CHAVE + ":auto:" + fl); delete S.descobertos[fl]; }
        } catch (e) {}
        delete S.camposAuto[fl]; delete S.camposNum[fl];
        S.campoAba = null; S.filtros = {}; S.linhas = [""];
        carregar();
      }
    });
    raiz.addEventListener("pointermove", function (ev) {
      var p = ev.target.closest && ev.target.closest("[data-palco]");
      if (!p) return;
      var r = p.getBoundingClientRect(), c = p.querySelector(".va-cena");
      if (c) c.style.transform = "rotateX(" + (-((ev.clientY - r.top) / r.height - 0.5) * 10) + "deg) rotateY(" + (((ev.clientX - r.left) / r.width - 0.5) * 14) + "deg)";
    });
    document.addEventListener("keydown", function (ev) { if (ev.key !== "Escape" || !raiz || raiz.style.display === "none") return; if (S.procAberto) { S.procAberto = false; desenhar(); return; } fechar(); });
  }

  // Clique numa barra ou célula do "Explorar campos": filtra o painel inteiro por essa combinação.
  function aplicarSeg(a, b) {
    function por(campo, v) {
      if (!campo || v == null || v === "Total" || v === "Outros") return;
      S.filtros[campo] = v;
      if (S.linhas.indexOf(campo) < 0) { var vz = S.linhas.indexOf(""); if (vz > -1) S.linhas[vz] = campo; else S.linhas.push(campo); }
    }
    por(S.exA, a); por(S.exB, b);
    S.etapaSel = null; S.pag = 0; desenhar();
    avisar("Painel filtrado. Use \"Limpar filtros\" para voltar.");
  }
  function abrir() {
    estilos();
    estilosV13();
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
    if (!S.consultadoEm && !S.carregando) {
      if (S.semProc) {
        // Sem código no endereço: primeiro a pessoa escolhe o processo. Nada é carregado antes.
        if (S.procsOk == null && !S.carregandoProcs) { S.carregandoProcs = true; desenhar(); carregarProcessos().then(function () { S.carregandoProcs = false; S.focoBusca2 = true; desenhar(); }); }
        else desenhar();
      }
      else if (S.procsOk == null) { S.carregando = true; desenhar(); carregarProcessos().then(function () { S.carregando = false; carregar(); }); }
      else carregar();
    } else desenhar();
  }
  function fechar() {
    if (raiz) raiz.style.display = "none";
    document.documentElement.style.overflow = "";
    if (location.hash.indexOf(CFG.gatilho) === 0) history.replaceState(null, "", location.pathname + location.search);
  }
  // Volta para a tela anterior do navegador; sem histórico (aba nova), só fecha o painel.
  function voltar() {
    var antes = location.href;
    if (history.length > 1) {
      history.back();
      setTimeout(function () { if (location.href === antes) fechar(); }, 500);
    } else fechar();
  }
  function verificar() {
    var h = location.hash;
    if (h.indexOf(CFG.gatilho) !== 0) {
      // saiu do #analytics na mesma página (ex.: "Voltar" do navegador): esconde o painel
      if (raiz && raiz.style.display !== "none") { raiz.style.display = "none"; document.documentElement.style.overflow = ""; S.procAberto = false; }
      return;
    }
    var cod = parseInt(h.slice(CFG.gatilho.length + 1), 10);
    if (cod) {
      S.codigoPedido = cod;
      var i = indiceDoFluxo(cod);
      if (i < 0) { if (S.procs && S.procs.length) S.procs.push({ flowId: cod, flowIds: [cod], nome: "Processo " + cod }); else { var sv = salvos(); sv.push({ flowId: cod, nome: "Processo " + cod }); guardar(sv); } i = indiceDoFluxo(cod); }
      if (i !== S.proc || !S.consultadoEm) { S.proc = i; S.consultadoEm = null; }
      S.semProc = false;
    } else if (!S.consultadoEm) S.semProc = true;
    abrir();
  }
  window.addEventListener("hashchange", verificar);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", verificar); else verificar();

  // Para testes no console: window.VitruAnalytics.cfg.processos = [...]; window.VitruAnalytics.abrir();
  window.VitruAnalytics = { cfg: CFG, campos: CAMPOS, abrir: abrir, fechar: fechar, recarregar: carregar, calcular: calcular, linhasExport: linhasExport, htmlRelatorio: htmlRelatorio, linhasAnaliticas: linhasAnaliticas };
})();
