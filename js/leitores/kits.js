/*
    Responsabilidade:
    Kits temáticos: muda o banner, o avatar e a persona do leitor.
    A escolha é só uma preferência visual (não é dado sensível),
    por isso fica guardada no navegador.
*/

(function () {
    "use strict";

    const CHAVE = "readingUniverse.kit";

    const KITS = {
        reading_universe: {
            rotulo: "Reading Universe", emoji: "🌌", nome: "Reading Universe",
            subtitulo: "Universo Literário", fundo: "linear-gradient(135deg, #8a2be2 0%, #ff2a85 100%)",
            imagem: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?q=80&w=1200&auto=format&fit=crop",
            titulo: "Dicas de Leitura Cósmicas", selo: "RECOMENDADOS DO UNIVERSO",
            descricao: "Explore a imensidão de livros catalogados na comunidade Reading Universe."
        },
        explorador_cosmico: {
            rotulo: "Explorador Cósmico", emoji: "🧑‍🚀", nome: "Leitor Lumina",
            subtitulo: "Explorador Cósmico", fundo: "linear-gradient(135deg, #06b6d4 0%, #8a2be2 100%)",
            imagem: "https://images.unsplash.com/photo-1538370965046-79c0d6907d47?q=80&w=1200&auto=format&fit=crop",
            titulo: "Navegação pelas Estrelas", selo: "EXPEDIÇÃO LITERÁRIA",
            descricao: "Desbrave histórias fascinantes além do horizonte do conhecimento humano."
        },
        biblioteca_classica: {
            rotulo: "Biblioteca Clássica", emoji: "📚", nome: "Arquivista Noturno",
            subtitulo: "Mestre dos Clássicos", fundo: "linear-gradient(135deg, #d97706 0%, #8a2be2 100%)",
            imagem: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=1200&auto=format&fit=crop",
            titulo: "Relíquias da Literatura", selo: "ACERVO CLÁSSICO",
            descricao: "Mergulhe em edições históricas, obras raras e grandes filósofos."
        },
        romantico: {
            rotulo: "Romântico", emoji: "💖", nome: "Líria Poética",
            subtitulo: "Devoradora de Romances", fundo: "linear-gradient(135deg, #ff2a85 0%, #dc2626 100%)",
            imagem: "https://images.unsplash.com/photo-1474932430478-367dbb6832c1?q=80&w=1200&auto=format&fit=crop",
            titulo: "Histórias de Amor & Paixão", selo: "SELEÇÃO APAIXONANTE",
            descricao: "Descubra narrativas emocionantes e romances arrebatadores."
        },
        terror: {
            rotulo: "Terror & Mistério", emoji: "💀", nome: "Sombra Literária",
            subtitulo: "Mestre do Horror", fundo: "linear-gradient(135deg, #e11d48 0%, #8a2be2 100%)",
            imagem: "https://images.unsplash.com/photo-1509114397022-ed747cca3f65?q=80&w=1200&auto=format&fit=crop",
            titulo: "Obras Obscuras & Terror", selo: "MISTÉRIOS DA NOITE",
            descricao: "Enfrente os contos mais sombrios e envolventes da literatura gótica."
        }
    };

    const seletor = document.getElementById("kits");
    const banner = document.getElementById("banner");

    if (!seletor || !banner) {
        return;
    }

    function lerPreferencia() {
        try {
            const salvo = localStorage.getItem(CHAVE);
            return KITS[salvo] ? salvo : "reading_universe";
        } catch (erro) {
            return "reading_universe";
        }
    }

    function salvarPreferencia(chave) {
        try {
            localStorage.setItem(CHAVE, chave);
        } catch (erro) { /* sem problema: só não lembra a escolha */ }
    }

    function aplicar(chave) {
        const kit = KITS[chave];
        if (!kit) return;

        banner.style.backgroundImage =
            "linear-gradient(180deg, rgba(15,15,18,0.15), rgba(15,15,18,0.85)), url('" + kit.imagem + "'), " + kit.fundo;

        document.getElementById("banner-badge").textContent = kit.selo;
        document.getElementById("banner-title").textContent = kit.titulo;
        document.getElementById("banner-desc").textContent = kit.descricao;

        const persona = document.getElementById("kit-nome");
        if (persona) persona.textContent = kit.nome + " · " + kit.subtitulo;

        seletor.querySelectorAll("button").forEach(function (botao) {
            botao.classList.toggle("is-active", botao.dataset.kit === chave);
            botao.setAttribute("aria-pressed", String(botao.dataset.kit === chave));
        });
    }

    Object.keys(KITS).forEach(function (chave) {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "kit-btn";
        botao.dataset.kit = chave;
        botao.textContent = KITS[chave].emoji + " " + KITS[chave].rotulo;

        botao.addEventListener("click", function () {
            salvarPreferencia(chave);
            aplicar(chave);
            atual = chave;
            document.dispatchEvent(new CustomEvent("kit:alterado", { detail: { kit: chave } }));
        });

        seletor.appendChild(botao);
    });

    let atual = lerPreferencia();
    aplicar(atual);

    window.RUKits = Object.freeze({
        atual: function () { return atual; },
        rotulo: function (chave) { return KITS[chave] ? KITS[chave].rotulo : ""; },
        dados: function (chave) { return KITS[chave] || null; }
    });
})();
