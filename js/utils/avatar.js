/*
    Reading Universe
    Arquivo: avatar.js

    Responsabilidade:
    Desenhar a foto de perfil: foto enviada, personagem da literatura ou,
    se o usuário não escolheu nada, o avatar do kit temático.
*/

const RUAvatar = (() => {

    function desenhar(elemento, avatar, personagens, kit) {
        elemento.replaceChildren();
        elemento.style.background = "";

        if (avatar && avatar.tipo === "foto") {
            const imagem = document.createElement("img");
            imagem.src = "/api/perfil/foto?v=" + encodeURIComponent(avatar.versao || "1");
            imagem.alt = "";
            elemento.style.background = "#1b1b20";
            elemento.appendChild(imagem);
            return;
        }

        let emoji = kit ? kit.emoji : "📖";
        let fundo = kit ? kit.fundo : "";

        if (avatar && avatar.tipo === "personagem") {
            const personagem = (personagens || []).find(function (p) { return p.id === avatar.id; });

            if (personagem) {
                emoji = personagem.emoji;
                fundo = personagem.fundo;
            }
        }

        elemento.textContent = emoji;

        // Só aceitamos degradês vindos do servidor.
        if (typeof fundo === "string" && fundo.startsWith("linear-gradient(")) {
            elemento.style.background = fundo;
        }
    }

    return Object.freeze({ desenhar });

})();

window.RUAvatar = RUAvatar;
