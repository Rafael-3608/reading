
/*
    Reading Universe
    Arquivo: validacoes.js

    Responsabilidade:
    Centralizar as validações dos dados
    utilizados nos formulários do sistema.

    Este arquivo não manipula HTML nem armazenamento.
*/

const RUValidacoes = (() => {

    // Verifica se um nome foi preenchido corretamente.
    function validarNome(nome) {
        if (typeof nome !== "string") {
            return false;
        }

        const nomeLimpo = nome.trim();

        return nomeLimpo.length >= 2 &&
               nomeLimpo.length <= 50;
    }


    // Verifica se o e-mail possui um formato válido.
    function validarEmail(email) {
        if (typeof email !== "string") {
            return false;
        }

        const emailLimpo = email.trim();

        const formatoEmail =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        return formatoEmail.test(emailLimpo);
    }


    // Verifica os requisitos mínimos da senha.
    function validarSenha(senha) {
        if (typeof senha !== "string") {
            return false;
        }

        return senha.length >= 8;
    }


    // Verifica se as senhas são iguais.
    function validarConfirmacaoSenha(senha, confirmacao) {
        if (typeof senha !== "string" ||
            typeof confirmacao !== "string") {
            return false;
        }

        return senha === confirmacao;
    }


    // Verifica se o título da obra foi preenchido.
    function validarTitulo(titulo) {
        if (typeof titulo !== "string") {
            return false;
        }

        const tituloLimpo = titulo.trim();

        return tituloLimpo.length >= 2 &&
               tituloLimpo.length <= 100;
    }


    // Verifica se a sinopse possui conteúdo.
    function validarSinopse(sinopse) {
        if (typeof sinopse !== "string") {
            return false;
        }

        const sinopseLimpa = sinopse.trim();

        return sinopseLimpa.length >= 10 &&
               sinopseLimpa.length <= 1000;
    }


    // Verifica se o capítulo possui título e conteúdo.
    function validarCapitulo(titulo, conteudo) {
        if (typeof titulo !== "string" ||
            typeof conteudo !== "string") {
            return false;
        }

        return titulo.trim().length >= 2 &&
               titulo.trim().length <= 100 &&
               conteudo.trim().length > 0;
    }


    // Verifica se uma biografia é válida.
    function validarBiografia(biografia) {
        if (typeof biografia !== "string") {
            return false;
        }

        return biografia.trim().length <= 500;
    }


    // Disponibiliza as funções de validação.
    return Object.freeze({
        validarNome,
        validarEmail,
        validarSenha,
        validarConfirmacaoSenha,
        validarTitulo,
        validarSinopse,
        validarCapitulo,
        validarBiografia
    });

})();


// Disponibiliza as validações globalmente.
window.RUValidacoes = RUValidacoes;
