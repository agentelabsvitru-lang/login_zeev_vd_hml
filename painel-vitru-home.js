// Painel Vitru na tela "Iniciar aplicativos" do Zeev (v2.6 - coluna Ação com Atender; solicitações, pendências, detalhe e entrada pela tela inicial)
// Carregar em Configurar > Personalização > Código customizado:
// <script src="https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/painel-vitru-home.js?v=14" defer></script>
// Não carregar junto com tela-inicial-v2.js, tela-inicial-amigavel.js ou painel-tela-inicial.js:
// eles reescrevem a mesma tela.
// Depois do login, leva para a tela inicial (/my/services) em vez da página padrão do Zeev
// (/my/tasks ou /report/my). Só age logo após o login e nunca quando o login veio de um link
// específico (ex.: e-mail de tarefa, que traz inpRedirectURL para outra página).
(function () {
    try {
        var CHAVE = "vitru-home:ir-inicio", JANELA_MS = 15 * 60 * 1000;
        var p = location.pathname;
        if (/^\/login/i.test(p)) {
            var r = decodeURIComponent(new URLSearchParams(location.search).get("inpRedirectURL") || "");
            if (!r || /^\/?(my\/tasks|report\/my|my\/services)?\/?$/i.test(r)) {
                sessionStorage.setItem(CHAVE, String(Date.now()));
            } else {
                sessionStorage.removeItem(CHAVE);
            }
            return;
        }
        var marcado = Number(sessionStorage.getItem(CHAVE) || 0);
        if (marcado) {
            sessionStorage.removeItem(CHAVE);
            if (Date.now() - marcado < JANELA_MS && /^\/(my\/tasks|report\/my)\/?$/i.test(p)) {
                location.replace("/my/services");
            }
        }
    } catch (e) { /* sem sessionStorage: segue o padrão do Zeev */ }
})();

(function () {
    "use strict";

    if (!/^\/my\/services/i.test(location.pathname)) {
        return;
    }
    if (window.__vitruHomeV2) {
        return;
    }
    window.__vitruHomeV2 = true;

    var CFG = {
        id: "vitru-home",
        asterisco: "https://agentelabsvitru-lang.github.io/login_zeev_vd_hml/vitru-asterisco.png",
        maxPaginas: 10,
        porPagina: 100,
        cacheMs: 2 * 60 * 1000,   // evita refazer as chamadas a cada volta para a home
        linhasTabela: 8,
        itensPendencias: 3,
        itensRapidos: 5,
        diasMaisUsados: 90,
        larguraTotal: true,       // libera a coluna estreita em que o Zeev centraliza a lista
        rapidosFixos: ["Solicitação de Benefícios"]  // sempre no topo de "Abrir rapidamente"
    };
    var DIA = 86400000;
    var estado = { periodo: 30, app: "todos", soAtraso: false, aba: "todas" };
    var dados = null;
    var painel = null;
    var nomeUsuario = "";

    // ---------- Dados ----------

    function buscar(url) {
        return fetch(url, { credentials: "include", headers: { accept: "application/json" } })
            .then(function (r) {
                if (!r.ok) {
                    throw new Error("HTTP " + r.status + " em " + url);
                }
                return r.json();
            });
    }

    function buscarTudo(base) {
        var todos = [];
        function pagina(n) {
            var sep = base.indexOf("?") >= 0 ? "&" : "?";
            return buscar(base + sep + "pageNumber=" + n + "&recordsPerPage=" + CFG.porPagina).then(function (lista) {
                if (!Array.isArray(lista) || !lista.length) {
                    return todos;
                }
                todos = todos.concat(lista);
                if (lista.length < CFG.porPagina) {
                    return todos;
                }
                if (n >= CFG.maxPaginas) {
                    console.warn("[vitru-home] " + base + " passou de " + todos.length + " registros; números podem estar incompletos");
                    return todos;
                }
                return pagina(n + 1);
            });
        }
        return pagina(1);
    }

    function carregar() {
        var chave = CFG.id + ":dados:v4";
        try {
            var c = JSON.parse(sessionStorage.getItem(chave) || "null");
            if (c && Date.now() - c.em < CFG.cacheMs) {
                return Promise.resolve(c);
            }
        } catch (e) { /* sem cache */ }
        return Promise.all([buscarTudo("/api/2/assignments"), buscarTudo("/api/2/instances?showPendingInstanceTasks=true")]).then(function (r) {
            var d = { em: Date.now(), tarefas: r[0], minhas: r[1] };
            try {
                sessionStorage.setItem(chave, JSON.stringify(d));
            } catch (e) { /* cota cheia: segue sem cache */ }
            return d;
        });
    }

    // ---------- Utilitários ----------

    function esc(t) {
        return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function tempo(iso) {
        return iso ? new Date(iso).getTime() : NaN;
    }

    function diasDesde(iso) {
        var t = tempo(iso);
        return isNaN(t) ? 0 : Math.max(0, Math.floor((Date.now() - t) / DIA));
    }

    function plural(n, um, varios) {
        return n + " " + (n === 1 ? um : varios);
    }

    function haDias(iso) {
        var d = diasDesde(iso);
        return d === 0 ? "hoje" : "há " + plural(d, "dia", "dias");
    }

    function limparNome(n) {
        return String(n || "").replace(/\s+v\.\s*\d+\s*$/i, "").trim();
    }

    function normalizar(n) {
        return String(n || "").replace(/\s*-?\s*v\.?\s*\d+\s*$/i, "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
    }

    function nomeApp(t) {
        return limparNome(t.requestName || (t.flow && t.flow.name) || "Outros");
    }

    // "Raia - Etapa": devolve as duas partes
    function partesTarefa(nome) {
        var p = String(nome || "").split(" - ");
        var raia = p.length > 1 ? p.slice(0, -1).join(" - ").trim() : "";
        if (raia && raia === raia.toUpperCase()) {
            // "REMUNERAÇÃO E BENEFÍCIOS" -> "Remuneração e Benefícios" (siglas curtas ficam como estão)
            raia = raia.toLowerCase().replace(/[^\s-]+/g, function (w, i) {
                if (i > 0 && /^(e|de|da|do|das|dos|em|a|o)$/.test(w)) {
                    return w;
                }
                return w.length <= 3 && i === 0 && /^(rh|ti|csc)$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1);
            });
        }
        return { etapa: (p[p.length - 1] || "").trim(), raia: raia };
    }

    function textoPrazo(iso) {
        var t = tempo(iso);
        if (isNaN(t)) {
            return "sem prazo";
        }
        var hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        var dia = new Date(t);
        dia.setHours(0, 0, 0, 0);
        var dif = Math.round((dia - hoje) / DIA);
        if (dif < 0) {
            return "venceu há " + plural(-dif, "dia", "dias");
        }
        if (dif === 0) {
            return "vence hoje";
        }
        if (dif === 1) {
            return "vence amanhã";
        }
        return "vence em " + dif + " dias";
    }

    // ---------- Catálogo do Zeev (links) ----------

    // Procura no catálogo um link cujo texto comece pelo nome do serviço
    function linkCatalogo(nome) {
        var alvo = normalizar(nome);
        var raiz = document.getElementById("crudList") || document;
        var achado = Array.prototype.find.call(raiz.querySelectorAll("a[href]"), function (a) {
            if (painel && painel.contains(a)) {
                return false;
            }
            var href = a.getAttribute("href") || "";
            return href && href !== "#" && normalizar(a.textContent).indexOf(alvo) === 0;
        });
        return achado ? achado.getAttribute("href") : null;
    }

    function maisUsados(minhas) {
        function contar(desde) {
            var cont = {};
            minhas.forEach(function (i) {
                if (!desde || tempo(i.startDateTime) >= desde) {
                    var n = limparNome(i.requestName);
                    if (n) {
                        cont[n] = (cont[n] || 0) + 1;
                    }
                }
            });
            return cont;
        }
        var cont = contar(Date.now() - CFG.diasMaisUsados * DIA);
        if (!Object.keys(cont).length) {
            cont = contar(null);
        }
        var fixos = CFG.rapidosFixos || [];
        var usados = Object.keys(cont).sort(function (a, b) { return cont[b] - cont[a] || a.localeCompare(b); })
            .filter(function (n) { return !fixos.some(function (f) { return normalizar(f) === normalizar(n); }); });
        return fixos.concat(usados)
            .slice(0, CFG.itensRapidos)
            .map(function (n) { return { nome: n, href: linkCatalogo(n) }; });
    }

    // Sem link no catálogo: usa a busca do próprio Zeev
    function buscarNoCatalogo(nome) {
        var campo = Array.prototype.find.call(document.querySelectorAll("input[type=search], input[type=text]"), function (e) {
            return !painel.contains(e) && /buscar|pesquis|search/i.test((e.placeholder || "") + (e.name || "") + (e.id || ""));
        });
        var alvo = campo || painel.nextElementSibling;
        if (campo) {
            campo.value = nome;
            ["input", "keyup", "change"].forEach(function (t) {
                campo.dispatchEvent(new Event(t, { bubbles: true }));
            });
        }
        // Abre direto o formulário: acha o card do serviço e aciona o botão "Solicitar"
        setTimeout(function () {
            var alvoNome = normalizar(nome);
            var card = Array.prototype.find.call(document.querySelectorAll(".app-card"), function (c) {
                var t = c.querySelector(".card-title");
                return t && normalizar(t.textContent) === alvoNome;
            });
            var botao = card && Array.prototype.find.call(card.querySelectorAll("button, a"), function (b) {
                return /solicitar/i.test(b.textContent || "");
            });
            if (botao) {
                botao.click();
            } else if (alvo) {
                alvo.scrollIntoView({ behavior: "smooth", block: "center" });
                if (campo) {
                    campo.focus();
                }
            }
        }, 700);
    }

    // ---------- Cálculo ----------

    function calcular() {
        var todas = dados.tarefas || [];
        var minhas = (dados.minhas || []).filter(function (i) { return !i.simulation; });
        var ativas = minhas.filter(function (i) { return i.active; });

        var idsAtivas = {};
        ativas.forEach(function (i) { idsAtivas[i.id] = true; });

        var instComigo = {};
        todas.forEach(function (t) {
            if (!t.instance) {
                return;
            }
            [t.instance.id, t.instance.masterInstanceId].forEach(function (id) {
                // Guarda a tarefa (a atrasada tem preferência) para o botão "Atender"
                if (id && idsAtivas[id] && (!instComigo[id] || (t.late && !instComigo[id].late))) {
                    instComigo[id] = t;
                }
            });
        });
        var nComigo = Object.keys(instComigo).length;
        var aguardando = ativas.filter(function (i) { return !instComigo[i.id]; }).length;

        var limite = Date.now() - estado.periodo * DIA;
        var concluidas = minhas.filter(function (i) {
            return !i.active && i.flowResult !== "cancel" && tempo(i.endDateTime) >= limite;
        }).length;

        var filtraApp = function (nome) { return estado.app === "todos" || nome === estado.app; };
        var doApp = todas.filter(function (t) { return filtraApp(nomeApp(t)); });
        var atrasadas = doApp.filter(function (t) { return t.late; });
        var visiveis = estado.soAtraso ? atrasadas : doApp;

        // Tarefas por aplicativo
        var porApp = {};
        visiveis.forEach(function (t) {
            var n = nomeApp(t);
            porApp[n] = porApp[n] || { nome: n, ok: 0, atraso: 0 };
            porApp[n][t.late ? "atraso" : "ok"]++;
        });
        var apps = Object.keys(porApp).map(function (k) {
            var a = porApp[k];
            a.total = a.ok + a.atraso;
            return a;
        }).sort(function (a, b) { return b.total - a.total || b.atraso - a.atraso; });

        // Pendências: atrasadas mais vencidas primeiro, depois as que vencem antes
        var pendencias = visiveis.slice().sort(function (a, b) {
            if (!!a.late !== !!b.late) {
                return a.late ? -1 : 1;
            }
            var ea = tempo(a.expirationDateTime), eb = tempo(b.expirationDateTime);
            ea = isNaN(ea) ? Infinity : ea;
            eb = isNaN(eb) ? Infinity : eb;
            return ea - eb || tempo(a.startDateTime) - tempo(b.startDateTime);
        }).slice(0, CFG.itensPendencias);

        // Solicitações recentes
        var linhas = minhas.filter(function (i) { return filtraApp(limparNome(i.requestName)); })
            .map(function (i) {
                var st;
                if (!i.active) {
                    st = i.flowResult === "cancel" ? "cancelada" : "concluida";
                } else if (instComigo[i.id]) {
                    st = "comigo";
                } else if ((i.instanceTasks || []).some(function (x) { return x.active && x.onTime === false; })) {
                    st = "atrasada";
                } else {
                    st = "aguardando";
                }
                return { i: i, st: st, tarefa: st === "comigo" ? instComigo[i.id] : null };
            })
            .sort(function (a, b) { return tempo(b.i.startDateTime) - tempo(a.i.startDateTime); });

        var grupo = { todas: null, comigo: ["comigo"], aguardando: ["aguardando", "atrasada"], concluidas: ["concluida", "cancelada"] };
        var contAbas = {};
        Object.keys(grupo).forEach(function (k) {
            contAbas[k] = grupo[k] ? linhas.filter(function (l) { return grupo[k].indexOf(l.st) >= 0; }).length : linhas.length;
        });
        var linhasAba = (grupo[estado.aba] ? linhas.filter(function (l) { return grupo[estado.aba].indexOf(l.st) >= 0; }) : linhas)
            .slice(0, CFG.linhasTabela);

        var nomesApps = {};
        todas.forEach(function (t) { nomesApps[nomeApp(t)] = true; });

        return {
            total: doApp.length,
            atrasadas: atrasadas.length,
            nComigo: nComigo,
            aguardando: aguardando,
            concluidas: concluidas,
            apps: apps,
            pendencias: pendencias,
            linhas: linhasAba,
            contAbas: contAbas,
            rapidos: maisUsados(minhas),
            opcoesApp: Object.keys(nomesApps).sort()
        };
    }

    // ---------- HTML ----------

    function htmlCabecalho(c) {
        var data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
        var resumo = c.atrasadas
            ? "Você tem <strong>" + plural(c.atrasadas, "tarefa em atraso", "tarefas em atraso") + "</strong>. Comece pelas mais antigas."
            : "Nenhuma tarefa em atraso.";
        var chips = [7, 30, 90].map(function (p) {
            return '<button type="button" class="vh-chip" data-periodo="' + p + '" aria-pressed="' + (estado.periodo === p) + '">' + p + " dias</button>";
        }).join("");
        var opcoes = '<option value="todos">Todos</option>' + c.opcoesApp.map(function (n) {
            return '<option value="' + esc(n) + '"' + (estado.app === n ? " selected" : "") + ">" + esc(n) + "</option>";
        }).join("");
        var noPrazo = c.total - c.atrasadas;

        return '<section class="vh-hero">' +
            '<img class="vh-ast vh-ast-g" src="' + CFG.asterisco + '" alt="" aria-hidden="true">' +
            '<img class="vh-ast vh-ast-p" src="' + CFG.asterisco + '" alt="" aria-hidden="true">' +
            '<div class="vh-topo">' +
                "<div>" +
                    '<p class="vh-data">' + esc(data) + "</p>" +
                    '<h2 class="vh-ola">Olá' + (nomeUsuario ? ", " + esc(nomeUsuario) : "") + "</h2>" +
                    '<p class="vh-resumo">' + resumo + "</p>" +
                "</div>" +
                '<div class="vh-filtros">' +
                    '<span class="vh-rot">Período</span>' + chips +
                    '<label class="vh-rot" for="vh-app">Aplicativo</label>' +
                    '<select id="vh-app" class="vh-select">' + opcoes + "</select>" +
                    '<button type="button" class="vh-chip" data-atraso="1" aria-pressed="' + estado.soAtraso + '">Só em atraso</button>' +
                "</div>" +
            "</div>" +
            '<div class="vh-cards">' +
                '<a class="vh-card vh-card-dest" href="/my/tasks">' +
                    '<span class="vh-c-rot">Tarefas pendentes comigo</span>' +
                    '<span class="vh-c-linha"><span class="vh-c-num">' + c.total + "</span>" +
                    (c.atrasadas ? '<span class="vh-c-alerta">' + c.atrasadas + " em atraso</span>" : "") + "</span>" +
                    '<span class="vh-c-barra" aria-hidden="true"><i style="flex:' + noPrazo + '"></i><b style="flex:' + c.atrasadas + '"></b></span>' +
                    '<span class="vh-c-sub">Abrir minhas tarefas →</span>' +
                "</a>" +
                '<a class="vh-card" href="/my/tasks">' +
                    '<span class="vh-c-rot">Abri e preciso responder</span>' +
                    '<span class="vh-c-num">' + c.nComigo + "</span>" +
                    '<span class="vh-c-sub">Solicitações suas paradas com você</span>' +
                "</a>" +
                '<a class="vh-card" href="/report/my">' +
                    '<span class="vh-c-rot">Aguardando outras pessoas</span>' +
                    '<span class="vh-c-num">' + c.aguardando + "</span>" +
                    '<span class="vh-c-sub">Solicitações suas em andamento</span>' +
                "</a>" +
                '<a class="vh-card" href="/report/my">' +
                    '<span class="vh-c-rot">Concluídas em ' + estado.periodo + " dias</span>" +
                    '<span class="vh-c-num">' + c.concluidas + "</span>" +
                    '<span class="vh-c-sub">Solicitações que você abriu</span>' +
                "</a>" +
            "</div>" +
        "</section>";
    }

    var STATUS = {
        comigo: ["Com você", "vh-st-comigo"],
        aguardando: ["Aguardando", "vh-st-aguardando"],
        atrasada: ["Prazo vencido", "vh-st-atrasada"],
        concluida: ["Concluída", "vh-st-concluida"],
        cancelada: ["Cancelada", "vh-st-cancelada"]
    };

    function htmlSolicitacoes(c) {
        var abas = [["todas", "Todas"], ["comigo", "Com você"], ["aguardando", "Aguardando"], ["concluidas", "Concluídas"]].map(function (a) {
            return '<button type="button" role="tab" class="vh-aba" data-aba="' + a[0] + '" aria-selected="' + (estado.aba === a[0]) + '">' +
                a[1] + " <span>" + c.contAbas[a[0]] + "</span></button>";
        }).join("");

        var linhas = c.linhas.map(function (l) {
            var i = l.i;
            var link = esc(i.reportLink || "/report/my");
            var atual = (i.instanceTasks || []).filter(function (x) { return x.active; })[0];
            var etapa, quem;
            if (!i.active) {
                etapa = l.st === "cancelada" ? "Cancelada" : "Finalizada";
                quem = (l.st === "cancelada" ? "Cancelada " : "Concluída ") + haDias(i.endDateTime);
            } else if (atual) {
                var p = partesTarefa(atual.task && atual.task.name);
                etapa = p.etapa || "Em andamento";
                quem = l.st === "comigo" ? "Com você " + haDias(atual.startDateTime)
                    : (p.raia ? "Com " + p.raia + " " : "Nesta etapa ") + haDias(atual.startDateTime);
            } else {
                etapa = "Em andamento";
                quem = "";
            }
            var st = STATUS[l.st];
            return "<tr>" +
                '<td class="vh-t-prot"><a href="' + link + '" data-inst="' + esc(i.id) + '">#' + esc(i.id) + "</a></td>" +
                '<td><a class="vh-t-serv" href="' + link + '" data-inst="' + esc(i.id) + '">' + esc(limparNome(i.requestName)) + "</a>" +
                    '<div class="vh-t-sub">Aberta ' + haDias(i.startDateTime) + "</div></td>" +
                "<td><div>" + esc(etapa) + "</div>" + (quem ? '<div class="vh-t-sub">' + esc(quem) + "</div>" : "") + "</td>" +
                '<td><span class="vh-st ' + st[1] + '">' + st[0] + "</span></td>" +
                '<td class="vh-t-acao">' + (l.tarefa
                    ? '<a class="vh-btn vh-btn-mini" href="' + esc(l.tarefa.taskLink || "/my/tasks") + '">Atender</a>'
                    : '<span class="vh-t-sub">—</span>') + "</td>" +
            "</tr>";
        }).join("");

        return '<section class="vh-box">' +
            '<div class="vh-box-topo"><h3>Minhas solicitações recentes</h3><a class="vh-link" href="/report/my">Ver todas →</a></div>' +
            '<div class="vh-abas" role="tablist" aria-label="Filtrar solicitações">' + abas + "</div>" +
            (linhas
                ? '<div class="vh-tabela-box"><table class="vh-tabela"><thead><tr><th>Protocolo</th><th>Serviço</th><th>Etapa atual</th><th>Status</th><th>Ação</th></tr></thead><tbody>' + linhas + "</tbody></table></div>"
                : '<p class="vh-vazio">Nenhuma solicitação neste filtro.</p>') +
        "</section>";
    }

    function htmlApps(c) {
        var max = c.apps.length ? c.apps[0].total : 1;
        var linhas = c.apps.map(function (a) {
            var w = Math.max(3, Math.round(a.total / max * 100));
            var pOk = Math.round(a.ok / a.total * 100);
            return '<div class="vh-linha">' +
                '<span class="vh-nome" title="' + esc(a.nome) + '">' + esc(a.nome) + "</span>" +
                '<span class="vh-trilha"><span style="width:' + w + "%;background:linear-gradient(90deg,#3b3480 0 " + pOk + "%,#fec53e " + pOk + '% 100%)"></span></span>' +
                '<span class="vh-val">' + a.total + "</span>" +
            "</div>";
        }).join("");
        return '<section class="vh-box">' +
            '<div class="vh-box-topo"><h3>Minhas tarefas por aplicativo</h3>' +
            '<span class="vh-leg"><span><i class="vh-cor-ok"></i>No prazo</span><span><i class="vh-cor-atraso"></i>Em atraso</span></span></div>' +
            (linhas || '<p class="vh-vazio">Nenhuma tarefa para este filtro.</p>') +
        "</section>";
    }

    function htmlPendencias(c) {
        var itens = c.pendencias.map(function (t) {
            var prot = t.instance && t.instance.id ? "#" + t.instance.id : "";
            var etapa = partesTarefa(t.taskName).etapa || "Tarefa";
            return '<div class="vh-pend">' +
                '<div class="vh-pend-tit"><span>' + esc(etapa) + "</span>" + (t.late ? '<span class="vh-badge-atraso">ATRASADA</span>' : "") + "</div>" +
                '<div class="vh-t-sub">' + [prot, nomeApp(t), textoPrazo(t.expirationDateTime)].filter(Boolean).map(esc).join(" · ") + "</div>" +
                '<a class="vh-btn" href="' + esc(t.taskLink || "/my/tasks") + '">Abrir tarefa</a>' +
            "</div>";
        }).join("");
        return '<section class="vh-box vh-box-pend">' +
            '<div class="vh-box-topo"><h3>Pendências para você</h3><span class="vh-contador">' + c.total + "</span></div>" +
            (itens || '<p class="vh-vazio">Nenhuma pendência. Bom trabalho!</p>') +
            (c.total ? '<a class="vh-link vh-rodape" href="/my/tasks">Ver todas as ' + plural(c.total, "tarefa", "tarefas") + " →</a>" : "") +
        "</section>";
    }

    function htmlRapidos(c) {
        var itens = c.rapidos.map(function (x) {
            var miolo = "<span>" + esc(x.nome) + '</span><span aria-hidden="true">→</span>';
            return x.href
                ? '<a class="vh-rapido" href="' + esc(x.href) + '">' + miolo + "</a>"
                : '<button type="button" class="vh-rapido" data-buscar="' + esc(x.nome) + '">' + miolo + "</button>";
        }).join("");
        return '<section class="vh-box vh-box-rapidos">' +
            '<div><h3>Abrir rapidamente</h3><p class="vh-t-sub">Os serviços que você mais abre</p></div>' +
            (itens || '<p class="vh-vazio">Os serviços que você abrir vão aparecer aqui.</p>') +
            '<button type="button" class="vh-link vh-rodape" data-catalogo="1">Ver todos os aplicativos ↓</button>' +
        "</section>";
    }

    // ---------- Detalhe da solicitação (painel lateral) ----------

    var detalhe = null;
    var focoAnterior = null;
    var completos = {};

    function dataHora(iso) {
        var t = tempo(iso);
        if (isNaN(t)) {
            return "—";
        }
        var d = new Date(t);
        return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }

    function diaHora(iso) {
        var t = tempo(iso);
        if (isNaN(t)) {
            return "—";
        }
        var d = new Date(t);
        return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " +
            d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }

    function duracao(ini, fim) {
        var ms = tempo(fim) - tempo(ini);
        if (isNaN(ms) || ms < 0) {
            return "—";
        }
        var min = Math.round(ms / 60000);
        if (min < 60) {
            return plural(Math.max(1, min), "minuto", "minutos");
        }
        var h = Math.round(min / 60);
        if (h < 48) {
            return plural(h, "hora", "horas");
        }
        return plural(Math.round(h / 24), "dia", "dias");
    }

    function maiuscula(t) {
        return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
    }

    function htmlDetalhe(i, carregando) {
        var st;
        if (!i.active) {
            st = i.flowResult === "cancel" ? "cancelada" : "concluida";
        } else {
            var comigo = (dados.tarefas || []).some(function (t) {
                return t.instance && (t.instance.id === i.id || t.instance.masterInstanceId === i.id);
            });
            var atrasada = (i.instanceTasks || []).some(function (x) { return x.active && x.onTime === false; });
            st = comigo ? "comigo" : atrasada ? "atrasada" : "aguardando";
        }
        var tarefas = (i.instanceTasks || []).slice().sort(function (a, b) {
            return tempo(a.startDateTime) - tempo(b.startDateTime);
        });
        var atual = tarefas.filter(function (x) { return x.active; })[0];
        var pAtual = atual ? partesTarefa(atual.task && atual.task.name) : null;

        var resumo, infos;
        if (i.active) {
            resumo = "Aberta " + haDias(i.startDateTime) + (pAtual && pAtual.raia ? " · com " + pAtual.raia : "");
            infos = [
                ["Solicitante", i.requester && i.requester.name],
                ["Aberta em", dataHora(i.startDateTime)],
                ["Etapa atual", pAtual ? pAtual.etapa : "—"],
                ["Prazo da etapa", atual ? maiuscula(textoPrazo(atual.expectedEndDateTime)) : "—"]
            ];
        } else {
            resumo = (st === "cancelada" ? "Cancelada em " : "Finalizada em ") + dataHora(i.endDateTime);
            infos = [
                ["Solicitante", i.requester && i.requester.name],
                ["Aberta em", dataHora(i.startDateTime)],
                [st === "cancelada" ? "Cancelada em" : "Concluída em", dataHora(i.endDateTime)],
                ["Duração", duracao(i.startDateTime, i.endDateTime)]
            ];
        }

        var linhaTempo = tarefas.map(function (x, k) {
            var p = partesTarefa(x.task && x.task.name);
            var ultimo = k === tarefas.length - 1;
            var sub, data;
            if (x.active) {
                sub = (st === "comigo" ? "Com você " : (p.raia ? "Com " + p.raia + " " : "Nesta etapa ")) + haDias(x.startDateTime);
                data = "desde " + diaHora(x.startDateTime).split(" ")[0];
            } else {
                var quem = x.executor && x.executor.name;
                sub = (x.result || "Concluída") + (quem ? " por " + quem : "") + (x.onTime === false ? " · fora do prazo" : " · no prazo");
                data = diaHora(x.endDateTime);
            }
            return '<li class="vhd-passo' + (x.active ? " vhd-atual" : "") + (ultimo ? " vhd-ultimo" : "") + '">' +
                '<span class="vhd-dot" aria-hidden="true">' + (x.active ? "•" : "✓") + "</span>" +
                '<div><div class="vhd-p-tit"><span>' + esc(p.etapa || "Tarefa") + "</span>" +
                    (x.active && x.onTime === false ? '<span class="vh-badge-atraso">ATRASADA</span>' : "") + "</div>" +
                '<div class="vhd-p-sub">' + esc(sub) + "</div></div>" +
                '<span class="vhd-p-data">' + esc(data) + "</span>" +
            "</li>";
        }).join("");

        var link = esc(i.reportLink || "/report/my");
        var stx = STATUS[st];
        return '<div class="vhd-fundo" data-fechar="1"></div>' +
            '<aside class="vhd-painel" role="dialog" aria-modal="true" aria-labelledby="vhd-titulo">' +
                '<header class="vhd-topo">' +
                    '<img class="vhd-ast" src="' + CFG.asterisco + '" alt="" aria-hidden="true">' +
                    '<div class="vhd-linha1"><span class="vhd-prot">Solicitação #' + esc(i.id) + "</span>" +
                    '<button type="button" class="vhd-fechar" data-fechar="1" aria-label="Fechar">✕</button></div>' +
                    '<h2 id="vhd-titulo">' + esc(limparNome(i.requestName)) + "</h2>" +
                    '<div class="vhd-status"><span class="vh-st ' + stx[1] + '">' + stx[0] + "</span><span>" + esc(resumo) + "</span></div>" +
                    '<div class="vhd-acoes"><a class="vhd-btn-pri" href="' + link + '">Ver detalhamento completo ↗</a>' +
                    '<button type="button" class="vhd-btn-sec" data-copiar="' + link + '">Copiar link</button></div>' +
                "</header>" +
                '<div class="vhd-corpo">' +
                    '<dl class="vhd-infos">' + infos.map(function (f) {
                        return "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1] || "—") + "</dd></div>";
                    }).join("") + "</dl>" +
                    "<section><h3>Linha do tempo das etapas</h3>" +
                    (linhaTempo ? '<ol class="vhd-tempo">' + linhaTempo + "</ol>" : "") +
                    (carregando ? '<p class="vh-vazio">Carregando as etapas concluídas…</p>'
                        : (linhaTempo ? "" : '<p class="vh-vazio">Nenhuma etapa registrada para esta solicitação.</p>')) +
                    "</section>" +
                    '<p class="vhd-nota">Campos do formulário, anexos e marcos ficam no <a href="' + link + '">detalhamento completo</a>.</p>' +
                "</div>" +
            "</aside>";
    }

    function abrirDetalhe(id) {
        var i = (dados.minhas || []).filter(function (x) { return String(x.id) === String(id); })[0];
        if (!i) {
            return false;
        }
        focoAnterior = document.activeElement;
        if (!detalhe) {
            detalhe = document.createElement("div");
            detalhe.id = CFG.id + "-detalhe";
            document.body.appendChild(detalhe);
            detalhe.addEventListener("click", function (e) {
                var c = e.target.closest("[data-copiar]");
                if (c) {
                    var url = new URL(c.getAttribute("data-copiar"), location.href).href;
                    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
                        c.textContent = "Link copiado";
                    }, function () {
                        c.textContent = "Não foi possível copiar";
                    });
                    return;
                }
                if (e.target.closest("[data-fechar]")) {
                    fecharDetalhe();
                }
            });
            document.addEventListener("keydown", function (e) {
                if (e.key === "Escape" && detalhe && detalhe.classList.contains("vhd-aberto")) {
                    fecharDetalhe();
                }
            });
        }
        detalhe.setAttribute("data-id", String(i.id));
        detalhe.innerHTML = htmlDetalhe(completos[i.id] || i, !completos[i.id]);
        detalhe.classList.add("vhd-aberto");
        if (!completos[i.id]) {
            // A API só traz as etapas finalizadas em consultas de até 30 registros: busca esta solicitação sozinha
            buscar("/api/2/instances?instanceId=" + encodeURIComponent(i.id) +
                "&showPendingInstanceTasks=true&showFinishedInstanceTasks=true&pageNumber=1&recordsPerPage=1")
                .then(function (r) {
                    var full = Array.isArray(r) && r[0] && String(r[0].id) === String(i.id) ? r[0] : null;
                    completos[i.id] = full || i;
                    if (detalhe.classList.contains("vhd-aberto") && detalhe.getAttribute("data-id") === String(i.id)) {
                        detalhe.innerHTML = htmlDetalhe(completos[i.id], false);
                        var f2 = detalhe.querySelector(".vhd-fechar");
                        if (f2) {
                            f2.focus();
                        }
                    }
                })
                .catch(function (e) {
                    console.warn("[vitru-home] falha ao carregar etapas da solicitação", e);
                    completos[i.id] = i;
                    if (detalhe.getAttribute("data-id") === String(i.id)) {
                        detalhe.innerHTML = htmlDetalhe(i, false);
                    }
                });
        }
        document.documentElement.style.overflow = "hidden";
        var f = detalhe.querySelector(".vhd-fechar");
        if (f) {
            f.focus();
        }
        return true;
    }

    function fecharDetalhe() {
        detalhe.classList.remove("vhd-aberto");
        detalhe.innerHTML = "";
        document.documentElement.style.overflow = "";
        if (focoAnterior && focoAnterior.focus) {
            focoAnterior.focus();
        }
    }

    function renderizar() {
        var c = calcular();
        painel.innerHTML = htmlCabecalho(c) +
            '<div class="vh-corpo">' +
                '<div class="vh-col-esq">' + htmlSolicitacoes(c) + htmlApps(c) + "</div>" +
                '<div class="vh-col-dir">' + htmlPendencias(c) + htmlRapidos(c) + "</div>" +
            "</div>";
        return c;
    }

    // ---------- CSS ----------

    function injetarCss() {
        if (document.getElementById(CFG.id + "-css")) {
            return;
        }
        var P = "#" + CFG.id;
        var D = "#" + CFG.id + "-detalhe";
        var SOMBRA = "0 1px 2px rgba(29,25,52,.06),0 14px 34px rgba(29,25,52,.12)";
        var s = document.createElement("style");
        s.id = CFG.id + "-css";
        s.textContent = [
            ".vh-oculto{display:none!important}",
            P + "{--vh-navy:#1d1934;--vh-roxo:#3b3480;--vh-amarelo:#fec53e;--vh-claro:#c9c6e0;--vh-cinza:#5d5878;--vh-borda:#e4e2ee;--vh-linha:#eeecf4;font-family:inherit;color:var(--vh-navy);margin:0 0 1.5rem;width:100%}",
            P + " *{box-sizing:border-box}",
            P + " h2," + P + " h3," + P + " p{margin:0}",
            // Cabeçalho
            P + " .vh-hero{position:relative;overflow:hidden;background:var(--vh-navy);border-radius:20px;padding:32px 32px 56px;display:flex;flex-direction:column;gap:26px}",
            P + " .vh-ast{position:absolute;pointer-events:none}",
            P + " .vh-ast-g{width:480px;height:480px;right:-90px;top:50%;transform:translateY(-50%) rotate(12deg);opacity:.13}",
            P + " .vh-ast-p{width:90px;height:90px;left:38%;top:-30px;opacity:.1}",
            P + " .vh-topo{position:relative;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:20px}",
            P + " .vh-data{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--vh-amarelo);font-weight:600;margin-bottom:6px}",
            P + " .vh-ola{font-size:32px;font-weight:700;color:#fff;line-height:1.15}",
            P + " .vh-resumo{font-size:15px;color:var(--vh-claro);margin-top:6px}",
            P + " .vh-resumo strong{color:#fff}",
            P + " .vh-filtros{display:flex;flex-wrap:wrap;align-items:center;gap:8px}",
            P + " .vh-rot{font-size:12px;color:var(--vh-claro);margin:0 2px 0 8px}",
            P + " .vh-chip," + P + " .vh-select{font-family:inherit;font-size:13px;font-weight:500;line-height:1;min-height:36px;border-radius:999px;padding:0 14px;color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25);cursor:pointer}",
            P + " .vh-chip[aria-pressed=true]{background:var(--vh-amarelo);border-color:var(--vh-amarelo);color:var(--vh-navy)}",
            P + " .vh-select{max-width:260px}",
            P + " .vh-select option{color:var(--vh-navy)}",
            P + " button:focus-visible," + P + " .vh-select:focus-visible," + P + " a:focus-visible{outline:2px solid var(--vh-amarelo);outline-offset:2px}",
            P + " .vh-cards{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}",
            P + " .vh-card{display:flex;flex-direction:column;gap:10px;padding:20px 22px;border-radius:18px;color:#fff;text-decoration:none;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 18px 40px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.18)}",
            P + " .vh-card:hover{color:#fff;text-decoration:none}",
            P + " .vh-card-dest{background:rgba(254,197,62,.16);border-color:rgba(254,197,62,.5)}",
            P + " .vh-c-rot{font-size:13px;font-weight:500;color:var(--vh-claro)}",
            P + " .vh-card-dest .vh-c-rot{color:#fde2a1}",
            P + " .vh-c-linha{display:flex;align-items:baseline;gap:10px}",
            P + " .vh-c-num{font-size:42px;font-weight:700;line-height:1}",
            P + " .vh-c-alerta{font-size:14px;font-weight:600;color:var(--vh-amarelo)}",
            P + " .vh-c-barra{display:flex;height:6px;border-radius:3px;overflow:hidden;background:rgba(255,255,255,.15)}",
            P + " .vh-c-barra i{background:var(--vh-amarelo)}",
            P + " .vh-c-barra b{background:#fff}",
            P + " .vh-c-sub{font-size:12px;color:var(--vh-claro)}",
            // Corpo
            P + " .vh-corpo{position:relative;margin-top:-24px;padding:0 16px;display:flex;flex-wrap:wrap;align-items:stretch;gap:20px}",
            P + " .vh-col-esq{flex:999 1 600px;min-width:0;display:flex;flex-direction:column;gap:20px}",
            P + " .vh-col-dir{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:20px}",
            P + " .vh-box{background:#fff;border:1px solid var(--vh-borda);border-radius:18px;box-shadow:" + SOMBRA + ";padding:22px 24px;display:flex;flex-direction:column;gap:12px}",
            P + " .vh-box h3{font-size:19px;font-weight:700}",
            P + " .vh-box-topo{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}",
            P + " .vh-link{font-size:14px;font-weight:600;color:var(--vh-roxo);text-decoration:none;background:none;border:0;padding:0;cursor:pointer;font-family:inherit;text-align:left}",
            P + " .vh-link:hover{color:var(--vh-navy);text-decoration:underline}",
            P + " .vh-rodape{margin-top:auto;padding-top:12px;border-top:1px solid var(--vh-linha)}",
            P + " .vh-t-sub{font-size:13px;color:var(--vh-cinza);margin-top:2px}",
            P + " .vh-vazio{font-size:13px;color:var(--vh-cinza)}",
            // Abas e tabela
            P + " .vh-abas{display:flex;flex-wrap:wrap;gap:6px}",
            P + " .vh-aba{font-family:inherit;font-size:13px;font-weight:600;min-height:36px;padding:0 14px;border-radius:999px;cursor:pointer;background:#fff;color:var(--vh-navy);border:1px solid #d8d5e6}",
            P + " .vh-aba span{opacity:.7}",
            P + " .vh-aba[aria-selected=true]{background:var(--vh-navy);color:#fff;border-color:var(--vh-navy)}",
            P + " .vh-tabela-box{overflow-x:auto;margin:0 -24px}",
            P + " .vh-tabela{width:100%;min-width:720px;border-collapse:collapse;font-size:14px}",
            P + " .vh-tabela th{text-align:left;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--vh-cinza);font-weight:600;padding:8px 12px 10px}",
            P + " .vh-tabela td{padding:14px 12px;border-top:1px solid var(--vh-linha);vertical-align:middle}",
            P + " .vh-tabela th:first-child," + P + " .vh-tabela td:first-child{padding-left:24px;width:110px}",
            P + " .vh-tabela th:last-child," + P + " .vh-tabela td:last-child{padding-right:24px;width:120px}",
            P + " .vh-tabela th:nth-last-child(2)," + P + " .vh-tabela td:nth-last-child(2){width:150px}",
            P + " .vh-btn.vh-btn-mini{display:inline-flex;width:auto;min-height:34px;margin:0;padding:7px 18px;font-size:13px;border-radius:8px;white-space:nowrap}",
            P + " .vh-t-prot a{font-weight:600;color:var(--vh-navy);text-decoration:none;font-variant-numeric:tabular-nums}",
            P + " .vh-t-serv{font-weight:600;color:var(--vh-navy);text-decoration:none}",
            P + " .vh-t-serv:hover," + P + " .vh-t-prot a:hover{text-decoration:underline;color:var(--vh-navy)}",
            P + " .vh-st{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:5px 12px;white-space:nowrap}",
            P + " .vh-st-comigo{background:#fff1c7;color:#6b4e00}",
            P + " .vh-st-aguardando{background:#ecebf8;color:var(--vh-roxo)}",
            P + " .vh-st-atrasada{background:#fde3e1;color:#a8211a}",
            P + " .vh-st-concluida{background:#e3f2e7;color:#1e6b34}",
            P + " .vh-st-cancelada{background:#efedf5;color:var(--vh-cinza)}",
            // Gráfico
            P + " .vh-leg{display:flex;gap:14px;font-size:12px;color:var(--vh-cinza)}",
            P + " .vh-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}",
            P + " .vh-cor-ok{background:var(--vh-roxo)}",
            P + " .vh-cor-atraso{background:var(--vh-amarelo)}",
            P + " .vh-linha{display:grid;grid-template-columns:minmax(0,240px) minmax(0,1fr) 32px;gap:12px;align-items:center;font-size:14px}",
            P + " .vh-nome{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            P + " .vh-trilha{display:block;height:10px;border-radius:5px;background:#efedf5;overflow:hidden}",
            P + " .vh-trilha span{display:block;height:100%;border-radius:5px}",
            P + " .vh-val{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}",
            // Pendências
            P + " .vh-box-pend{gap:0}",
            P + " .vh-box-pend .vh-box-topo{margin-bottom:8px}",
            P + " .vh-contador{background:var(--vh-amarelo);color:var(--vh-navy);font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px}",
            P + " .vh-pend{display:flex;flex-direction:column;gap:10px;padding:14px 0;border-top:1px solid var(--vh-linha)}",
            P + " .vh-pend-tit{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:15px;font-weight:600}",
            P + " .vh-badge-atraso{font-size:11px;font-weight:700;color:#fff;background:#c8302a;border-radius:999px;padding:2px 8px}",
            P + " .vh-btn{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:12px;background:var(--vh-navy);color:#fff;font-weight:600;font-size:14px;text-decoration:none}",
            P + " .vh-btn:hover{background:var(--vh-roxo);color:#fff;text-decoration:none}",
            // Abrir rapidamente
            P + " .vh-box-rapidos{flex:1}",
            P + " .vh-rapido{width:100%;background:#fff;font-family:inherit;cursor:pointer;text-align:left;display:flex;justify-content:space-between;align-items:center;min-height:48px;padding:0 16px;border:1px solid #d8d5e6;border-radius:12px;color:var(--vh-navy);font-weight:600;font-size:14px;text-decoration:none}",
            P + " .vh-rapido:hover{border-color:var(--vh-roxo);color:var(--vh-navy);text-decoration:none;background:#faf9fc}",
            // Estados
            P + " .vh-carregando{padding:24px 32px;border-radius:20px;background:var(--vh-navy);color:var(--vh-claro);font-size:14px}",
            P + " .vh-erro{padding:12px 16px;border-radius:12px;background:#fff1c7;color:#6b4e00;font-size:13px}",
            // Movimento
            P + " .vh-card," + P + " .vh-box," + P + " .vh-rapido{transition:transform .2s ease,box-shadow .2s ease}",
            P + " .vh-card:hover{transform:translateY(-3px)}",
            P + " .vh-box:hover{transform:translateY(-2px);box-shadow:0 2px 4px rgba(29,25,52,.06),0 18px 40px rgba(29,25,52,.16)}",
            // Detalhe (painel lateral)
            D + "{position:fixed;inset:0;z-index:2000;display:none;font-family:inherit;color:#1d1934}",
            D + ".vhd-aberto{display:block}",
            D + " *{box-sizing:border-box}",
            D + " h2," + D + " h3," + D + " p," + D + " dl," + D + " dd," + D + " ol{margin:0;padding:0}",
            D + " .vhd-fundo{position:absolute;inset:0;background:rgba(29,25,52,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}",
            D + " .vhd-painel{position:absolute;top:0;right:0;width:600px;max-width:100vw;height:100%;background:#fff;box-shadow:-24px 0 60px rgba(0,0,0,.35);display:flex;flex-direction:column;animation:vhdEntra .25s ease}",
            "@keyframes vhdEntra{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}",
            D + " .vhd-topo{position:relative;overflow:hidden;background:#1d1934;color:#fff;padding:24px 28px 26px;display:flex;flex-direction:column;gap:12px}",
            D + " .vhd-ast{position:absolute;width:220px;height:220px;right:-50px;top:-40px;opacity:.12;pointer-events:none}",
            D + " .vhd-linha1{position:relative;display:flex;justify-content:space-between;align-items:center}",
            D + " .vhd-prot{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#fec53e}",
            D + " .vhd-fechar{width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:16px;cursor:pointer}",
            D + " h2{position:relative;font-size:24px;font-weight:700;line-height:1.25;color:#fff}",
            D + " .vhd-status{position:relative;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px;color:#c9c6e0}",
            D + " .vhd-acoes{position:relative;display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}",
            D + " .vhd-btn-pri," + D + " .vhd-btn-sec{display:inline-flex;align-items:center;min-height:38px;padding:0 14px;border-radius:10px;font-family:inherit;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer}",
            D + " .vhd-btn-pri{background:#fec53e;color:#1d1934;border:0}",
            D + " .vhd-btn-pri:hover{color:#1d1934;text-decoration:none;filter:brightness(.97)}",
            D + " .vhd-btn-sec{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.3)}",
            D + " .vhd-corpo{flex:1;overflow:auto;padding:22px 28px;display:flex;flex-direction:column;gap:22px}",
            D + " .vhd-infos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 20px;padding-bottom:20px;border-bottom:1px solid #eeecf4}",
            D + " dt{font-size:12px;color:#5d5878;margin-bottom:3px}",
            D + " dd{font-size:14px;font-weight:600}",
            D + " h3{font-size:16px;font-weight:700;margin-bottom:12px}",
            D + " .vhd-tempo{list-style:none}",
            D + " .vhd-passo{position:relative;display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:12px;padding-bottom:18px}",
            D + " .vhd-passo:not(.vhd-ultimo)::before{content:'';position:absolute;left:13px;top:32px;bottom:2px;width:2px;background:#1d1934}",
            D + " .vhd-atual:not(.vhd-ultimo)::before{background:#e4e2ee}",
            D + " .vhd-dot{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;font-size:13px;font-weight:700;background:#1d1934;color:#fec53e}",
            D + " .vhd-atual .vhd-dot{background:#fec53e;color:#1d1934;box-shadow:0 0 0 5px rgba(254,197,62,.25)}",
            D + " .vhd-p-tit{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px;font-weight:600}",
            D + " .vhd-p-sub{font-size:13px;color:#5d5878;margin-top:3px}",
            D + " .vhd-p-data{font-size:12px;color:#5d5878;white-space:nowrap;padding-top:3px}",
            D + " .vh-st{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:5px 12px;white-space:nowrap}",
            D + " .vh-st-comigo{background:#fff1c7;color:#6b4e00}",
            D + " .vh-st-aguardando{background:#ecebf8;color:#3b3480}",
            D + " .vh-st-atrasada{background:#fde3e1;color:#a8211a}",
            D + " .vh-st-concluida{background:#e3f2e7;color:#1e6b34}",
            D + " .vh-st-cancelada{background:#efedf5;color:#5d5878}",
            D + " .vh-badge-atraso{font-size:11px;font-weight:700;color:#fff;background:#c8302a;border-radius:999px;padding:2px 8px}",
            D + " .vh-vazio{font-size:13px;color:#5d5878}",
            D + " .vhd-nota{margin-top:auto;padding:12px 14px;border-radius:12px;background:#f6f5fa;font-size:13px;color:#5d5878}",
            D + " .vhd-nota a{font-weight:600;color:#3b3480}",
            D + " button:focus-visible," + D + " a:focus-visible{outline:2px solid #fec53e;outline-offset:2px}",
            "@media (prefers-reduced-motion:reduce){" + D + " .vhd-painel{animation:none}}",
            "@media (max-width:700px){" + P + " .vh-hero{padding:24px 20px 48px}" + P + " .vh-corpo{padding:0}}",
            "@media (prefers-reduced-motion:reduce){" + P + " .vh-card," + P + " .vh-box," + P + " .vh-rapido{transition:none}" + P + " .vh-card:hover," + P + " .vh-box:hover{transform:none}}"
        ].join("\n");
        document.head.appendChild(s);
    }

    // ---------- Largura total ----------
    // O Zeev centraliza a lista numa coluna estreita (max-width/col do Bootstrap).
    // Sobe a partir do painel liberando cada ancestral mais estreito que o pai,
    // até encontrar um ancestral que divide a linha com outro elemento (ex.: menu lateral).

    function ladoALado(no, pai) {
        var r = no.getBoundingClientRect();
        return Array.prototype.some.call(pai.children, function (s) {
            if (s === no || !s.offsetParent) {
                return false;
            }
            var q = s.getBoundingClientRect();
            return q.width > 0 && q.height > 0 && q.top < r.bottom && q.bottom > r.top &&
                (q.right <= r.left + 1 || q.left >= r.right - 1);
        });
    }

    function expandirLargura() {
        if (!CFG.larguraTotal) {
            return;
        }
        var no = painel.parentElement;
        while (no && no !== document.body && no.parentElement) {
            var pai = no.parentElement;
            if (pai === document.body || ladoALado(no, pai)) {
                break;
            }
            var cs = getComputedStyle(pai);
            var livre = pai.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            if (livre - no.getBoundingClientRect().width > 24) {
                ["max-width:none", "width:100%", "flex:1 1 100%", "margin-left:0", "margin-right:0"].forEach(function (d) {
                    var p = d.split(":");
                    no.style.setProperty(p[0], p[1], "important");
                });
                no.setAttribute("data-vh-expandido", "");
            }
            no = pai;
        }
    }

    // ---------- Montagem ----------

    function ligarEventos() {
        painel.addEventListener("click", function (e) {
            var lnk = e.target.closest("[data-inst]");
            if (lnk && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) {
                if (abrirDetalhe(lnk.getAttribute("data-inst"))) {
                    e.preventDefault();
                }
                return;
            }
            var b = e.target.closest("[data-periodo],[data-atraso],[data-aba],[data-buscar],[data-catalogo]");
            if (!b) {
                return;
            }
            if (b.hasAttribute("data-buscar")) {
                buscarNoCatalogo(b.getAttribute("data-buscar"));
                return;
            }
            if (b.hasAttribute("data-catalogo")) {
                if (painel.nextElementSibling) {
                    painel.nextElementSibling.scrollIntoView({ behavior: "smooth" });
                }
                return;
            }
            var seletor;
            if (b.hasAttribute("data-periodo")) {
                estado.periodo = Number(b.getAttribute("data-periodo"));
                seletor = '[data-periodo="' + estado.periodo + '"]';
            } else if (b.hasAttribute("data-aba")) {
                estado.aba = b.getAttribute("data-aba");
                seletor = '[data-aba="' + estado.aba + '"]';
            } else {
                estado.soAtraso = !estado.soAtraso;
                seletor = "[data-atraso]";
            }
            renderizar();
            var foco = painel.querySelector(seletor);
            if (foco) {
                foco.focus();
            }
        });
        painel.addEventListener("change", function (e) {
            if (e.target.id === "vh-app") {
                estado.app = e.target.value;
                renderizar();
                var sel = painel.querySelector("#vh-app");
                if (sel) {
                    sel.focus();
                }
            }
        });
    }

    function iniciar() {
        var titulo = document.querySelector("#crudList h2");
        if (!titulo) {
            return false;
        }
        if (document.getElementById(CFG.id)) {
            return true;
        }
        var m = (titulo.textContent || "").match(/(?:Ol[aá]|Bom dia|Boa tarde|Boa noite),\s*(.+)$/i);
        nomeUsuario = m ? m[1].trim().split(/\s+/)[0] : "";

        injetarCss();
        painel = document.createElement("div");
        painel.id = CFG.id;
        painel.innerHTML = '<div class="vh-carregando">Carregando seus indicadores…</div>';
        titulo.parentNode.insertBefore(painel, titulo.nextSibling);
        expandirLargura();
        ligarEventos();

        carregar().then(function (d) {
            dados = d;
            var c = renderizar();
            titulo.classList.add("vh-oculto");
            // O catálogo pode terminar de carregar depois: refaz para pegar os links dos serviços
            if (c.rapidos.some(function (x) { return !x.href; })) {
                setTimeout(renderizar, 1500);
            }
        }).catch(function (e) {
            console.warn("[vitru-home] falha ao carregar indicadores", e);
            painel.innerHTML = '<p class="vh-erro">Não foi possível carregar seus indicadores agora. Os aplicativos abaixo funcionam normalmente.</p>';
        });
        return true;
    }

    // A lista de apps é montada depois do carregamento; tenta por até 10 s
    var tentativas = 0;
    var timer = setInterval(function () {
        tentativas++;
        if (iniciar() || tentativas > 40) {
            clearInterval(timer);
        }
    }, 250);
})();
