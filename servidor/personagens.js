/*
    Reading Universe
    Arquivo: servidor/personagens.js

    Responsabilidade:
    Personagens da literatura que o usuário pode usar como foto de perfil.
    São personagens de domínio público, representados por emoji sobre um fundo
    colorido (sem ilustrações de terceiros). Para incluir outro, copie um bloco.
*/

"use strict";

const PERSONAGENS = [
    { id: "dracula", nome: "Drácula", obra: "Bram Stoker", emoji: "🧛", fundo: "linear-gradient(135deg, #7f1d1d, #1c1917)" },
    { id: "victor-frankenstein", nome: "Victor Frankenstein", obra: "Mary Shelley", emoji: "⚡", fundo: "linear-gradient(135deg, #0f766e, #1e1b4b)" },
    { id: "a-criatura", nome: "A Criatura", obra: "Mary Shelley", emoji: "🧟", fundo: "linear-gradient(135deg, #4d7c0f, #1c1917)" },
    { id: "sherlock-holmes", nome: "Sherlock Holmes", obra: "Arthur Conan Doyle", emoji: "🕵️", fundo: "linear-gradient(135deg, #a16207, #292524)" },
    { id: "alice", nome: "Alice", obra: "Lewis Carroll", emoji: "🐇", fundo: "linear-gradient(135deg, #0ea5e9, #a855f7)" },
    { id: "capitu", nome: "Capitu", obra: "Machado de Assis", emoji: "🌊", fundo: "linear-gradient(135deg, #0369a1, #312e81)" },
    { id: "o-corvo", nome: "O Corvo", obra: "Edgar Allan Poe", emoji: "🐦", fundo: "linear-gradient(135deg, #27272a, #6d28d9)" },
    { id: "dom-quixote", nome: "Dom Quixote", obra: "Miguel de Cervantes", emoji: "🛡️", fundo: "linear-gradient(135deg, #b45309, #1e3a8a)" }
];

const listar = () => structuredClone(PERSONAGENS);
const existe = (id) => PERSONAGENS.some(p => p.id === id);

module.exports = { listar, existe };
