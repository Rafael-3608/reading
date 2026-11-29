/*
    Reading Universe
    Arquivo: servidor/livros.js

    Responsabilidade:
    Buscar livros EM PORTUGUÊS no catálogo da Open Library.

    - Só o servidor fala com a Open Library (o navegador não consegue
      enviar o cabeçalho User-Agent que eles pedem).
    - Guarda as respostas em cache e respeita o limite de uso.
    - Os livros do catálogo NÃO são gravados no nosso armazenamento:
      são só uma vitrine (capa, título, autor, ano e link).
*/

"use strict";

const { ErroHttp } = require("./erros");

/* ------------------------------------------------------------------ */
/* >>> COLOQUE SEU E-MAIL AQUI (ou use a variável OPENLIBRARY_CONTATO) */
/* A Open Library pede um contato para identificar o app. Com ele o    */
/* limite sobe de 1 para 3 buscas por segundo.                         */
/* ------------------------------------------------------------------ */
const CONTATO = process.env.OPENLIBRARY_CONTATO || "COLE_SEU_EMAIL_AQUI";

const URL_BUSCA = process.env.OPENLIBRARY_URL || "https://openlibrary.org/search.json";
const IDENTIFICADO = !CONTATO.startsWith("COLE_") && CONTATO.includes("@");
const USER_AGENT = "ReadingUniverse/1.0 (" + (IDENTIFICADO ? CONTATO : "projeto de estudo") + ")";

const INTERVALO_MS = IDENTIFICADO ? 400 : 1100; // entre buscas ao catálogo
const MAX_FILA = 6;                              // buscas esperando a vez
const POR_PAGINA = 12;
const MAX_PAGINA = 20;
const CACHE_MS = 60 * 60 * 1000;                 // 1 hora
const MAX_CACHE = 300;

// Cada kit temático vira uma busca por assunto (sempre só em português).
const ASSUNTOS_DOS_KITS = {
    reading_universe: "subject:fiction",
    explorador_cosmico: 'subject:"science fiction"',
    biblioteca_classica: "subject:classics",
    romantico: "subject:romance",
    terror: "subject:horror"
};

const cache = new Map();      // endereço -> { dados, expira }
const emAndamento = new Map(); // endereço -> promessa (evita pedidos repetidos juntos)
let proximaVez = 0;

const dormir = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

async function esperarVez() {
    const agora = Date.now();

    if (proximaVez - agora > MAX_FILA * INTERVALO_MS) {
        throw new ErroHttp(429, "Muitas buscas seguidas. Aguarde um instante.");
    }

    const minhaVez = Math.max(agora, proximaVez);
    proximaVez = minhaVez + INTERVALO_MS;

    if (minhaVez > agora) {
        await dormir(minhaVez - agora);
    }
}

function guardarNoCache(chave, dados) {
    if (cache.size >= MAX_CACHE) {
        cache.delete(cache.keys().next().value); // remove o mais antigo
    }
    cache.set(chave, { dados, expira: Date.now() + CACHE_MS });
}

// Só deixamos passar campos conhecidos e validados.
function normalizar(doc) {
    if (!doc || typeof doc !== "object") return null;

    const chave = typeof doc.key === "string" && /^\/works\/OL\d+W$/.test(doc.key) ? doc.key : null;
    if (!chave || typeof doc.title !== "string" || !doc.title.trim()) return null;

    const capaId = Number.isInteger(doc.cover_i) && doc.cover_i > 0 ? doc.cover_i : null;

    return {
        id: chave.slice("/works/".length),
        titulo: doc.title.trim().slice(0, 200),
        autores: Array.isArray(doc.author_name)
            ? doc.author_name.filter((a) => typeof a === "string").slice(0, 3).map((a) => a.slice(0, 80))
            : [],
        ano: Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null,
        capa: capaId ? "https://covers.openlibrary.org/b/id/" + capaId + "-M.jpg" : null,
        link: "https://openlibrary.org" + chave
    };
}

async function pedirAoCatalogo(endereco, pagina) {
    await esperarVez();

    let resposta;

    try {
        resposta = await fetch(endereco, {
            headers: { "User-Agent": USER_AGENT, "Accept": "application/json" },
            signal: AbortSignal.timeout(8000)
        });
    } catch (erro) {
        throw new ErroHttp(502, "O catálogo de livros não respondeu. Tente novamente.");
    }

    if (resposta.status === 429) {
        throw new ErroHttp(429, "O catálogo pediu uma pausa. Tente de novo em instantes.");
    }

    if (!resposta.ok) {
        throw new ErroHttp(502, "O catálogo de livros está indisponível agora.");
    }

    let json;

    try {
        json = await resposta.json();
    } catch (erro) {
        throw new ErroHttp(502, "Resposta inesperada do catálogo de livros.");
    }

    const docs = Array.isArray(json.docs) ? json.docs : [];
    const total = Number.isInteger(json.numFound) ? json.numFound
        : Number.isInteger(json.num_found) ? json.num_found : docs.length;

    return {
        livros: docs.map(normalizar).filter(Boolean),
        total,
        pagina,
        temMais: pagina * POR_PAGINA < total
    };
}

async function consultar(consultaSolr, pagina) {
    const endereco = new URL(URL_BUSCA);
    endereco.search = new URLSearchParams({
        q: consultaSolr + " language:por",   // <- só livros com edição em português
        fields: "key,title,author_name,cover_i,first_publish_year",
        lang: "pt",
        limit: String(POR_PAGINA),
        page: String(pagina)
    }).toString();

    const chave = endereco.toString();

    const guardado = cache.get(chave);
    if (guardado && guardado.expira > Date.now()) return guardado.dados;

    if (!emAndamento.has(chave)) {
        const promessa = pedirAoCatalogo(chave, pagina)
            .then((dados) => { guardarNoCache(chave, dados); return dados; })
            .finally(() => emAndamento.delete(chave));
        emAndamento.set(chave, promessa);
    }

    return emAndamento.get(chave);
}

function lerPagina(valor) {
    const numero = parseInt(valor, 10);
    return Math.min(MAX_PAGINA, Math.max(1, Number.isInteger(numero) ? numero : 1));
}

// Busca digitada pela pessoa. Tira símbolos que têm função especial na busca.
function buscar(texto, pagina) {
    const termo = String(texto || "")
        .replace(/[^\p{L}\p{N}\s'’.,-]/gu, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 100);

    if (termo.length < 2) {
        throw new ErroHttp(400, "Digite pelo menos 2 letras para buscar.");
    }

    return consultar(termo, lerPagina(pagina));
}

// Sugestões de acordo com o kit temático escolhido.
function dicas(kit, pagina) {
    const assunto = ASSUNTOS_DOS_KITS[kit];

    if (!assunto || !Object.prototype.hasOwnProperty.call(ASSUNTOS_DOS_KITS, kit)) {
        throw new ErroHttp(400, "Kit desconhecido.");
    }

    return consultar(assunto, lerPagina(pagina));
}

module.exports = { buscar, dicas, IDENTIFICADO };
