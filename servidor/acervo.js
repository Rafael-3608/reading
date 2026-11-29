/*
    Reading Universe
    Arquivo: servidor/acervo.js

    Responsabilidade:
    Lista de OBRAS ACADÊMICAS indicadas no site (curadoria feita à mão).

    - O site NÃO guarda cópias dos arquivos: ele só indica o resumo e o link
      da fonte oficial, respeitando os direitos autorais de cada obra.
    - Para incluir outra obra, copie o bloco abaixo, troque os dados e
      reinicie o servidor. Use só links públicos (https).
    - Quando existir banco de dados, esta lista vira uma tabela.
*/

"use strict";

const OBRAS = [
    {
        id: "protagonismo-feminino-na-computacao",
        titulo: "Protagonismo feminino na computação: desmistificando a ausência de mulheres influentes na área tecnológica",
        autoria: "Alana Morais e Aline Morais (organizadoras)",
        instituicao: "Editora UNIESP",
        ano: 2020,
        tipo: "E-book",
        isbn: "978-65-5825-001-2",
        paginas: 80,
        areas: ["Computação", "História da computação", "Representatividade feminina"],
        // Resumo escrito para o site, com palavras próprias (não é cópia do texto da obra).
        resumo:
            "Ao falar de computação, quase sempre lembramos de nomes masculinos, como Turing, " +
            "Von Neumann, Bill Gates e Steve Jobs. Este e-book mostra o outro lado da história: " +
            "perfis de mulheres que ajudaram a construir a área, das programadoras do ENIAC a " +
            "nomes atuais. As autoras lembram que o número de mulheres na computação cresceu por " +
            "décadas e caiu a partir de meados dos anos 1980, e defendem que se sentir " +
            "representada ajuda a permanecer no curso e na carreira. A leitura é em linguagem " +
            "simples e serve de porta de entrada para quem quer conhecer a história por trás da tecnologia.",
        topicos: [
            { titulo: "Capítulo 1 · As precursoras", detalhe: "As programadoras do ENIAC: Frances Bilas Spence, Frances Elizabeth Holberton, Jean Jennings Bartik, Kathleen McNulty, Marlyn Wescoff Meltzer e Ruth Lichterman Teitelbaum." },
            { titulo: "Capítulo 2 · Colaboradoras na linguagem de programação", detalhe: "Ada Lovelace, Grace Hopper, Jean Sammet e Carol Shaw." },
            { titulo: "Capítulo 3 · Influenciadoras da conectividade", detalhe: "Hedy Lamarr e Radia Perlman." },
            { titulo: "Capítulo 4 · Inspirações do presente", detalhe: "Masako Wakamiya, Sheryl Sandberg e Katie Bouman." }
        ],
        fonte: "Biblioteca Virtual UNIESP",
        url: "https://bibliotecavirtual.iesp.edu.br/UNIESP/catalog/download/90/82/261-2?inline=1",
        direitos: "© Editora UNIESP. A reprodução da obra é proibida; o Reading Universe apenas indica o link da fonte oficial."
    }
];

// Confere os dados na inicialização: link só https, campos de texto preenchidos.
for (const obra of OBRAS) {
    if (!/^https:\/\//.test(obra.url) || !obra.id || !obra.titulo || !obra.resumo) {
        throw new Error("Obra acadêmica inválida em servidor/acervo.js: " + obra.id);
    }
}

const listar = () => structuredClone(OBRAS);

module.exports = { listar };
