/*
    Responsabilidade:
    "Continuar lendo": lista as histórias em andamento, mostra onde o leitor
    parou e leva direto àquele ponto. Também destaca a última na tela Início.
*/

(function () {
    "use strict";

    const lista = document.getElementById("lista-continuar");
    const mensagem = document.getElementById("mensagem-continuar");
    const destaque = document.getElementById("continuar-inicio");

    if (!lista || !mensagem || !window.RUApi || !window.RUTempo) {
        return;
    }

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function enderecoDaLeitura(obra) {
        return "../obras/visualizar-obra.html?id=" + encodeURIComponent(obra.id) + "&retomar=1";
    }

    function descricao(obra) {
        const p = obra.progresso;
        return "Capítulo " + p.capituloOrdem + " de " + p.totalCapitulos + " · " + RUTempo.relativo(p.data);
    }

    function criarCartao(obra) {
        const p = obra.progresso;
        const cartao = criar("article", "continuar-card");

        const trilho = criar("div", "progresso-trilho");
        trilho.setAttribute("role", "progressbar");
        trilho.setAttribute("aria-valuemin", "0");
        trilho.setAttribute("aria-valuemax", "100");
        trilho.setAttribute("aria-valuenow", String(p.percentual));
        trilho.setAttribute("aria-label", "Progresso de leitura");

        const barra = criar("div", "progresso-barra");
        barra.style.width = p.percentual + "%";
        trilho.appendChild(barra);

        const continuar = criar("a", "btn-primary", "Continuar de onde parei ➔");
        continuar.href = enderecoDaLeitura(obra);

        const remover = criar("button", "btn-secondary", "Tirar da lista");
        remover.type = "button";
        remover.addEventListener("click", async function () {
            remover.disabled = true;

            try {
                await RUApi.limparProgresso(obra.id);
                carregar();
            } catch (erro) {
                remover.disabled = false;
                window.alert(erro.message);
            }
        });

        const acoes = criar("div", "book-actions");
        acoes.append(continuar, remover);

        cartao.append(
            criar("span", "book-status", obra.ehMinha ? "Minha obra" : "por " + obra.autorNome),
            criar("h3", "book-title", obra.titulo),
            criar("p", "book-meta", "Parou em “" + p.capituloTitulo + "”"),
            trilho,
            criar("p", "book-meta", descricao(obra) + " · " + p.percentual + "% lido"),
            acoes
        );

        return cartao;
    }

    function montarDestaque(obra) {
        if (!destaque) return;

        const continuar = criar("a", "btn-primary", "Continuar de onde parei ➔");
        continuar.href = enderecoDaLeitura(obra);

        const texto = criar("div", "continuar-texto");
        texto.append(
            criar("span", "continuar-rotulo", "Continue de onde parou"),
            criar("strong", "", obra.titulo),
            criar("small", "", "“" + obra.progresso.capituloTitulo + "” · " + descricao(obra))
        );

        destaque.replaceChildren(texto, continuar);
        destaque.hidden = false;
    }

    async function carregar() {
        try {
            const obras = await RUApi.progressos();

            if (!obras.length) {
                lista.replaceChildren(mensagem);
                mensagem.textContent = "Você ainda não começou nenhuma leitura. Abra uma história e, quando voltar, ela aparecerá aqui.";
                if (destaque) destaque.hidden = true;
                return;
            }

            lista.replaceChildren(...obras.map(criarCartao));
            montarDestaque(obras[0]);
        } catch (erro) {
            lista.replaceChildren(mensagem);
            mensagem.textContent = erro.message;
        }
    }

    carregar();
})();
