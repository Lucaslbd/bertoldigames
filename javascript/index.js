// BUSCA DE JOGOS

const campoBusca = document.getElementById("buscarJogo");
const cardsJogos = document.querySelectorAll(".card-jogo");
const mensagemBusca = document.getElementById("mensagemBusca");

let indiceSelecionado = 0;

// RETORNA OS JOGOS VISÍVEIS

function obterJogosVisiveis() {
    return Array.from(cardsJogos).filter(card => {
        return card.style.display !== "none";
    });
}

// SELECIONAR JOGO

function selecionarJogo(indice) {

    const jogos = obterJogosVisiveis();

    if (jogos.length === 0) {
        indiceSelecionado = 0;
        return;
    }

    indice = Math.max(0, Math.min(indice, jogos.length - 1));

    indiceSelecionado = indice;

    cardsJogos.forEach(card => {
        card.classList.remove("selecionado");
    });

    const card = jogos[indice];

    card.classList.add("selecionado");

    card.querySelector(".botao-jogar").focus({
        preventScroll: true
    });

    card.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

// ABRIR JOGO SELECIONADO

function abrirJogoSelecionado() {

    const jogos = obterJogosVisiveis();

    if (jogos.length === 0) return;

    const link = jogos[indiceSelecionado]
        .querySelector(".botao-jogar");

    if (link) {
        window.location.href = link.href;
    }
}

// NAVEGAÇÃO PELAS SETAS

function navegarJogo(direcao) {

    const jogos = obterJogosVisiveis();

    if (jogos.length === 0) return;

    let novoIndice = indiceSelecionado;

    const atual = jogos[indiceSelecionado];

    if (!atual) {
        selecionarJogo(0);
        return;
    }

    const atualRect = atual.getBoundingClientRect();

    let melhorIndice = -1;
    let menorDistancia = Infinity;

    jogos.forEach((card, indice) => {

        if (indice === indiceSelecionado) return;

        const rect = card.getBoundingClientRect();

        const centroAtualX = atualRect.left + atualRect.width / 2;
        const centroAtualY = atualRect.top + atualRect.height / 2;

        const centroX = rect.left + rect.width / 2;
        const centroY = rect.top + rect.height / 2;

        const diferencaX = centroX - centroAtualX;
        const diferencaY = centroY - centroAtualY;

        let valido = false;

        if (direcao === "direita" && diferencaX > 5) {
            valido = true;
        }

        if (direcao === "esquerda" && diferencaX < -5) {
            valido = true;
        }

        if (direcao === "baixo" && diferencaY > 5) {
            valido = true;
        }

        if (direcao === "cima" && diferencaY < -5) {
            valido = true;
        }

        if (!valido) return;

        const distancia =
            Math.sqrt(diferencaX * diferencaX + diferencaY * diferencaY);

        if (distancia < menorDistancia) {
            menorDistancia = distancia;
            melhorIndice = indice;
        }

    });

    if (melhorIndice !== -1) {
        novoIndice = melhorIndice;
    }

    selecionarJogo(novoIndice);
}

// BUSCA

campoBusca.addEventListener("input", function() {

    const pesquisa = campoBusca.value
        .toLowerCase()
        .trim();

    let encontrados = 0;

    cardsJogos.forEach(function(card) {

        const nome = card.dataset.nome.toLowerCase();

        const titulo = card.querySelector("h3").textContent.toLowerCase();

        const descricao = card.querySelector("p").textContent.toLowerCase();

        const corresponde =
            nome.includes(pesquisa) ||
            titulo.includes(pesquisa) ||
            descricao.includes(pesquisa);

        card.style.display = corresponde ? "block" : "none";

        if (corresponde) {
            encontrados++;
        }

    });

    mensagemBusca.style.display =
        encontrados === 0 ? "block" : "none";

    indiceSelecionado = 0;

    selecionarJogo(0);

});

// TECLADO

document.addEventListener("keydown", function(event) {

    if (event.target === campoBusca) {

        if (event.key === "Escape") {
            campoBusca.blur();
        }

        return;
    }

    switch (event.key) {

        case "ArrowRight":
            event.preventDefault();
            navegarJogo("direita");
            break;

        case "ArrowLeft":
            event.preventDefault();
            navegarJogo("esquerda");
            break;

        case "ArrowDown":
            event.preventDefault();
            navegarJogo("baixo");
            break;

        case "ArrowUp":
            event.preventDefault();
            navegarJogo("cima");
            break;

        case "Enter":
            event.preventDefault();
            abrirJogoSelecionado();
            break;

    }

});

// CONTROLE FÍSICO

let ultimoBotaoControle = 0;
let ultimaDirecaoControle = 0;

function verificarControle() {

    const controles = navigator.getGamepads
        ? navigator.getGamepads()
        : [];

    for (const controle of controles) {

        if (!controle || !controle.connected) continue;

        const agora = Date.now();

        const eixoX = controle.axes[0] || 0;
        const eixoY = controle.axes[1] || 0;

        let direcao = "";

        if (eixoX > 0.5) direcao = "direita";
        else if (eixoX < -0.5) direcao = "esquerda";
        else if (eixoY > 0.5) direcao = "baixo";
        else if (eixoY < -0.5) direcao = "cima";

        // SETAS DO CONTROLE

        const cima = controle.buttons[12]?.pressed;
        const baixo = controle.buttons[13]?.pressed;
        const esquerda = controle.buttons[14]?.pressed;
        const direita = controle.buttons[15]?.pressed;

        if (cima) direcao = "cima";
        else if (baixo) direcao = "baixo";
        else if (esquerda) direcao = "esquerda";
        else if (direita) direcao = "direita";

        if (direcao && agora - ultimaDirecaoControle > 220) {

            navegarJogo(direcao);

            ultimaDirecaoControle = agora;
        }

        // BOTÃO OK / A

        const botaoOK = controle.buttons[0]?.pressed;

        const botaoStart = controle.buttons[9]?.pressed;

        if ((botaoOK || botaoStart) &&
            agora - ultimoBotaoControle > 350) {

            abrirJogoSelecionado();

            ultimoBotaoControle = agora;
        }

    }

    requestAnimationFrame(verificarControle);
}

// INICIAR

window.addEventListener("load", function() {

    selecionarJogo(0);

    requestAnimationFrame(verificarControle);

});

// DETECTAR CONEXÃO DO CONTROLE

window.addEventListener("gamepadconnected", function() {
    console.log("Controle conectado!");
});