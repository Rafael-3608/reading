/*
    Reading Universe
    Arquivo: api.js

    Responsabilidade:
    Conversar com o servidor. O login fica num cookie que o JavaScript não
    consegue ler; o servidor confere quem é a pessoa e o que ela pode fazer.
    Nenhuma obra nem senha é guardada no navegador.
*/

const RUApi = (() => {

    async function chamar(metodo, caminho, corpo, opcoes) {
        let resposta;

        try {
            resposta = await fetch("/api" + caminho, {
                method: metodo,
                credentials: "same-origin",
                keepalive: Boolean(opcoes && opcoes.keepalive), // deixa salvar ao fechar a página
                headers: {
                    "Content-Type": "application/json",
                    "X-Requested-With": "ReadingUniverse"
                },
                body: corpo ? JSON.stringify(corpo) : undefined
            });
        } catch (erro) {
            throw new Error("Não foi possível falar com o servidor. Inicie-o com: npm start");
        }

        let json = null;

        try {
            json = await resposta.json();
        } catch (erro) {
            json = null;
        }

        if (!resposta.ok) {
            const falha = new Error(
                (json && json.erro) ||
                (resposta.status === 404
                    ? "Servidor não encontrado. Inicie-o com: npm start"
                    : "Erro ao comunicar com o servidor.")
            );
            falha.status = resposta.status;
            throw falha;
        }

        return json;
    }

    const id = (valor) => encodeURIComponent(valor);

    // Quem está logado agora? Devolve o usuário ou null.
    async function eu() {
        try {
            return await chamar("GET", "/auth/eu");
        } catch (erro) {
            if (erro.status === 401) return null;
            throw erro;
        }
    }

    return Object.freeze({
        cadastrar: (dados) => chamar("POST", "/auth/cadastro", dados),
        entrar: (dados) => chamar("POST", "/auth/login", dados),
        sair: () => chamar("POST", "/auth/sair"),
        eu: eu,
        publicadas: () => chamar("GET", "/obras/publicadas"),
        minhas: () => chamar("GET", "/obras/minhas"),
        buscar: (obraId) => chamar("GET", "/obras/" + id(obraId)),
        criar: (dados) => chamar("POST", "/obras", dados),
        atualizar: (obraId, dados) => chamar("PUT", "/obras/" + id(obraId), dados),
        adicionarCapitulo: (obraId, dados) =>
            chamar("POST", "/obras/" + id(obraId) + "/capitulos", dados),
        removerCapitulo: (obraId, capituloId) =>
            chamar("DELETE", "/obras/" + id(obraId) + "/capitulos/" + id(capituloId)),
        remover: (obraId) => chamar("DELETE", "/obras/" + id(obraId)),
        atualizarCapitulo: (obraId, capituloId, dados) =>
            chamar("PUT", "/obras/" + id(obraId) + "/capitulos/" + id(capituloId), dados),
        despublicar: (obraId) => chamar("POST", "/obras/" + id(obraId) + "/despublicar"),
        personagens: () => chamar("GET", "/perfil/personagens"),
        definirAvatar: (dados) => chamar("PUT", "/perfil/avatar", dados),
        enviarFoto: (imagem) => chamar("PUT", "/perfil/foto", { imagem: imagem }),
        favoritas: () => chamar("GET", "/favoritos"),
        favoritar: (obraId) => chamar("PUT", "/favoritos/" + id(obraId)),
        desfavoritar: (obraId) => chamar("DELETE", "/favoritos/" + id(obraId)),
        progressos: () => chamar("GET", "/progresso"),
        salvarProgresso: (obraId, dados) => chamar("PUT", "/progresso/" + id(obraId), dados, { keepalive: true }),
        limparProgresso: (obraId) => chamar("DELETE", "/progresso/" + id(obraId)),
        academico: () => chamar("GET", "/academico"),
        buscarLivros: (texto, pagina) =>
            chamar("GET", "/livros/buscar?q=" + encodeURIComponent(texto) + "&pagina=" + (pagina || 1)),
        dicasLivros: (kit, pagina) =>
            chamar("GET", "/livros/dicas?kit=" + encodeURIComponent(kit) + "&pagina=" + (pagina || 1)),
        publicar: (obraId) => chamar("POST", "/obras/" + id(obraId) + "/publicar")
    });

})();

window.RUApi = RUApi;
