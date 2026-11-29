/*
    Responsabilidade:
    Verificar se existe uma sessão ativa (o servidor confere o cookie) e
    disponibilizar o usuário atual para as outras páginas.
    Depende de api.js (carregue-o antes).
*/

function redirecionarParaLogin() {
    window.location.replace("../login.html");
}

const RUSessao = (() => {
    let promessaUsuario = null;

    // Retorna { id, nome, email } ou null quando não há sessão.
    function obterUsuario() {
        if (!promessaUsuario) {
            promessaUsuario = RUApi.eu().catch(() => null);
        }

        return promessaUsuario;
    }

    return Object.freeze({ obterUsuario });
})();

window.RUSessao = RUSessao;

RUSessao.obterUsuario().then((usuario) => {
    if (!usuario) {
        redirecionarParaLogin();
    }
});
