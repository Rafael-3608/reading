"use strict";

// Erro com código HTTP, usado pelo servidor e pelos módulos dele.
class ErroHttp extends Error {
    constructor(status, mensagem) {
        super(mensagem);
        this.status = status;
    }
}

module.exports = { ErroHttp };
