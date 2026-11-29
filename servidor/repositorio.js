/*
    Reading Universe
    Arquivo: servidor/repositorio.js

    Responsabilidade:
    Guardar e consultar USUÁRIOS e OBRAS. É o ÚNICO arquivo que sabe ONDE
    os dados ficam (hoje: arquivos JSON na pasta servidor/dados).

    Quando você terminar o modelo físico, troque o conteúdo deste arquivo
    por consultas ao PostgreSQL mantendo as mesmas funções (usuarios e
    obras viram tabelas) e o resto do projeto continua funcionando.
*/

"use strict";

const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const PASTA_FOTOS = path.join(__dirname, "dados", "fotos");
const ID_VALIDO = /^[0-9a-f-]{36}$/; // só ids gerados por nós (evita caminhos estranhos)

// Um "armazém" é um arquivo JSON com uma lista, gravado uma operação por vez.
function criarArmazem(nomeDoArquivo) {
    const arquivo = path.join(__dirname, "dados", nomeDoArquivo);
    let itens = null;
    let fila = Promise.resolve();

    async function carregar() {
        if (itens) return;

        try {
            const lido = JSON.parse(await fs.readFile(arquivo, "utf8"));
            itens = Array.isArray(lido) ? lido : [];
        } catch (erro) {
            itens = [];
        }
    }

    async function gravar() {
        await fs.mkdir(path.dirname(arquivo), { recursive: true });
        const temporario = arquivo + ".tmp";
        await fs.writeFile(temporario, JSON.stringify(itens, null, 2), { encoding: "utf8", mode: 0o600 });
        await fs.rename(temporario, arquivo); // troca atômica: nunca fica pela metade
    }

    // Leitura: devolve cópias, nunca o objeto interno.
    async function ler(funcao) {
        await fila;
        await carregar();
        return structuredClone(funcao(itens));
    }

    // Alteração: uma de cada vez, gravando em disco ao final.
    function alterar(funcao) {
        const execucao = fila.then(async () => {
            await carregar();
            const resultado = funcao(itens);
            await gravar();
            return structuredClone(resultado);
        });

        fila = execucao.catch(() => {});
        return execucao;
    }

    return { ler, alterar };
}

const obras = criarArmazem("obras.json");
const usuarios = criarArmazem("usuarios.json");

const agora = () => new Date().toISOString();

/* ------------------------------ Usuários ------------------------------ */

const buscarUsuario = (id) => usuarios.ler(todos => todos.find(u => u.id === id) || null);

const buscarUsuarioPorEmail = (email) =>
    usuarios.ler(todos => todos.find(u => u.email === email) || null);

// Devolve null se o e-mail já existir (checado dentro da gravação, sem corrida).
const criarUsuario = ({ nome, email, senhaHash }) =>
    usuarios.alterar(todos => {
        if (todos.some(u => u.email === email)) return null;

        const usuario = { id: crypto.randomUUID(), nome, email, senhaHash, avatar: null, favoritos: [], progresso: {}, dataCriacao: agora() };
        todos.push(usuario);
        return usuario;
    });

const definirAvatar = (id, avatar) =>
    usuarios.alterar(todos => {
        const usuario = todos.find(u => u.id === id);
        if (!usuario) return null;
        usuario.avatar = avatar;
        return usuario;
    });

// Favoritos ficam do mais novo para o mais antigo. Devolve "limite" se passou do máximo.
const favoritar = (id, obraId, limite) =>
    usuarios.alterar(todos => {
        const usuario = todos.find(u => u.id === id);
        if (!usuario) return null;

        usuario.favoritos = usuario.favoritos || [];

        if (!usuario.favoritos.some(f => f.obraId === obraId)) {
            if (usuario.favoritos.length >= limite) return "limite";
            usuario.favoritos.unshift({ obraId, data: agora() });
        }

        return usuario;
    });

const desfavoritar = (id, obraId) =>
    usuarios.alterar(todos => {
        const usuario = todos.find(u => u.id === id);
        if (!usuario) return null;
        usuario.favoritos = (usuario.favoritos || []).filter(f => f.obraId !== obraId);
        return usuario;
    });

// Onde cada leitor parou em cada obra: { obraId: { capituloId, posicao, data } }.
const salvarProgresso = (id, obraId, { capituloId, posicao }, limite) =>
    usuarios.alterar(todos => {
        const usuario = todos.find(u => u.id === id);
        if (!usuario || !ID_VALIDO.test(obraId)) return null;

        usuario.progresso = usuario.progresso || {};
        usuario.progresso[obraId] = { capituloId, posicao, data: agora() };

        const chaves = Object.keys(usuario.progresso);

        if (chaves.length > limite) {
            chaves.sort((a, b) => usuario.progresso[a].data.localeCompare(usuario.progresso[b].data));
            chaves.slice(0, chaves.length - limite).forEach(k => delete usuario.progresso[k]);
        }

        return usuario;
    });

const removerProgresso = (id, obraId) =>
    usuarios.alterar(todos => {
        const usuario = todos.find(u => u.id === id);
        if (!usuario || !ID_VALIDO.test(obraId)) return null;
        if (usuario.progresso) delete usuario.progresso[obraId];
        return usuario;
    });

/* ----------------------------- Foto de perfil ---------------------------- */

async function salvarFoto(id, bytes) {
    if (!ID_VALIDO.test(id)) throw new Error("id inválido");
    await fs.mkdir(PASTA_FOTOS, { recursive: true });
    const arquivo = path.join(PASTA_FOTOS, id + ".jpg");
    await fs.writeFile(arquivo + ".tmp", bytes, { mode: 0o600 });
    await fs.rename(arquivo + ".tmp", arquivo);
}

async function lerFoto(id) {
    if (!ID_VALIDO.test(id)) return null;
    try {
        return await fs.readFile(path.join(PASTA_FOTOS, id + ".jpg"));
    } catch (erro) {
        return null;
    }
}

async function apagarFoto(id) {
    if (!ID_VALIDO.test(id)) return;
    await fs.rm(path.join(PASTA_FOTOS, id + ".jpg"), { force: true });
}

/* -------------------------------- Obras ------------------------------- */

const listarPublicadas = () =>
    obras.ler(todas => todas
        .filter(o => o.status === "publicada")
        .sort((a, b) => (b.dataPublicacao || "").localeCompare(a.dataPublicacao || "")));

const listarDoAutor = (autorId) =>
    obras.ler(todas => todas
        .filter(o => o.autorId === autorId)
        .sort((a, b) => b.dataAtualizacao.localeCompare(a.dataAtualizacao)));

const buscar = (id) => obras.ler(todas => todas.find(o => o.id === id) || null);

const criar = ({ titulo, sinopse, autorId, autorNome }) =>
    obras.alterar(todas => {
        const obra = {
            id: crypto.randomUUID(), autorId, autorNome, titulo, sinopse,
            status: "rascunho", capitulos: [],
            dataCriacao: agora(), dataAtualizacao: agora(), dataPublicacao: null
        };
        todas.push(obra);
        return obra;
    });

const atualizar = (id, { titulo, sinopse, autorNome }) =>
    obras.alterar(todas => {
        const obra = todas.find(o => o.id === id);
        if (!obra) return null;
        Object.assign(obra, { titulo, sinopse, autorNome, dataAtualizacao: agora() });
        return obra;
    });

const adicionarCapitulo = (id, { titulo, conteudo }) =>
    obras.alterar(todas => {
        const obra = todas.find(o => o.id === id);
        if (!obra) return null;
        obra.capitulos.push({
            id: crypto.randomUUID(), titulo, conteudo,
            ordem: obra.capitulos.length + 1, dataCriacao: agora()
        });
        obra.dataAtualizacao = agora();
        return obra;
    });

const removerCapitulo = (id, capituloId) =>
    obras.alterar(todas => {
        const obra = todas.find(o => o.id === id);
        if (!obra) return null;
        obra.capitulos = obra.capitulos
            .filter(c => c.id !== capituloId)
            .map((c, indice) => ({ ...c, ordem: indice + 1 }));
        obra.dataAtualizacao = agora();
        return obra;
    });

const remover = (id) =>
    obras.alterar(todas => {
        const posicao = todas.findIndex(o => o.id === id);
        if (posicao === -1) return false;
        todas.splice(posicao, 1);
        return true;
    });

const atualizarCapitulo = (id, capituloId, { titulo, conteudo }) =>
    obras.alterar(todas => {
        const obra = todas.find(o => o.id === id);
        const capitulo = obra && obra.capitulos.find(c => c.id === capituloId);
        if (!capitulo) return null;
        Object.assign(capitulo, { titulo, conteudo });
        obra.dataAtualizacao = agora();
        return obra;
    });

const despublicar = (id) =>
    obras.alterar(todas => {
        const obra = todas.find(o => o.id === id);
        if (!obra) return null;
        obra.status = "rascunho";
        obra.dataPublicacao = null;
        obra.dataAtualizacao = agora();
        return obra;
    });

const publicar = (id) =>
    obras.alterar(todas => {
        const obra = todas.find(o => o.id === id);
        if (!obra) return null;
        obra.status = "publicada";
        obra.dataPublicacao = agora();
        obra.dataAtualizacao = agora();
        return obra;
    });

module.exports = {
    buscarUsuario, buscarUsuarioPorEmail, criarUsuario,
    definirAvatar, favoritar, desfavoritar, salvarProgresso, removerProgresso, salvarFoto, lerFoto, apagarFoto,
    listarPublicadas, listarDoAutor, buscar, criar,
    atualizar, adicionarCapitulo, atualizarCapitulo, removerCapitulo,
    publicar, despublicar, remover
};
