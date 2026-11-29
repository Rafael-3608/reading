/*
    Responsabilidade:
    Lumina Bot: assistente simples com respostas prontas.
    As mensagens são inseridas como texto (nunca como HTML).
*/

(function () {
    "use strict";

    const chat = document.getElementById("meuChat");
    const abrir = document.getElementById("btn-chat");
    const fechar = document.getElementById("btn-fechar-chat");
    const mensagens = document.getElementById("mensagens");
    const formulario = document.getElementById("form-chat");
    const entrada = document.getElementById("entrada");

    if (!chat || !abrir || !formulario) {
        return;
    }

    function normalizar(texto) {
        return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    function tem(texto, palavras) {
        return palavras.some(function (palavra) {
            return new RegExp("\\b" + palavra).test(texto);
        });
    }

    function responder(pergunta) {
        const texto = normalizar(pergunta);

        if (tem(texto, ["ola", "oi\\b", "hey", "bom dia", "boa tarde", "boa noite"])) {
            return "Olá, explorador das estrelas! 🌌 Como posso te ajudar na sua jornada literária hoje?";
        }

        if (tem(texto, ["livro", "recomendados", "indica", "ler\\b", "historia"])) {
            return "O universo literário é vasto! Veja o Catálogo de livros (livros em português, com dicas do seu kit) e a seção Explorar histórias, com obras de outros autores. Tem algum gênero específico que te fascina?";
        }

        if (tem(texto, ["autor", "escrever", "publica", "conto", "capitulo"])) {
            return "Escrever é o seu santuário criativo! ✍️ Clique em Escrever uma obra, salve o rascunho, adicione capítulos e publique quando estiver pronto.";
        }

        if (tem(texto, ["site", "plataforma", "reading universe", "funciona", "kit", "tema"])) {
            return "O Reading Universe conecta leitores e escritores apaixonados por literatura. Troque o kit temático no topo da página para mudar o banner e o seu avatar!";
        }

        if (tem(texto, ["obrigado", "valeu", "brigado"])) {
            return "Por nada! Estou sempre por aqui para iluminar suas leituras. Boa jornada cósmica! ✨";
        }

        return "Que pergunta instigante! Meu foco é guiar sua jornada entre livros, autores e histórias. Pergunte sobre dicas de leitura ou sobre como escrever e publicar! 📚🚀";
    }

    function adicionar(autor, texto) {
        const balao = document.createElement("div");
        balao.className = "mensagem " + autor;

        const nome = document.createElement("b");
        nome.textContent = autor === "usuario" ? "Você: " : "Lumina Bot: ";

        balao.append(nome, document.createTextNode(texto));
        mensagens.appendChild(balao);
        mensagens.scrollTop = mensagens.scrollHeight;

        return balao;
    }

    function alternar(mostrar) {
        chat.hidden = !mostrar;
        abrir.setAttribute("aria-expanded", String(mostrar));
        if (mostrar) entrada.focus();
    }

    abrir.addEventListener("click", function () { alternar(chat.hidden); });
    fechar.addEventListener("click", function () { alternar(false); });

    formulario.addEventListener("submit", function (evento) {
        evento.preventDefault();

        const pergunta = entrada.value.trim();
        if (!pergunta) return;

        adicionar("usuario", pergunta);
        entrada.value = "";

        const carregando = adicionar("bot", "Consultando os alfarrábios estelares...");

        window.setTimeout(function () {
            carregando.remove();
            adicionar("bot", responder(pergunta));
        }, 800);
    });

    adicionar("bot", "Olá! Como posso te ajudar na sua leitura hoje?");
})();
