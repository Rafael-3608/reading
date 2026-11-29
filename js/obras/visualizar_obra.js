/*
    Responsabilidade:
    Exibir uma obra para leitura e lembrar onde o leitor parou, para ele
    continuar de onde estava (mesmo depois de dias ou em outro aparelho).
*/

(function () {
    "use strict";

    const artigo = document.getElementById("obra");
    const mensagem = document.getElementById("mensagem-leitura");
    const linkEditar = document.getElementById("link-editar");

    if (!artigo || !window.RUApi) {
        return;
    }

    let obraAtual = null;
    let secoes = [];
    let ultimoSalvo = null;
    let temporizador = null;

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    /* ---------- Onde o leitor está agora ---------- */

    // A "linha de leitura" fica a 35% da altura da janela.
    function linhaDeLeitura() {
        return window.innerHeight * 0.35;
    }

    function posicaoAtual() {
        if (!secoes.length) return null;

        const linha = linhaDeLeitura();
        let indice = 0;

        secoes.forEach(function (secao, i) {
            if (secao.getBoundingClientRect().top <= linha) indice = i;
        });

        const caixa = secoes[indice].getBoundingClientRect();
        let posicao = (linha - caixa.top) / Math.max(caixa.height, 1);

        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
            indice = secoes.length - 1;
            posicao = 1; // chegou ao fim
        }

        return {
            capituloId: secoes[indice].dataset.capitulo,
            posicao: Math.min(1, Math.max(0, posicao))
        };
    }

    function irPara(parada) {
        const alvo = secoes.find(function (secao) { return secao.dataset.capitulo === parada.capituloId; });

        if (!alvo) return false;

        const topo = alvo.getBoundingClientRect().top + window.scrollY +
            alvo.offsetHeight * parada.posicao - linhaDeLeitura();

        window.scrollTo(0, Math.max(0, topo));
        return true;
    }

    /* ---------- Salvar o ponto da leitura ---------- */

    function salvar() {
        temporizador = null;

        // Só salva depois que a pessoa realmente começou a ler (evita apagar o ponto salvo).
        if (!obraAtual || window.scrollY < 200) return;

        const atual = posicaoAtual();
        if (!atual) return;

        if (ultimoSalvo && ultimoSalvo.capituloId === atual.capituloId &&
            Math.abs(ultimoSalvo.posicao - atual.posicao) < 0.01) {
            return;
        }

        ultimoSalvo = atual;
        RUApi.salvarProgresso(obraAtual.id, atual).catch(function () { /* tenta de novo no próximo rolar */ });
    }

    function agendar() {
        if (!temporizador) temporizador = window.setTimeout(salvar, 1500);
    }

    /* ---------- Aviso "você parou em..." ---------- */

    function montarAviso(parada, retomando) {
        const capitulo = obraAtual.capitulos.find(function (c) { return c.id === parada.capituloId; });

        if (!capitulo || !window.RUTempo) return;

        const barra = criar("div", "retomar-barra");
        barra.setAttribute("role", "status");

        const quando = RUTempo.relativo(parada.data);
        barra.appendChild(criar("p", "", (retomando ? "Retomamos de onde você parou: " : "Você parou em ") +
            "“" + capitulo.titulo + "”" + (quando ? " · " + quando : "") + "."));

        const acoes = criar("div", "retomar-acoes");

        if (!retomando) {
            const continuar = criar("button", "btn-primary", "Continuar de onde parei");
            continuar.type = "button";
            continuar.addEventListener("click", function () {
                irPara(parada);
                barra.remove();
            });
            acoes.appendChild(continuar);
        }

        const fechar = criar("button", "btn-secondary", retomando ? "Ok" : "Ler do início");
        fechar.type = "button";
        fechar.addEventListener("click", function () { barra.remove(); });
        acoes.appendChild(fechar);

        barra.appendChild(acoes);
        document.getElementById("obra-sinopse").after(barra);
    }

    /* ---------- Carregar a obra ---------- */

    async function carregar() {
        const parametros = new URLSearchParams(window.location.search);
        const id = parametros.get("id");

        if (!id) {
            mensagem.textContent = "Obra não informada.";
            return;
        }

        mensagem.textContent = "Carregando...";

        try {
            const obra = await RUApi.buscar(id);
            obraAtual = obra;

            document.title = obra.titulo + " | Reading Universe";
            document.getElementById("obra-status").textContent =
                obra.status === "publicada" ? "OBRA PUBLICADA" : "RASCUNHO";
            document.getElementById("obra-titulo").textContent = obra.titulo;
            document.getElementById("obra-autor").textContent = "por " + obra.autorNome;
            document.getElementById("obra-sinopse").textContent = obra.sinopse;

            document.getElementById("obra-acoes").appendChild(RUFavoritos.botao(obra));

            if (obra.ehMinha) {
                linkEditar.href = "escrever_obra.html?id=" + encodeURIComponent(obra.id);
                linkEditar.hidden = false;
            }

            const area = document.getElementById("obra-capitulos");

            if (!obra.capitulos.length) {
                area.appendChild(criar("p", "mensagem", "Esta obra ainda não tem capítulos."));
            }

            obra.capitulos.forEach(function (capitulo) {
                const secao = criar("section", "capitulo");
                secao.dataset.capitulo = capitulo.id;

                secao.append(criar("h2", "", capitulo.titulo), criar("div", "capitulo-texto", capitulo.conteudo));
                area.appendChild(secao);
            });

            secoes = Array.from(area.querySelectorAll(".capitulo"));

            mensagem.textContent = "";
            artigo.hidden = false;

            const parada = obra.progresso;

            if (parada && secoes.some(function (s) { return s.dataset.capitulo === parada.capituloId; })) {
                ultimoSalvo = { capituloId: parada.capituloId, posicao: parada.posicao };

                if (parametros.get("retomar") === "1") {
                    window.requestAnimationFrame(function () { irPara(parada); });
                    montarAviso(parada, true);
                } else {
                    montarAviso(parada, false);
                }
            }

            window.addEventListener("scroll", agendar, { passive: true });
            document.addEventListener("visibilitychange", function () {
                if (document.visibilityState === "hidden") salvar();
            });
            window.addEventListener("pagehide", salvar);
        } catch (erro) {
            mensagem.textContent = erro.message;
        }
    }

    carregar();
})();
