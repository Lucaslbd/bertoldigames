// ======================================
// CONFIGURAÇÕES
// ======================================

const canvas = document.getElementById("tabuleiro");
const ctx = canvas.getContext("2d");

const canvasProxima = document.getElementById("proxima");
const ctxProxima = canvasProxima.getContext("2d");

const COLUNAS = 10;
const LINHAS = 20;
const TAMANHO = 30;

const CORES = [
    null,
    "#00e5ff",
    "#0066ff",
    "#ff9900",
    "#ffe600",
    "#00d66b",
    "#a000ff",
    "#ff334f"
];

// ======================================
// PEÇAS
// ======================================

const PECAS = [
    {
        formato: [
            [1, 1, 1, 1]
        ],
        cor: 1
    },
    {
        formato: [
            [2, 0, 0],
            [2, 2, 2]
        ],
        cor: 2
    },
    {
        formato: [
            [0, 0, 3],
            [3, 3, 3]
        ],
        cor: 3
    },
    {
        formato: [
            [4, 4],
            [4, 4]
        ],
        cor: 4
    },
    {
        formato: [
            [0, 5, 5],
            [5, 5, 0]
        ],
        cor: 5
    },
    {
        formato: [
            [0, 6, 0],
            [6, 6, 6]
        ],
        cor: 6
    },
    {
        formato: [
            [7, 7, 0],
            [0, 7, 7]
        ],
        cor: 7
    }
];

// ======================================
// VARIÁVEIS
// ======================================

let tabuleiro;

let pecaAtual;
let proximaPeca;

let pontuacao = 0;
let recorde = Number(localStorage.getItem("tetris_recorde")) || 0;

let linhasEliminadas = 0;
let nivel = 1;

let jogoAtivo = false;
let pausado = false;
let jogoFinalizado = false;

let tempoQueda = 0;
let intervaloQueda = 800;

let ultimoTempo = 0;

let somAtivo = true;

let audioContext = null;

let animacaoNivelAtiva = false;
let tempoAnimacaoNivel = 0;
let nivelAnimacao = 1;

const DURACAO_ANIMACAO_NIVEL = 1200;

// ======================================
// ELEMENTOS
// ======================================

const mensagem = document.getElementById("mensagem");

const btnIniciar = document.getElementById("btnIniciar");
const btnPausar = document.getElementById("btnPausar");
const btnReiniciar = document.getElementById("btnReiniciar");
const btnSom = document.getElementById("btnSom");

// ======================================
// ÁUDIO
// ======================================

function iniciarAudio() {

    if (!audioContext) {

        const AudioContext =
            window.AudioContext || window.webkitAudioContext;

        if (AudioContext) {
            audioContext = new AudioContext();
        }

    }

    if (audioContext && audioContext.state === "suspended") {
        audioContext.resume();
    }

}

function tocarSom(frequencia, duracao, tipo = "square", volume = 0.04) {

    if (!somAtivo) return;

    iniciarAudio();

    if (!audioContext) return;

    const oscilador = audioContext.createOscillator();
    const ganho = audioContext.createGain();

    oscilador.type = tipo;
    oscilador.frequency.value = frequencia;

    ganho.gain.setValueAtTime(
        volume,
        audioContext.currentTime
    );

    ganho.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duracao
    );

    oscilador.connect(ganho);
    ganho.connect(audioContext.destination);

    oscilador.start();

    oscilador.stop(
        audioContext.currentTime + duracao
    );

}

// ======================================
// EFEITOS SONOROS
// ======================================

function somMover() {
    tocarSom(260, 0.04, "square", 0.025);
}

function somGirar() {
    tocarSom(450, 0.08, "square", 0.035);
}

function somEncaixar() {
    tocarSom(150, 0.12, "triangle", 0.05);
}

function somQueda() {
    tocarSom(100, 0.15, "triangle", 0.06);
}

function somLinha() {

    tocarSom(520, 0.12, "square");

    setTimeout(() => {
        tocarSom(700, 0.15, "square");
    }, 100);

}

function somTetris() {

    tocarSom(400, 0.15);

    setTimeout(() => tocarSom(550, 0.15), 100);
    setTimeout(() => tocarSom(700, 0.15), 200);
    setTimeout(() => tocarSom(1000, 0.30), 300);

}

function somNivel() {

    tocarSom(500, 0.12);

    setTimeout(() => tocarSom(700, 0.12), 120);

    setTimeout(() => tocarSom(950, 0.25), 240);

}

// ======================================
// ANIMAÇÃO DE MUDANÇA DE NÍVEL
// ======================================

function iniciarAnimacaoNivel(novoNivel) {

    nivelAnimacao = novoNivel;

    tempoAnimacaoNivel = performance.now();

    animacaoNivelAtiva = true;

}

function desenharAnimacaoNivel() {

    if (!animacaoNivelAtiva) return;

    const tempoAtual = performance.now();

    const progresso =
        (tempoAtual - tempoAnimacaoNivel) / DURACAO_ANIMACAO_NIVEL;

    if (progresso >= 1) {

        animacaoNivelAtiva = false;

        return;

    }

    const opacidade = Math.sin(progresso * Math.PI);

    let escala;

    if (progresso < 0.3) {

        escala = 0.6 + (progresso / 0.3) * 0.6;

    } else {

        escala = 1.2 - ((progresso - 0.3) / 0.7) * 0.2;

    }

    ctx.save();

    ctx.globalAlpha = opacidade;

    const centroX = canvas.width / 2;
    const centroY = canvas.height / 2;

    ctx.translate(centroX, centroY);

    ctx.scale(escala, escala);

    ctx.fillStyle = "rgba(5, 8, 14, 0.85)";

    ctx.fillRect(-130, -42, 260, 84);

    ctx.fillStyle = "#00e5ff";

    ctx.font = "bold 38px Arial";

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 20;

    ctx.fillText("NÍVEL " + nivelAnimacao + "!", 0, 0);

    ctx.restore();

}

function somGameOver() {

    tocarSom(400, 0.25, "triangle");

    setTimeout(() => {
        tocarSom(300, 0.25, "triangle");
    }, 250);

    setTimeout(() => {
        tocarSom(180, 0.60, "triangle");
    }, 500);

}

function somInicio() {

    tocarSom(400, 0.10);

    setTimeout(() => tocarSom(600, 0.10), 120);

    setTimeout(() => tocarSom(850, 0.20), 240);

}

// ======================================
// TABULEIRO
// ======================================

function criarTabuleiro() {

    return Array.from(
        { length: LINHAS },
        () => Array(COLUNAS).fill(0)
    );

}

// ======================================
// CRIAR PEÇA
// ======================================

function criarPeca() {

    const modelo = PECAS[
        Math.floor(Math.random() * PECAS.length)
    ];

    return {

        formato: modelo.formato.map(linha => [...linha]),

        cor: modelo.cor,

        x: 0,
        y: 0

    };

}

// ======================================
// NOVA PEÇA
// ======================================

function novaPeca() {

    pecaAtual = proximaPeca;

    pecaAtual.x = Math.floor(
        (COLUNAS - pecaAtual.formato[0].length) / 2
    );

    pecaAtual.y = 0;

    proximaPeca = criarPeca();

    desenharProxima();

    if (colidiu(pecaAtual)) {

        finalizarJogo();

    }

}

// ======================================
// COLISÃO
// ======================================

function colidiu(peca) {

    for (let y = 0; y < peca.formato.length; y++) {

        for (let x = 0; x < peca.formato[y].length; x++) {

            if (!peca.formato[y][x]) continue;

            const novoX = peca.x + x;
            const novoY = peca.y + y;

            if (
                novoX < 0 ||
                novoX >= COLUNAS ||
                novoY >= LINHAS
            ) {
                return true;
            }

            if (
                novoY >= 0 &&
                tabuleiro[novoY][novoX]
            ) {
                return true;
            }

        }

    }

    return false;

}

// ======================================
// FIXAR PEÇA
// ======================================

function fixarPeca() {

    pecaAtual.formato.forEach((linha, y) => {

        linha.forEach((valor, x) => {

            if (valor) {

                const posY = pecaAtual.y + y;
                const posX = pecaAtual.x + x;

                if (posY >= 0) {
                    tabuleiro[posY][posX] = pecaAtual.cor;
                }

            }

        });

    });

    somEncaixar();

    verificarLinhas();

    novaPeca();

}

// ======================================
// ELIMINAR LINHAS
// ======================================

function verificarLinhas() {

    let quantidade = 0;

    for (let y = LINHAS - 1; y >= 0; y--) {

        if (tabuleiro[y].every(valor => valor !== 0)) {

            tabuleiro.splice(y, 1);

            tabuleiro.unshift(
                Array(COLUNAS).fill(0)
            );

            quantidade++;

            y++;

        }

    }

    if (quantidade > 0) {

        linhasEliminadas += quantidade;

        const pontos = [
            0,
            100,
            300,
            500,
            800
        ];

        pontuacao += pontos[quantidade] * nivel;

        if (quantidade === 4) {
            somTetris();
        } else {
            somLinha();
        }

        const novoNivel = Math.floor(
            linhasEliminadas / 10
        ) + 1;

        if (novoNivel > nivel) {

            nivel = novoNivel;

            somNivel();

            iniciarAnimacaoNivel(nivel);

        }

        intervaloQueda = Math.max(
            80,
            800 - ((nivel - 1) * 65)
        );

    }

    atualizarPainel();

}

// ======================================
// MOVIMENTAÇÃO
// ======================================

function mover(direcao) {

    if (!jogoAtivo || pausado || jogoFinalizado) return;

    pecaAtual.x += direcao;

    if (colidiu(pecaAtual)) {

        pecaAtual.x -= direcao;

    } else {

        somMover();

    }

    desenhar();

}

// ======================================
// DESCER PEÇA
// ======================================

function descer() {

    if (!jogoAtivo || pausado || jogoFinalizado) return;

    pecaAtual.y++;

    if (colidiu(pecaAtual)) {

        pecaAtual.y--;

        fixarPeca();

    } else {

        tempoQueda = 0;

    }

    desenhar();

}

// ======================================
// QUEDA RÁPIDA
// ======================================

function quedaRapida() {

    if (!jogoAtivo || pausado || jogoFinalizado) return;

    while (!colidiu(pecaAtual)) {

        pecaAtual.y++;

    }

    pecaAtual.y--;

    pontuacao += Math.max(0, pecaAtual.y) * 2;

    somQueda();

    fixarPeca();

    atualizarPainel();

    desenhar();

}

// ======================================
// GIRAR PEÇA
// ======================================

function girar() {

    if (!jogoAtivo || pausado || jogoFinalizado) return;

    const formatoAnterior = pecaAtual.formato;

    const girada = formatoAnterior[0].map(
        (_, indice) =>
            formatoAnterior.map(linha =>
                linha[indice]
            ).reverse()
    );

    pecaAtual.formato = girada;

    if (colidiu(pecaAtual)) {

        pecaAtual.formato = formatoAnterior;

    } else {

        somGirar();

    }

    desenhar();

}

// ======================================
// DESENHAR BLOCO
// ======================================

function desenharBloco(contexto, x, y, tamanho, cor) {

    contexto.fillStyle = CORES[cor];

    contexto.fillRect(
        x * tamanho,
        y * tamanho,
        tamanho,
        tamanho
    );

    contexto.strokeStyle = "rgba(255,255,255,0.25)";
    contexto.lineWidth = 1;

    contexto.strokeRect(
        x * tamanho,
        y * tamanho,
        tamanho,
        tamanho
    );

    contexto.fillStyle = "rgba(255,255,255,0.15)";

    contexto.fillRect(
        x * tamanho + 3,
        y * tamanho + 3,
        tamanho - 6,
        3
    );

}

// ======================================
// DESENHAR TABULEIRO
// ======================================

function desenharTabuleiro() {

    ctx.fillStyle = "#05080e";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // GRADE

    ctx.strokeStyle = "#151e2d";
    ctx.lineWidth = 1;

    for (let x = 0; x <= COLUNAS; x++) {

        ctx.beginPath();

        ctx.moveTo(x * TAMANHO, 0);
        ctx.lineTo(x * TAMANHO, canvas.height);

        ctx.stroke();

    }

    for (let y = 0; y <= LINHAS; y++) {

        ctx.beginPath();

        ctx.moveTo(0, y * TAMANHO);
        ctx.lineTo(canvas.width, y * TAMANHO);

        ctx.stroke();

    }

    // PEÇAS FIXADAS

    tabuleiro.forEach((linha, y) => {

        linha.forEach((valor, x) => {

            if (valor) {

                desenharBloco(
                    ctx,
                    x,
                    y,
                    TAMANHO,
                    valor
                );

            }

        });

    });

}

// ======================================
// DESENHAR PEÇA ATUAL
// ======================================

function desenharPeca() {

    if (!pecaAtual) return;

    pecaAtual.formato.forEach((linha, y) => {

        linha.forEach((valor, x) => {

            if (valor) {

                desenharBloco(
                    ctx,
                    pecaAtual.x + x,
                    pecaAtual.y + y,
                    TAMANHO,
                    pecaAtual.cor
                );

            }

        });

    });

}

// ======================================
// DESENHAR PRÓXIMA PEÇA
// ======================================

function desenharProxima() {

    ctxProxima.fillStyle = "#05080e";

    ctxProxima.fillRect(
        0,
        0,
        canvasProxima.width,
        canvasProxima.height
    );

    const formato = proximaPeca.formato;

    const tamanho = 22;

    const largura = formato[0].length * tamanho;
    const altura = formato.length * tamanho;

    const inicioX = (120 - largura) / 2;
    const inicioY = (120 - altura) / 2;

    formato.forEach((linha, y) => {

        linha.forEach((valor, x) => {

            if (valor) {

                ctxProxima.fillStyle = CORES[proximaPeca.cor];

                ctxProxima.fillRect(
                    inicioX + x * tamanho,
                    inicioY + y * tamanho,
                    tamanho,
                    tamanho
                );

                ctxProxima.strokeStyle = "rgba(255,255,255,0.25)";

                ctxProxima.strokeRect(
                    inicioX + x * tamanho,
                    inicioY + y * tamanho,
                    tamanho,
                    tamanho
                );

            }

        });

    });

}

// ======================================
// DESENHAR TUDO
// ======================================

function desenhar() {

    desenharTabuleiro();

    desenharPeca();

    desenharAnimacaoNivel();

}

// ======================================
// PAINEL
// ======================================

function atualizarPainel() {

    if (pontuacao > recorde) {

        recorde = pontuacao;

        localStorage.setItem(
            "tetris_recorde",
            recorde
        );

    }

    document.getElementById("pontuacao").textContent = pontuacao;

    document.getElementById("recorde").textContent = recorde;

    document.getElementById("linhas").textContent = linhasEliminadas;

    document.getElementById("nivel").textContent = nivel;

}

// ======================================
// INICIAR JOGO
// ======================================

function iniciarJogo() {

    iniciarAudio();

    tabuleiro = criarTabuleiro();

    pontuacao = 0;
    linhasEliminadas = 0;
    nivel = 1;

    intervaloQueda = 800;

    tempoQueda = 0;

    jogoAtivo = true;
    pausado = false;
    jogoFinalizado = false;

    proximaPeca = criarPeca();

    novaPeca();

    atualizarPainel();

    mensagem.classList.add("escondido");

    btnPausar.textContent = "PAUSAR";

    somInicio();

    desenhar();

}

// ======================================
// PAUSAR
// ======================================

function pausarJogo() {

    if (!jogoAtivo || jogoFinalizado) return;

    pausado = !pausado;

    if (pausado) {

        mensagem.classList.remove("escondido");

        mensagem.querySelector("h2").textContent = "PAUSADO";

        mensagem.querySelector("p").textContent =
            "Sua partida está pausada.";

        btnIniciar.textContent = "CONTINUAR";

        btnPausar.textContent = "CONTINUAR";

    } else {

        mensagem.classList.add("escondido");

        btnPausar.textContent = "PAUSAR";

        ultimoTempo = performance.now();

    }

}

// ======================================
// FINALIZAR JOGO
// ======================================

function finalizarJogo() {

    jogoAtivo = false;

    pausado = false;

    jogoFinalizado = true;

    mensagem.classList.remove("escondido");

    mensagem.querySelector("h2").textContent = "GAME OVER";

    mensagem.querySelector("p").textContent =
        "Pontuação: " + pontuacao;

    btnIniciar.textContent = "JOGAR NOVAMENTE";

    somGameOver();

    atualizarPainel();

}

// ======================================
// LOOP DO JOGO
// ======================================

function atualizar(tempo = 0) {

    const delta = tempo - ultimoTempo;

    ultimoTempo = tempo;

    if (jogoAtivo && !pausado && !jogoFinalizado) {

        tempoQueda += delta;

        if (tempoQueda >= intervaloQueda) {

            descer();

            tempoQueda = 0;

        }

        desenhar();

    }

    requestAnimationFrame(atualizar);

}

// ======================================
// TECLADO
// ======================================

function executarAcaoPrincipal() {

    iniciarAudio();

    // Primeira partida ou reinício após GAME OVER
    if (!jogoAtivo || jogoFinalizado) {
        iniciarJogo();
        return;
    }

    // Alterna entre pausar e continuar
    pausarJogo();

}

document.addEventListener("keydown", function(evento) {

    const tecla = evento.key.toLowerCase();

    // ESC: voltar para a página inicial
    if (tecla === "escape") {
        evento.preventDefault();
        window.location.href = "index.html";
        return;
    }

    // ENTER: iniciar, pausar, continuar ou reiniciar
    if (tecla === "enter") {
        evento.preventDefault();

        // Evita repetir a ação enquanto a tecla estiver pressionada
        if (!evento.repeat) {
            executarAcaoPrincipal();
        }
        return;
    }

    // ESPAÇO: queda rápida da peça
    if (tecla === " ") {
        evento.preventDefault();
        if (!evento.repeat && jogoAtivo && !pausado && !jogoFinalizado) {
            quedaRapida();
        }
        return;
    }

    if (["arrowleft", "arrowright", "arrowdown", "arrowup"].includes(tecla)) {
        evento.preventDefault();
    }

    if (!jogoAtivo || pausado || jogoFinalizado) return;

    switch (tecla) {

        case "arrowleft":
        case "a":
            mover(-1);
            break;

        case "arrowright":
        case "d":
            mover(1);
            break;

        case "arrowdown":
            descer();
            break;

        case "s":
            descer();
            break;

        case "arrowup":
        case "w":
            girar();
            break;

    }

});

// ======================================
// BOTÕES
// ======================================

btnIniciar.addEventListener("click", executarAcaoPrincipal);

btnPausar.addEventListener("click", pausarJogo);

btnReiniciar.addEventListener("click", iniciarJogo);

// ======================================
// CONTROLE DE SOM
// ======================================

btnSom.addEventListener("click", function() {

    somAtivo = !somAtivo;

    btnSom.textContent = somAtivo ? "SOM: ON" : "SOM: OFF";

    if (somAtivo) {

        iniciarAudio();

        tocarSom(600, 0.15);

    }

});

// ======================================
// CONTROLES MOBILE
// ======================================

document.querySelectorAll("[data-acao]").forEach(botao => {

    const acao = botao.dataset.acao;

    botao.addEventListener("pointerdown", function(evento) {

        evento.preventDefault();

        iniciarAudio();

        if (!jogoAtivo || pausado || jogoFinalizado) return;

        switch (acao) {

            case "left":
                mover(-1);
                break;

            case "right":
                mover(1);
                break;

            case "down":
                descer();
                break;

            case "rotate":
                girar();
                break;

            case "drop":
                quedaRapida();
                break;

        }

    });

});

// ======================================
// INICIALIZAÇÃO
// ======================================

document.getElementById("recorde").textContent = recorde;

tabuleiro = criarTabuleiro();

proximaPeca = criarPeca();

desenharProxima();

desenhar();

requestAnimationFrame(atualizar);