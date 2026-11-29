/*
    Responsabilidade:
    Mostrar as obras acadêmicas indicadas pelo site (resumo + link da fonte).
    O site não guarda cópias dos arquivos: o botão abre a fonte oficial.
*/

(function () {
    "use strict";

    const lista = document.getElementById("lista-academico");
    const mensagem = document.getElementById("mensagem-academico");

    if (!lista || !window.RUApi) {
        return;
    }

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function criarCartao(obra) {
        const cartao = criar("article", "academic-card");

        const areas = criar("ul", "academic-tags");
        obra.areas.forEach(function (area) { areas.appendChild(criar("li", "", area)); });

        const dados = [obra.instituicao, obra.ano, obra.tipo, obra.paginas ? obra.paginas + " páginas" : null]
            .filter(Boolean).join(" · ");

        cartao.append(
            areas,
            criar("h3", "academic-title", obra.titulo),
            criar("p", "academic-meta", "por " + obra.autoria),
            criar("p", "academic-meta", dados),
            criar("h4", "academic-label", "Resumo"),
            criar("p", "academic-resumo", obra.resumo)
        );

        if (obra.topicos && obra.topicos.length) {
            const detalhes = criar("details", "academic-detalhes");
            detalhes.appendChild(criar("summary", "", "O que você vai encontrar"));

            const itens = criar("ul", "academic-topicos");
            obra.topicos.forEach(function (topico) {
                const item = criar("li");
                item.append(criar("strong", "", topico.titulo), criar("span", "", topico.detalhe));
                itens.appendChild(item);
            });

            detalhes.appendChild(itens);
            cartao.appendChild(detalhes);
        }

        const rodape = criar("div", "academic-rodape");

        // Só aceitamos links https vindos do servidor.
        if (obra.url && obra.url.startsWith("https://")) {
            const ler = criar("a", "btn-primary", "Ler na íntegra ➔");
            ler.href = obra.url;
            ler.target = "_blank";
            ler.rel = "noopener noreferrer";
            rodape.appendChild(ler);
        }

        rodape.appendChild(criar("p", "book-meta", "Fonte: " + obra.fonte + (obra.isbn ? " · ISBN " + obra.isbn : "")));
        cartao.appendChild(rodape);

        if (obra.direitos) {
            cartao.appendChild(criar("p", "academic-direitos", obra.direitos));
        }

        return cartao;
    }

    RUApi.academico().then(function (obras) {
        if (!obras.length) {
            mensagem.textContent = "Ainda não há obras acadêmicas indicadas.";
            return;
        }

        mensagem.remove();
        lista.append(...obras.map(criarCartao));
    }).catch(function (erro) {
        mensagem.textContent = erro.message;
    });
})();
