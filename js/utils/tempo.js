/*
    Responsabilidade:
    Datas em linguagem natural ("há 3 dias").
*/

const RUTempo = (() => {
    const formato = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

    function relativo(iso) {
        const segundos = (new Date(iso).getTime() - Date.now()) / 1000;

        if (!Number.isFinite(segundos)) return "";

        const modulo = Math.abs(segundos);

        if (modulo < 60) return "agora há pouco";
        if (modulo < 3600) return formato.format(Math.round(segundos / 60), "minute");
        if (modulo < 86400) return formato.format(Math.round(segundos / 3600), "hour");
        if (modulo < 2592000) return formato.format(Math.round(segundos / 86400), "day");

        return formato.format(Math.round(segundos / 2592000), "month");
    }

    return Object.freeze({ relativo });
})();

window.RUTempo = RUTempo;
