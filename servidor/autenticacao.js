/*
    Reading Universe
    Arquivo: servidor/autenticacao.js

    Responsabilidade:
    Senhas e sessões, sem nenhuma biblioteca externa.

    - Senha: nunca é guardada. Só o hash (scrypt + sal aleatório).
    - Sessão: um cookie HttpOnly assinado (HMAC) que o JavaScript do
      site não consegue ler. Vale 7 dias.
    - Limite de tentativas para frear adivinhação de senha.
*/

"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);

const NOME_DO_COOKIE = "ru_sessao";
const DURACAO_MS = 7 * 24 * 60 * 60 * 1000;

/* ------------------- Segredo que assina as sessões -------------------- */
// Criado sozinho na primeira execução e guardado em servidor/dados/segredo.key
// (esse arquivo nunca é entregue ao navegador e não vai para o Git).

function carregarSegredo() {
    if (process.env.SEGREDO_SESSAO && process.env.SEGREDO_SESSAO.length >= 32) {
        return Buffer.from(process.env.SEGREDO_SESSAO, "utf8");
    }

    const arquivo = path.join(__dirname, "dados", "segredo.key");

    try {
        const lido = fs.readFileSync(arquivo, "utf8").trim();
        if (/^[0-9a-f]{64}$/.test(lido)) return Buffer.from(lido, "hex");
    } catch (erro) { /* ainda não existe: cria abaixo */ }

    const novo = crypto.randomBytes(32);
    fs.mkdirSync(path.dirname(arquivo), { recursive: true });
    fs.writeFileSync(arquivo, novo.toString("hex"), { mode: 0o600 });
    return novo;
}

const SEGREDO = carregarSegredo();

/* ------------------------------ Senhas -------------------------------- */

async function gerarHash(senha) {
    const sal = crypto.randomBytes(16);
    const chave = await scrypt(senha.normalize("NFKC"), sal, 64);
    return "scrypt$" + sal.toString("hex") + "$" + chave.toString("hex");
}

async function conferirSenha(senha, guardado) {
    const [tipo, salHex, hashHex] = String(guardado || "").split("$");

    if (tipo !== "scrypt" || !salHex || !hashHex) return false;

    const esperado = Buffer.from(hashHex, "hex");
    const calculado = await scrypt(senha.normalize("NFKC"), Buffer.from(salHex, "hex"), esperado.length);

    return crypto.timingSafeEqual(calculado, esperado);
}

// Hash "de mentira" para gastar o mesmo tempo quando o e-mail não existe
// (assim ninguém descobre quais e-mails têm conta pelo tempo da resposta).
let hashFalso = null;
async function obterHashFalso() {
    if (!hashFalso) hashFalso = await gerarHash("senha-de-mentira-" + crypto.randomUUID());
    return hashFalso;
}

/* ------------------------------ Sessões ------------------------------- */

function assinar(carga) {
    return crypto.createHmac("sha256", SEGREDO).update(carga).digest();
}

function criarToken(usuarioId) {
    const carga = Buffer.from(JSON.stringify({ u: usuarioId, e: Date.now() + DURACAO_MS })).toString("base64url");
    return carga + "." + assinar(carga).toString("base64url");
}

// Devolve o id do usuário, ou null se o token for falso, adulterado ou vencido.
function lerToken(token) {
    if (typeof token !== "string" || token.length > 600) return null;

    const [carga, assinatura] = token.split(".");
    if (!carga || !assinatura) return null;

    const recebida = Buffer.from(assinatura, "base64url");
    const esperada = assinar(carga);

    if (recebida.length !== esperada.length || !crypto.timingSafeEqual(recebida, esperada)) return null;

    try {
        const dados = JSON.parse(Buffer.from(carga, "base64url").toString("utf8"));
        if (typeof dados.u !== "string" || typeof dados.e !== "number" || dados.e < Date.now()) return null;
        return dados.u;
    } catch (erro) {
        return null;
    }
}

function lerCookie(req) {
    for (const par of (req.headers.cookie || "").split(";")) {
        const posicao = par.indexOf("=");
        if (posicao > 0 && par.slice(0, posicao).trim() === NOME_DO_COOKIE) {
            return par.slice(posicao + 1).trim();
        }
    }
    return null;
}

// "Secure" só quando o site estiver em HTTPS (em http://localhost não funcionaria).
function cookieDeSessao(token, seguro) {
    return NOME_DO_COOKIE + "=" + token + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
        Math.floor(DURACAO_MS / 1000) + (seguro ? "; Secure" : "");
}

function cookieDeSaida(seguro) {
    return NOME_DO_COOKIE + "=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" + (seguro ? "; Secure" : "");
}

/* ------------------------ Limite de tentativas ------------------------ */

const tentativas = new Map(); // chave -> { quantidade, expira }

function contar(chave, janelaMs) {
    const agora = Date.now();

    if (tentativas.size > 5000) {
        for (const [k, v] of tentativas) if (v.expira < agora) tentativas.delete(k);
        if (tentativas.size > 5000) tentativas.clear();
    }

    let registro = tentativas.get(chave);
    if (!registro || registro.expira < agora) registro = { quantidade: 0, expira: agora + janelaMs };

    registro.quantidade += 1;
    tentativas.set(chave, registro);

    return registro.quantidade;
}

function consultar(chave) {
    const registro = tentativas.get(chave);
    return registro && registro.expira > Date.now() ? registro.quantidade : 0;
}

function zerar(chave) {
    tentativas.delete(chave);
}

module.exports = {
    gerarHash, conferirSenha, obterHashFalso,
    criarToken, lerToken, lerCookie, cookieDeSessao, cookieDeSaida,
    contar, consultar, zerar
};
