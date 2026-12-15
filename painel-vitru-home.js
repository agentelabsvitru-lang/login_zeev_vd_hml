// Painel pessoal na tela "Iniciar aplicativos" (v0.2 - protótipo compacto)
// Destino: Configurar > Personalização > Código customizado, dentro de <script>
// Roda em todas as páginas, por isso só age em /my/services
(function () {
    if (!/^\/my\/services/i.test(location.pathname)) {
        return;
    }
    if (window.__painelVitruIniciado) {
        return;
    }
    window.__painelVitruIniciado = true;

    var ID_PAINEL = "painel-vitru-home";
    var MAX_PAGINAS = 10;
    var TOP_APPS = 3;

    function buscar(url) {
        return fetch(url, { credentials: "include", headers: { accept: "application/json" } })
            .then(function (r) {
                if (!r.ok) {
                    throw new Error("HTTP " + r.status);
                }
                return r.json();
            });
    }

    // Lê todas as páginas de um endpoint /api/2 (100 por página)
    function buscarTudo(base) {
        var todos = [];
        function pagina(n) {
            var sep = base.indexOf("?") >= 0 ? "&" : "?";
            return buscar(base + sep + "pageNumber=" + n + "&recordsPerPage=100").then(function (lista) {
                if (!Array.isArray(lista) || !lista.length) {
                    return todos;
                }
                todos = todos.concat(lista);
                if (lista.length < 100 || n >= MAX_PAGINAS) {
                    return todos;
                }
                return pagina(n + 1);
            });
        }
        return pagina(1);
    }

    function diasDesde(iso) {
        if (!iso) {
            return 0;
        }
        return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    }

    function esc(t) {
        return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function nomeApp(t) {
        var n = (t.flow && t.flow.name) || t.requestName || "Outros";
        return n.replace(/\s+v\.\s*\d+\s*$/i, "").trim();
    }

    function injetarCss() {
        if (document.getElementById(ID_PAINEL + "-css")) {
            return;
        }
        var s = document.createElement("style");
        s.id = ID_PAINEL + "-css";
        s.textContent = [
            "#" + ID_PAINEL + "{margin:0 0 1rem;font-size:.8rem}",
            "#" + ID_PAINEL + " .pv-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.5rem;margin-bottom:.5rem}",
            "#" + ID_PAINEL + " .pv-card{display:block;background:var(--bs-body-bg,#fff);border:1px solid var(--bs-border-color,#e3e3e8);border-radius:10px;padding:.5rem .8rem;color:inherit;text-decoration:none;transition:box-shadow .15s}",
            "#" + ID_PAINEL + " .pv-card:hover{box-shadow:0 2px 10px rgba(0,0,0,.08)}",
            "#" + ID_PAINEL + " .pv-rot{color:var(--bs-secondary-color,#6c6c78);font-size:.78rem}",
            "#" + ID_PAINEL + " .pv-num{font-size:1.35rem;font-weight:700;line-height:1.15;margin:.05rem 0}",
            "#" + ID_PAINEL + " .pv-sub{font-size:.75rem;color:var(--bs-secondary-color,#6c6c78)}",
            "#" + ID_PAINEL + " .pv-sub b{color:#c0392b}",
            "#" + ID_PAINEL + " .pv-graficos{display:grid;grid-template-columns:3fr 2fr;gap:.5rem}",
            "@media (max-width:900px){#" + ID_PAINEL + " .pv-graficos{grid-template-columns:1fr}}",
            "#" + ID_PAINEL + " .pv-box{background:var(--bs-body-bg,#fff);border:1px solid var(--bs-border-color,#e3e3e8);border-radius:10px;padding:.5rem .8rem}",
            "#" + ID_PAINEL + " .pv-tit{font-weight:600;margin-bottom:.3rem}",
            "#" + ID_PAINEL + " .pv-linha{display:grid;grid-template-columns:minmax(120px,38%) 1fr 2.2rem;align-items:center;gap:.5rem;margin:.15rem 0}",
            "#" + ID_PAINEL + " .pv-nome{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            "#" + ID_PAINEL + " .pv-trilha{display:flex;height:8px;border-radius:4px;overflow:hidden;background:var(--bs-tertiary-bg,#f1f1f4)}",
            "#" + ID_PAINEL + " .pv-ok{background:#2a78c7}",
            "#" + ID_PAINEL + " .pv-atraso{background:#e0663a}",
            "#" + ID_PAINEL + " .pv-val{text-align:right;font-variant-numeric:tabular-nums}",
            "#" + ID_PAINEL + " .pv-leg{display:flex;gap:1rem;font-size:.72rem;color:var(--bs-secondary-color,#6c6c78);margin-top:.2rem}",
            "#" + ID_PAINEL + " .pv-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}",
            "#" + ID_PAINEL + " .pv-col{display:flex;align-items:flex-end;gap:.6rem;height:72px;padding-top:.2rem}",
            "#" + ID_PAINEL + " .pv-col div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}",
            "#" + ID_PAINEL + " .pv-col span{font-size:.75rem;margin-bottom:2px}",
            "#" + ID_PAINEL + " .pv-col em{display:block;width:70%;background:#2a78c7;border-radius:4px 4px 0 0;min-height:2px}",
            "#" + ID_PAINEL + " .pv-col small{font-size:.7rem;color:var(--bs-secondary-color,#6c6c78);margin-top:4px;white-space:nowrap}",
            "#" + ID_PAINEL + " .pv-carregando{color:var(--bs-secondary-color,#6c6c78);padding:.5rem 0}"
        ].join("\n");
        document.head.appendChild(s);
    }

    function card(rotulo, numero, sub, link) {
        return '<a class="pv-card" href="' + link + '"><div class="pv-rot">' + rotulo + '</div><div class="pv-num">' + numero + '</div><div class="pv-sub">' + sub + "</div></a>";
    }

    function montar(tarefas, minhas) {
        var atrasadas = tarefas.filter(function (t) { return t.late; }).length;
        var ativas = minhas.filter(function (i) { return i.active && !i.simulation; });
        var idsAtivas = {};
        ativas.forEach(function (i) { idsAtivas[i.id] = true; });

        // Solicitações que a pessoa abriu e que estão com ela agora (precisa responder)
        var comigo = tarefas.filter(function (t) {
            return t.instance && (idsAtivas[t.instance.id] || idsAtivas[t.instance.masterInstanceId]);
        });
        var idsComigo = {};
        comigo.forEach(function (t) { idsComigo[t.instance.id] = true; });
        var aguardando = ativas.filter(function (i) { return !idsComigo[i.id]; }).length;

        var limite30 = Date.now() - 30 * 86400000;
        var concluidas30 = minhas.filter(function (i) {
            return !i.active && i.endDateTime && new Date(i.endDateTime).getTime() >= limite30;
        }).length;

        // Tarefas por aplicativo (top TOP_APPS), separando no prazo e em atraso
        var porApp = {};
        tarefas.forEach(function (t) {
            var n = nomeApp(t);
            porApp[n] = porApp[n] || { ok: 0, atraso: 0 };
            if (t.late) {
                porApp[n].atraso++;
            } else {
                porApp[n].ok++;
            }
        });
        var apps = Object.keys(porApp).map(function (n) {
            return { nome: n, ok: porApp[n].ok, atraso: porApp[n].atraso, total: porApp[n].ok + porApp[n].atraso };
        }).sort(function (a, b) { return b.total - a.total; });
        var maxApp = apps.length ? apps[0].total : 1;
        var linhas = apps.slice(0, TOP_APPS).map(function (a) {
            return '<div class="pv-linha"><div class="pv-nome" title="' + esc(a.nome) + '">' + esc(a.nome) + '</div><div class="pv-trilha" style="width:' + Math.max(4, a.total / maxApp * 100) + '%"><div class="pv-ok" style="flex:' + a.ok + '"></div><div class="pv-atraso" style="flex:' + a.atraso + '"></div></div><div class="pv-val">' + a.total + "</div></div>";
        }).join("");
        if (apps.length > TOP_APPS) {
            var resto = apps.slice(TOP_APPS).reduce(function (s, a) { return s + a.total; }, 0);
            linhas += '<div class="pv-sub" style="margin-top:.1rem">+ ' + (apps.length - TOP_APPS) + " aplicativos (" + resto + " tarefas)</div>";
        }

        // Idade das tarefas pendentes
        var faixas = [
            { rot: "0-2 dias", min: 0, max: 2, n: 0 },
            { rot: "3-7", min: 3, max: 7, n: 0 },
            { rot: "8-15", min: 8, max: 15, n: 0 },
            { rot: "16-30", min: 16, max: 30, n: 0 },
            { rot: "+30", min: 31, max: 99999, n: 0 }
        ];
        tarefas.forEach(function (t) {
            var d = diasDesde(t.startDateTime);
            faixas.forEach(function (f) {
                if (d >= f.min && d <= f.max) {
                    f.n++;
                }
            });
        });
        var maxF = Math.max.apply(null, faixas.map(function (f) { return f.n; }).concat([1]));
        var colunas = faixas.map(function (f) {
            return "<div><span>" + f.n + '</span><em style="height:' + (f.n / maxF * 85) + '%"></em><small>' + f.rot + "</small></div>";
        }).join("");

        return '<div class="pv-cards">' +
            card("Tarefas pendentes comigo", tarefas.length, atrasadas ? "<b>" + atrasadas + " em atraso</b>" : "nenhuma em atraso", "/my/tasks") +
            card("Abri e preciso responder", comigo.length, "solicitações minhas paradas comigo", "/my/tasks") +
            card("Minhas solicitações em andamento", aguardando, "aguardando outras pessoas", "/report/my") +
            card("Concluídas em 30 dias", concluidas30, "solicitações que abri", "/report/my") +
            '</div><div class="pv-graficos">' +
            '<div class="pv-box"><div class="pv-tit">Minhas tarefas por aplicativo</div>' + (linhas || '<div class="pv-sub">Nenhuma tarefa pendente.</div>') +
            '<div class="pv-leg"><span><i class="pv-ok"></i>No prazo</span><span><i class="pv-atraso"></i>Em atraso</span></div></div>' +
            '<div class="pv-box"><div class="pv-tit">Há quanto tempo as tarefas estão comigo</div><div class="pv-col">' + colunas + "</div></div>" +
            "</div>";
    }

    function iniciar() {
        var titulo = document.querySelector("#crudList h2");
        if (!titulo) {
            return false;
        }
        if (document.getElementById(ID_PAINEL)) {
            return true;
        }
        injetarCss();
        var painel = document.createElement("div");
        painel.id = ID_PAINEL;
        painel.innerHTML = '<div class="pv-carregando">Carregando seus indicadores...</div>';
        titulo.parentNode.insertBefore(painel, titulo.nextSibling);

        Promise.all([buscarTudo("/api/2/assignments"), buscarTudo("/api/2/instances")])
            .then(function (r) {
                painel.innerHTML = montar(r[0], r[1]);
            })
            .catch(function (e) {
                console.warn("[painel-vitru] falha ao carregar indicadores", e);
                painel.remove();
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
