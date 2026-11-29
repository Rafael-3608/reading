/*
    Reading Universe
    Arquivo: servidor/servidor.js

    Responsabilidade:
    1) Servir o site (somente as pastas públicas).
    2) Oferecer a API (contas, obras e catálogo), conferindo quem está logado.

    Uso: npm start   →   http://localhost:3000
    Não precisa instalar nenhuma dependência (só o Node 18 ou mais novo).
*/

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const repo = require("./repositorio");
const livros = require("./livros");
const autenticacao = require("./autenticacao");
const acervo = require("./acervo");
const personagens = require("./personagens");
const { ErroHttp } = require("./erros");

const RAIZ = path.resolve(__dirname, "..");
const PORTA = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1"; // só este computador
const LIMITE_CORPO = 256 * 1024;
const LIMITE_OBRAS_POR_AUTOR = 50;
const LIMITE_CAPITULOS_POR_OBRA = 200;
const LIMITE_FOTO = 150 * 1024;
const LIMITE_FAVORITOS = 200;
const LIMITE_PROGRESSO = 100;

/* ------------------------------------------------------------------ */
/* Quem está logado? (cookie de sessão assinado, HttpOnly)             */
/* ------------------------------------------------------------------ */

async function identificar(req) {
    const id = autenticacao.lerToken(autenticacao.lerCookie(req));
    const usuario = id ? await repo.buscarUsuario(id) : null;

    if (!usuario) {
        throw new ErroHttp(401, "Faça login para continuar.");
    }

    return {
        id: usuario.id, nome: usuario.nome, email: usuario.email,
        avatar: usuario.avatar || null,
        favoritos: (usuario.favoritos || []).map(f => f.obraId),
        progresso: usuario.progresso || {}
    };
}

/* ------------------------------------------------------------------ */
/* Validação (o servidor nunca confia no que vem do navegador)         */
/* ------------------------------------------------------------------ */

function texto(valor, rotulo, minimo, maximo) {
    if (typeof valor !== "string") {
        throw new ErroHttp(400, rotulo + " inválido.");
    }

    const limpo = valor.trim();

    if (limpo.length < minimo || limpo.length > maximo) {
        throw new ErroHttp(400,
            rotulo + " deve ter entre " + minimo + " e " + maximo + " caracteres.");
    }

    return limpo;
}

function validarEmail(valor) {
    const email = typeof valor === "string" ? valor.trim().toLowerCase() : "";

    if (email.length > 120 || !/^[^\s@]{1,64}@[^\s@]{1,100}\.[^\s@]{2,}$/.test(email)) {
        throw new ErroHttp(400, "Informe um e-mail válido.");
    }

    return email;
}

function validarSenhaNova(valor) {
    if (typeof valor !== "string" || valor.length < 8 || valor.length > 128) {
        throw new ErroHttp(400, "A senha precisa ter entre 8 e 128 caracteres.");
    }

    return valor;
}

function lerCorpo(req) {
    return new Promise((resolver, rejeitar) => {
        const partes = [];
        let tamanho = 0;
        let estourou = false;

        req.on("data", (pedaco) => {
            if (estourou) return;
            tamanho += pedaco.length;

            if (tamanho > LIMITE_CORPO) {
                estourou = true;
                rejeitar(new ErroHttp(413, "Conteúdo grande demais."));
                return;
            }

            partes.push(pedaco);
        });

        req.on("end", () => {
            if (estourou) return;
            if (!partes.length) return resolver({});

            try {
                const json = JSON.parse(Buffer.concat(partes).toString("utf8"));
                resolver(json && typeof json === "object" && !Array.isArray(json) ? json : {});
            } catch (erro) {
                rejeitar(new ErroHttp(400, "JSON inválido."));
            }
        });

        req.on("error", rejeitar);
    });
}

/* ------------------------------------------------------------------ */
/* Regras de acesso e formato das respostas                            */
/* ------------------------------------------------------------------ */

// Leitura: dono ou (obra publicada). Edição: somente o dono.
async function obterObra(id, usuario, exigeDono) {
    const obra = await repo.buscar(id);

    if (!obra) throw new ErroHttp(404, "Obra não encontrada.");
    if (obra.autorId === usuario.id) return obra;
    if (exigeDono) throw new ErroHttp(403, "Você não pode alterar esta obra.");
    if (obra.status !== "publicada") throw new ErroHttp(404, "Obra não encontrada.");

    return obra;
}

// Nunca devolvemos o id do autor nem e-mails para outras pessoas.
function resumo(obra, usuario) {
    return {
        id: obra.id,
        titulo: obra.titulo,
        sinopse: obra.sinopse,
        status: obra.status,
        autorNome: obra.autorNome,
        totalCapitulos: obra.capitulos.length,
        dataAtualizacao: obra.dataAtualizacao,
        dataPublicacao: obra.dataPublicacao,
        ehMinha: obra.autorId === usuario.id,
        favorita: Array.isArray(usuario.favoritos) && usuario.favoritos.includes(obra.id)
    };
}

function completa(obra, usuario) {
    return {
        ...resumo(obra, usuario),
        progresso: (usuario.progresso && usuario.progresso[obra.id]) || null,
        capitulos: obra.capitulos.map(c => ({
            id: c.id, titulo: c.titulo, conteudo: c.conteudo, ordem: c.ordem
        }))
    };
}

const ROTAS = [
    ["GET", /^\/api\/obras\/publicadas$/, 200, async ({ usuario }) =>
        (await repo.listarPublicadas()).map(o => resumo(o, usuario))],

    ["GET", /^\/api\/obras\/minhas$/, 200, async ({ usuario }) =>
        (await repo.listarDoAutor(usuario.id)).map(o => resumo(o, usuario))],

    ["POST", /^\/api\/obras$/, 201, async ({ usuario, corpo }) => {
        const titulo = texto(corpo.titulo, "Título", 2, 100);
        const sinopse = texto(corpo.sinopse, "Sinopse", 10, 1000);

        if ((await repo.listarDoAutor(usuario.id)).length >= LIMITE_OBRAS_POR_AUTOR) {
            throw new ErroHttp(403, "Limite de obras atingido.");
        }

        const obra = await repo.criar({
            titulo, sinopse, autorId: usuario.id, autorNome: usuario.nome
        });

        return completa(obra, usuario);
    }],

    ["GET", /^\/api\/obras\/([\w-]+)$/, 200, async ({ usuario, params }) =>
        completa(await obterObra(params[0], usuario, false), usuario)],

    ["PUT", /^\/api\/obras\/([\w-]+)$/, 200, async ({ usuario, corpo, params }) => {
        await obterObra(params[0], usuario, true);

        const obra = await repo.atualizar(params[0], {
            titulo: texto(corpo.titulo, "Título", 2, 100),
            sinopse: texto(corpo.sinopse, "Sinopse", 10, 1000),
            autorNome: usuario.nome
        });

        return completa(obra, usuario);
    }],

    // Excluir a obra inteira (somente o autor).
    ["DELETE", /^\/api\/obras\/([\w-]+)$/, 200, async ({ usuario, params }) => {
        await obterObra(params[0], usuario, true);
        await repo.remover(params[0]);
        return { ok: true };
    }],

    ["POST", /^\/api\/obras\/([\w-]+)\/capitulos$/, 201, async ({ usuario, corpo, params }) => {
        const atual = await obterObra(params[0], usuario, true);

        if (atual.capitulos.length >= LIMITE_CAPITULOS_POR_OBRA) {
            throw new ErroHttp(403, "Limite de capítulos atingido.");
        }

        const obra = await repo.adicionarCapitulo(params[0], {
            titulo: texto(corpo.titulo, "Título do capítulo", 2, 100),
            conteudo: texto(corpo.conteudo, "Conteúdo", 1, 50000)
        });

        return completa(obra, usuario);
    }],

    // Editar um capítulo já salvo (somente o autor).
    ["PUT", /^\/api\/obras\/([\w-]+)\/capitulos\/([\w-]+)$/, 200, async ({ usuario, corpo, params }) => {
        const atual = await obterObra(params[0], usuario, true);

        if (!atual.capitulos.some(c => c.id === params[1])) {
            throw new ErroHttp(404, "Capítulo não encontrado.");
        }

        const obra = await repo.atualizarCapitulo(params[0], params[1], {
            titulo: texto(corpo.titulo, "Título do capítulo", 2, 100),
            conteudo: texto(corpo.conteudo, "Conteúdo", 1, 50000)
        });

        return completa(obra, usuario);
    }],

    ["DELETE", /^\/api\/obras\/([\w-]+)\/capitulos\/([\w-]+)$/, 200, async ({ usuario, params }) => {
        await obterObra(params[0], usuario, true);
        return completa(await repo.removerCapitulo(params[0], params[1]), usuario);
    }],

    // Perfil: foto (personagem ou arquivo enviado) e favoritos.
    ["GET", /^\/api\/perfil\/personagens$/, 200, async () => personagens.listar()],

    ["PUT", /^\/api\/perfil\/avatar$/, 200, async ({ usuario, corpo }) => {
        let avatar = null;

        if (corpo.tipo === "personagem") {
            if (typeof corpo.id !== "string" || !personagens.existe(corpo.id)) {
                throw new ErroHttp(400, "Personagem desconhecido.");
            }
            avatar = { tipo: "personagem", id: corpo.id };
        } else if (corpo.tipo !== "padrao") {
            throw new ErroHttp(400, "Tipo de avatar inválido.");
        }

        await repo.definirAvatar(usuario.id, avatar);
        await repo.apagarFoto(usuario.id);
        return { avatar };
    }],

    // O navegador já recorta e reduz a imagem (e assim tira dados como a
    // localização da câmera); o servidor confere de novo e só aceita JPEG pequeno.
    ["PUT", /^\/api\/perfil\/foto$/, 200, async ({ usuario, corpo }) => {
        const encontrou = typeof corpo.imagem === "string"
            ? corpo.imagem.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/)
            : null;
        const bytes = encontrou ? Buffer.from(encontrou[1], "base64") : null;

        if (!bytes || bytes.length < 200 || bytes.length > LIMITE_FOTO ||
            bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
            throw new ErroHttp(400, "Imagem inválida. Envie um arquivo PNG ou JPG.");
        }

        await repo.salvarFoto(usuario.id, bytes);

        const avatar = { tipo: "foto", versao: Date.now() };
        await repo.definirAvatar(usuario.id, avatar);
        return { avatar };
    }],

    ["GET", /^\/api\/favoritos$/, 200, async ({ usuario }) => {
        const dono = await repo.buscarUsuario(usuario.id);
        const lista = [];

        for (const favorito of (dono.favoritos || [])) {
            const obra = await repo.buscar(favorito.obraId);

            // Obra apagada ou despublicada some da lista (e volta se for republicada).
            if (obra && (obra.autorId === usuario.id || obra.status === "publicada")) {
                lista.push({ ...resumo(obra, usuario), favoritadaEm: favorito.data });
            }
        }

        return lista;
    }],

    ["PUT", /^\/api\/favoritos\/([\w-]+)$/, 200, async ({ usuario, params }) => {
        await obterObra(params[0], usuario, false);

        if (await repo.favoritar(usuario.id, params[0], LIMITE_FAVORITOS) === "limite") {
            throw new ErroHttp(403, "Limite de favoritos atingido.");
        }

        return { favorita: true };
    }],

    ["DELETE", /^\/api\/favoritos\/([\w-]+)$/, 200, async ({ usuario, params }) => {
        await repo.desfavoritar(usuario.id, params[0]);
        return { favorita: false };
    }],

    // Continuar lendo: onde o leitor parou em cada obra.
    ["GET", /^\/api\/progresso$/, 200, async ({ usuario }) => {
        const dono = await repo.buscarUsuario(usuario.id);
        const entradas = Object.entries(dono.progresso || {}).sort((a, b) => b[1].data.localeCompare(a[1].data));
        const lista = [];

        for (const [obraId, parada] of entradas) {
            const obra = await repo.buscar(obraId);

            // Obra apagada, sem capítulos ou despublicada some da lista.
            if (!obra || !obra.capitulos.length || !(obra.autorId === usuario.id || obra.status === "publicada")) continue;

            let indice = obra.capitulos.findIndex(c => c.id === parada.capituloId);
            const posicao = indice === -1 ? 0 : parada.posicao; // capítulo apagado: volta ao começo
            if (indice === -1) indice = 0;

            const total = obra.capitulos.length;

            lista.push({
                ...resumo(obra, usuario),
                progresso: {
                    capituloId: obra.capitulos[indice].id,
                    capituloTitulo: obra.capitulos[indice].titulo,
                    capituloOrdem: indice + 1,
                    totalCapitulos: total,
                    posicao,
                    percentual: Math.min(100, Math.round(((indice + posicao) / total) * 100)),
                    data: parada.data
                }
            });
        }

        return lista;
    }],

    ["PUT", /^\/api\/progresso\/([\w-]+)$/, 200, async ({ usuario, corpo, params }) => {
        const obra = await obterObra(params[0], usuario, false);

        if (typeof corpo.capituloId !== "string" || typeof corpo.posicao !== "number" ||
            !Number.isFinite(corpo.posicao) || !obra.capitulos.some(c => c.id === corpo.capituloId)) {
            throw new ErroHttp(400, "Posição de leitura inválida.");
        }

        const posicao = Math.round(Math.min(1, Math.max(0, corpo.posicao)) * 1000) / 1000;
        await repo.salvarProgresso(usuario.id, params[0], { capituloId: corpo.capituloId, posicao }, LIMITE_PROGRESSO);

        return { ok: true };
    }],

    ["DELETE", /^\/api\/progresso\/([\w-]+)$/, 200, async ({ usuario, params }) => {
        await repo.removerProgresso(usuario.id, params[0]);
        return { ok: true };
    }],

    // Obras acadêmicas indicadas pelo site (curadoria em servidor/acervo.js).
    ["GET", /^\/api\/academico$/, 200, async () => acervo.listar()],

    // Tirar a obra da vista dos leitores (volta a ser rascunho).
    ["POST", /^\/api\/obras\/([\w-]+)\/despublicar$/, 200, async ({ usuario, params }) => {
        const atual = await obterObra(params[0], usuario, true);

        if (atual.status !== "publicada") throw new ErroHttp(409, "Esta obra não está publicada.");

        return completa(await repo.despublicar(params[0]), usuario);
    }],

    // Catálogo de livros em português (Open Library), só para consulta.
    ["GET", /^\/api\/livros\/buscar$/, 200, async ({ consulta }) =>
        livros.buscar(consulta.get("q"), consulta.get("pagina"))],

    ["GET", /^\/api\/livros\/dicas$/, 200, async ({ consulta }) =>
        livros.dicas(consulta.get("kit"), consulta.get("pagina"))],

    ["POST", /^\/api\/obras\/([\w-]+)\/publicar$/, 200, async ({ usuario, params }) => {
        const atual = await obterObra(params[0], usuario, true);

        if (atual.status === "publicada") throw new ErroHttp(409, "Esta obra já está publicada.");
        if (!atual.capitulos.length) {
            throw new ErroHttp(400, "Adicione pelo menos um capítulo antes de publicar.");
        }

        return completa(await repo.publicar(params[0]), usuario);
    }]
];

// Pedidos que alteram dados só valem se vierem do próprio site.
function exigirOrigemConfiavel(req) {
    if (req.method === "GET" || req.method === "HEAD") return;

    if (req.headers["x-requested-with"] !== "ReadingUniverse") {
        throw new ErroHttp(403, "Pedido não autorizado.");
    }

    if (req.headers.origin) {
        let host = "";
        try { host = new URL(req.headers.origin).host; } catch (erro) { /* inválida */ }

        if (host !== req.headers.host) throw new ErroHttp(403, "Pedido não autorizado.");
    }
}

const DEZ_MINUTOS = 10 * 60 * 1000;
const QUINZE_MINUTOS = 15 * 60 * 1000;
const UMA_HORA = 60 * 60 * 1000;

async function tratarAuth(req, res, caminho) {
    const ip = req.socket.remoteAddress || "desconhecido";
    const seguro = Boolean(req.socket.encrypted) || req.headers["x-forwarded-proto"] === "https";

    if (req.method === "POST" && caminho === "/api/auth/cadastro") {
        if (autenticacao.contar("cadastro|" + ip, UMA_HORA) > 10) {
            throw new ErroHttp(429, "Muitos cadastros deste computador. Tente mais tarde.");
        }

        const corpo = await lerCorpo(req);
        const nome = texto(corpo.nome, "Nome", 2, 50);
        const email = validarEmail(corpo.email);
        const senha = validarSenhaNova(corpo.senha);

        const usuario = await repo.criarUsuario({ nome, email, senhaHash: await autenticacao.gerarHash(senha) });

        if (!usuario) throw new ErroHttp(409, "Este e-mail já está cadastrado.");

        res.setHeader("Set-Cookie", autenticacao.cookieDeSessao(autenticacao.criarToken(usuario.id), seguro));
        return enviarJson(res, 201, { id: usuario.id, nome: usuario.nome, email: usuario.email });
    }

    if (req.method === "POST" && caminho === "/api/auth/login") {
        const corpo = await lerCorpo(req);
        const email = typeof corpo.email === "string" ? corpo.email.trim().toLowerCase().slice(0, 120) : "";
        const senha = typeof corpo.senha === "string" ? corpo.senha.slice(0, 128) : "";

        const chaveConta = "login|" + ip + "|" + email;
        const chaveIp = "loginip|" + ip;

        if (autenticacao.consultar(chaveConta) >= 5 || autenticacao.consultar(chaveIp) >= 30) {
            throw new ErroHttp(429, "Muitas tentativas. Aguarde 15 minutos e tente de novo.");
        }

        const usuario = email ? await repo.buscarUsuarioPorEmail(email) : null;
        const hash = usuario ? usuario.senhaHash : await autenticacao.obterHashFalso();
        const confere = await autenticacao.conferirSenha(senha, hash);

        if (!usuario || !confere) {
            autenticacao.contar(chaveConta, QUINZE_MINUTOS);
            autenticacao.contar(chaveIp, QUINZE_MINUTOS);
            throw new ErroHttp(401, "E-mail ou senha incorretos.");
        }

        autenticacao.zerar(chaveConta);
        res.setHeader("Set-Cookie", autenticacao.cookieDeSessao(autenticacao.criarToken(usuario.id), seguro));
        return enviarJson(res, 200, { id: usuario.id, nome: usuario.nome, email: usuario.email });
    }

    if (req.method === "POST" && caminho === "/api/auth/sair") {
        res.setHeader("Set-Cookie", autenticacao.cookieDeSaida(seguro));
        return enviarJson(res, 200, { ok: true });
    }

    if (req.method === "GET" && caminho === "/api/auth/eu") {
        const usuario = await identificar(req);
        return enviarJson(res, 200, { id: usuario.id, nome: usuario.nome, email: usuario.email, avatar: usuario.avatar });
    }

    throw new ErroHttp(404, "Rota não encontrada.");
}

async function tratarApi(req, res, caminho) {
    exigirOrigemConfiavel(req);

    if (caminho.startsWith("/api/auth/")) {
        return tratarAuth(req, res, caminho);
    }

    // A foto de perfil é uma imagem (não JSON): só o dono a recebe.
    if (req.method === "GET" && caminho === "/api/perfil/foto") {
        const usuario = await identificar(req);
        const foto = await repo.lerFoto(usuario.id);

        if (!foto) throw new ErroHttp(404, "Sem foto de perfil.");

        res.writeHead(200, {
            "Content-Type": "image/jpeg",
            "Cache-Control": "private, max-age=86400",
            "Content-Security-Policy": "default-src 'none'"
        });
        return res.end(foto);
    }

    for (const [metodo, regex, statusOk, funcao] of ROTAS) {
        if (metodo !== req.method) continue;

        const encontrou = caminho.match(regex);
        if (!encontrou) continue;

        const usuario = await identificar(req);
        const comCorpo = metodo === "POST" || metodo === "PUT";
        const corpo = comCorpo ? await lerCorpo(req) : {};

        const consulta = new URL(req.url, "http://localhost").searchParams;
        const resultado = await funcao({ usuario, corpo, params: encontrou.slice(1), consulta });
        return enviarJson(res, statusOk, resultado);
    }

    throw new ErroHttp(404, "Rota não encontrada.");
}

function enviarJson(res, status, dados) {
    const corpo = JSON.stringify(dados);
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
    });
    res.end(corpo);
}

/* ------------------------------------------------------------------ */
/* Arquivos do site (lista de permissão: o resto nunca é entregue)     */
/* ------------------------------------------------------------------ */

const TIPOS = {
    ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".png": "image/png",
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
    ".svg": "image/svg+xml", ".ico": "image/x-icon"
};

// Pastas públicas. "servidor", "dados", "database", README etc. ficam de fora.
const PASTAS_PUBLICAS = new Set(["css", "js", "leitores", "obras", "assents", "assets", "imagens"]);

const CSP = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: https://images.unsplash.com https://covers.openlibrary.org https://archive.org https://*.archive.org",
    "connect-src 'self'",
    "object-src 'none'", "base-uri 'self'",
    "frame-ancestors 'none'", "form-action 'self'"
].join("; ");

function localizarArquivo(caminho) {
    let relativo;
    try { relativo = decodeURIComponent(caminho); } catch (erro) {
        throw new ErroHttp(400, "Endereço inválido.");
    }

    if (relativo.includes("\0")) throw new ErroHttp(400, "Endereço inválido.");

    let alvo = path.join(RAIZ, ...relativo.split("/").filter(Boolean));

    try {
        if (fs.statSync(alvo).isDirectory()) alvo = path.join(alvo, "index.html");
        alvo = fs.realpathSync(alvo); // resolve atalhos, maiúsculas e truques do Windows
    } catch (erro) {
        throw new ErroHttp(404, "Página não encontrada.");
    }

    const relacao = path.relative(RAIZ, alvo);
    if (!relacao || relacao.startsWith("..") || path.isAbsolute(relacao)) {
        throw new ErroHttp(404, "Página não encontrada.");
    }

    const partes = relacao.split(path.sep);
    const extensao = path.extname(alvo).toLowerCase();

    const naRaiz = partes.length === 1 && extensao === ".html";
    const emPastaPublica = partes.length > 1 && PASTAS_PUBLICAS.has(partes[0].toLowerCase());

    if (!(naRaiz || emPastaPublica) || !TIPOS[extensao]) {
        throw new ErroHttp(404, "Página não encontrada.");
    }

    return { alvo, extensao };
}

function servirArquivo(req, res, caminho) {
    const { alvo, extensao } = localizarArquivo(caminho);

    const cabecalhos = { "Content-Type": TIPOS[extensao] };
    if (extensao === ".html") cabecalhos["Content-Security-Policy"] = CSP;

    res.writeHead(200, cabecalhos);

    if (req.method === "HEAD") return res.end();
    fs.createReadStream(alvo).pipe(res);
}

/* ------------------------------------------------------------------ */

const servidor = http.createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");

    let caminho = "/";

    try {
        caminho = new URL(req.url, "http://localhost").pathname;
    } catch (erro) {
        res.writeHead(400);
        return res.end("Endereço inválido.");
    }

    try {
        if (caminho.startsWith("/api/")) {
            await tratarApi(req, res, caminho);
        } else if (req.method === "GET" || req.method === "HEAD") {
            servirArquivo(req, res, caminho);
        } else {
            throw new ErroHttp(405, "Método não permitido.");
        }
    } catch (erro) {
        const conhecido = erro instanceof ErroHttp;

        if (!conhecido) console.error("Erro inesperado:", erro);
        if (res.headersSent) return res.end();

        const status = conhecido ? erro.status : 500;
        const mensagem = conhecido ? erro.message : "Erro interno do servidor.";

        if (caminho.startsWith("/api/")) {
            enviarJson(res, status, { erro: mensagem });
        } else {
            res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
            res.end(mensagem);
        }
    }
});

servidor.listen(PORTA, HOST, () => {
    console.log("Reading Universe rodando em http://" + (HOST === "127.0.0.1" ? "localhost" : HOST) + ":" + PORTA);
    if (!livros.IDENTIFICADO) {
        console.warn("DICA: coloque seu e-mail em servidor/livros.js (CONTATO) para o catálogo de livros usar o limite maior.");
    }
});
