const canvas = document.getElementById("campo");
const ctx = canvas.getContext("2d");

const pontosJogador = document.getElementById("pontosJogador");
const pontosMaquina = document.getElementById("pontosMaquina");

const mensagem = document.getElementById("mensagem");
const btnIniciar = document.getElementById("btnIniciar");
const btnComecarPartida = document.getElementById("btnComecarPartida");
const btnReiniciar = document.getElementById("btnReiniciar");
const nivelDificuldade = document.getElementById("nivelDificuldade");

const animacaoPonto = document.getElementById("animacaoPonto");
const textoPonto = document.getElementById("textoPonto");

const LARGURA = canvas.width;
const ALTURA = canvas.height;

const LIMITE_PONTOS = 10;
const TEMPO_ANIMACAO = 1200;

// SISTEMA DE ÁUDIO

let contextoAudio = null;

function inicializarAudio() {

    if (!contextoAudio) {

        const AudioContext = window.AudioContext || window.webkitAudioContext;

        if (AudioContext) {
            contextoAudio = new AudioContext();
        }

    }

    if (contextoAudio && contextoAudio.state === "suspended") {
        contextoAudio.resume();
    }

}

function tocarSomRebatida(tipo) {

    if (!contextoAudio) return;

    if (contextoAudio.state === "suspended") {
        contextoAudio.resume();
    }

    const oscilador = contextoAudio.createOscillator();
    const volume = contextoAudio.createGain();

    const frequencia = tipo === "jogador" ? 650 : 420;

    oscilador.type = "triangle";

    oscilador.frequency.setValueAtTime(
        frequencia,
        contextoAudio.currentTime
    );

    oscilador.frequency.exponentialRampToValueAtTime(
        frequencia * 0.55,
        contextoAudio.currentTime + 0.09
    );

    volume.gain.setValueAtTime(
        0.25,
        contextoAudio.currentTime
    );

    volume.gain.exponentialRampToValueAtTime(
        0.001,
        contextoAudio.currentTime + 0.09
    );

    oscilador.connect(volume);
    volume.connect(contextoAudio.destination);

    oscilador.start();
    oscilador.stop(contextoAudio.currentTime + 0.09);

}

// SOM DE PONTUAÇÃO

function tocarSomPonto(tipo) {

    if (!contextoAudio) return;

    if (contextoAudio.state === "suspended") {
        contextoAudio.resume();
    }

    const oscilador = contextoAudio.createOscillator();
    const volume = contextoAudio.createGain();
    const inicio = contextoAudio.currentTime;

    if (tipo === "jogador") {

        oscilador.type = "sine";
        oscilador.frequency.setValueAtTime(520, inicio);

        oscilador.frequency.exponentialRampToValueAtTime(
            950,
            inicio + 0.35
        );

    } else {

        oscilador.type = "triangle";
        oscilador.frequency.setValueAtTime(420, inicio);

        oscilador.frequency.exponentialRampToValueAtTime(
            180,
            inicio + 0.35
        );

    }

    volume.gain.setValueAtTime(0.35, inicio);

    volume.gain.exponentialRampToValueAtTime(
        0.001,
        inicio + 0.4
    );

    oscilador.connect(volume);
    volume.connect(contextoAudio.destination);

    oscilador.start(inicio);
    oscilador.stop(inicio + 0.4);

}

// SOM DE VITÓRIA OU DERROTA

function tocarSomFinal(vitoria) {

    if (!contextoAudio) return;

    if (contextoAudio.state === "suspended") {
        contextoAudio.resume();
    }

    const notasVitoria = [523, 659, 784, 1047];
    const notasDerrota = [440, 370, 311, 220];

    const notas = vitoria ? notasVitoria : notasDerrota;

    const inicio = contextoAudio.currentTime;

    notas.forEach(function(frequencia, indice) {

        const oscilador = contextoAudio.createOscillator();
        const volume = contextoAudio.createGain();

        const tempo = inicio + indice * 0.18;

        oscilador.type = vitoria ? "sine" : "triangle";

        oscilador.frequency.setValueAtTime(
            frequencia,
            tempo
        );

        volume.gain.setValueAtTime(0, tempo);

        volume.gain.linearRampToValueAtTime(
            0.3,
            tempo + 0.03
        );

        volume.gain.exponentialRampToValueAtTime(
            0.001,
            tempo + 0.25
        );

        oscilador.connect(volume);
        volume.connect(contextoAudio.destination);

        oscilador.start(tempo);
        oscilador.stop(tempo + 0.26);

    });

}

// NÍVEIS DE DIFICULDADE

const dificuldades = {

    facil: {
        velocidadeBola: 4,
        velocidadeMaquina: 3,
        velocidadeMaxima: 7,
        margemErro: 65
    },

    normal: {
        velocidadeBola: 5,
        velocidadeMaquina: 4,
        velocidadeMaxima: 9,
        margemErro: 35
    },

    dificil: {
        velocidadeBola: 7,
        velocidadeMaquina: 5.5,
        velocidadeMaxima: 12,
        margemErro: 15
    },

    impossivel: {
        velocidadeBola: 9,
        velocidadeMaquina: 8,
        velocidadeMaxima: 15,
        margemErro: 0
    }

};

let configuracaoAtual = dificuldades.normal;

// JOGADOR

const jogador = {
    x: 25,
    y: 210,
    largura: 12,
    altura: 85,
    velocidade: 7
};

// MÁQUINA

const maquina = {
    x: 863,
    y: 210,
    largura: 12,
    altura: 85,
    velocidade: 4
};

// BOLA

const bola = {
    x: LARGURA / 2,
    y: ALTURA / 2,
    raio: 9,
    velocidadeX: 5,
    velocidadeY: 3,
    velocidadeInicial: 5,
    velocidadeMaxima: 9
};

// VARIÁVEIS

let pontosJ = 0;
let pontosM = 0;

let teclas = {};

let jogoAtivo = false;
let jogoPausado = false;
let jogoFinalizado = false;
let aguardandoEnter = false;
let aguardandoProximaJogada = false;

let animacao = null;
let temporizadorPonto = null;

// EVENTOS

btnIniciar.addEventListener("click", iniciarJogo);
btnComecarPartida.addEventListener("click", iniciarPartida);
btnReiniciar.addEventListener("click", reiniciarJogo);

// CONTROLES DO TECLADO

document.addEventListener("keydown", function(event) {

    const tecla = event.key;
    const comandoJogo = tecla === "Enter" || tecla === " " ||
        event.code === "Space" || event.keyCode === 13 || event.keyCode === 32;

    if (tecla === "Escape" || event.keyCode === 27) {
        event.preventDefault();
        window.location.href = "index.html";
        return;
    }

    if (comandoJogo) {
        event.preventDefault();
        if (event.repeat) return;

        inicializarAudio();

        if (jogoPausado) {
            continuarJogo();
        } else if (jogoAtivo) {
            pausarJogo();
        } else if (aguardandoEnter) {
            iniciarPartida();
        } else if (jogoFinalizado) {
            reiniciarJogo();
            iniciarJogo();
            iniciarPartida();
        } else {
            iniciarJogo();
            iniciarPartida();
        }
        return;
    }

    if (["ArrowUp", "ArrowDown"].includes(tecla)) {
        event.preventDefault();
    }

    teclas[tecla] = true;

});

document.addEventListener("keyup", function(event) {

    teclas[event.key] = false;

});

// CONTROLES POR TOQUE

const btnCima = document.getElementById("btnCima");
const btnBaixo = document.getElementById("btnBaixo");

function configurarBotaoToque(botao, tecla) {

    function pressionar(event) {
        event.preventDefault();

        if (!jogoAtivo) return;

        teclas[tecla] = true;

        if (botao.setPointerCapture) {
            botao.setPointerCapture(event.pointerId);
        }
    }

    function soltar(event) {
        event.preventDefault();
        teclas[tecla] = false;
    }

    botao.addEventListener("pointerdown", pressionar);
    botao.addEventListener("pointerup", soltar);
    botao.addEventListener("pointercancel", soltar);
    botao.addEventListener("lostpointercapture", soltar);
    botao.addEventListener("contextmenu", function(event) {
        event.preventDefault();
    });

}

configurarBotaoToque(btnCima, "ArrowUp");
configurarBotaoToque(btnBaixo, "ArrowDown");

function limparControles() {
    teclas["ArrowUp"] = false;
    teclas["ArrowDown"] = false;
}

window.addEventListener("blur", limparControles);

document.addEventListener("visibilitychange", function() {
    if (document.hidden) {
        limparControles();
    }
});

// INICIAR PREPARAÇÃO

function iniciarJogo() {

    if (jogoAtivo || aguardandoEnter) return;

    jogoPausado = false;
    jogoFinalizado = false;
    inicializarAudio();

    cancelarAnimacao();
    cancelarTemporizadorPonto();

    pontosJ = 0;
    pontosM = 0;

    pontosJogador.textContent = "0";
    pontosMaquina.textContent = "0";

    jogador.y = (ALTURA - jogador.altura) / 2;
    maquina.y = (ALTURA - maquina.altura) / 2;

    bola.x = LARGURA / 2;
    bola.y = ALTURA / 2;

    bola.velocidadeX = 0;
    bola.velocidadeY = 0;

    teclas = {};

    configuracaoAtual = dificuldades[nivelDificuldade.value];

    bola.velocidadeInicial = configuracaoAtual.velocidadeBola;
    bola.velocidadeMaxima = configuracaoAtual.velocidadeMaxima;

    maquina.velocidade = configuracaoAtual.velocidadeMaquina;

    nivelDificuldade.disabled = true;

    aguardandoEnter = true;

    mensagem.querySelector("h2").textContent = "PREPARE-SE!";

    mensagem.querySelector("p").textContent =
        "PRESSIONE ENTER OU TOQUE EM COMEÇAR";

    nivelDificuldade.style.display = "none";
    btnIniciar.style.display = "none";
    btnComecarPartida.classList.remove("oculto");

    animacaoPonto.classList.remove("mostrar", "jogador", "cpu");

    desenhar();

}

// INICIAR PARTIDA

function iniciarPartida() {

    if (!aguardandoEnter) return;

    inicializarAudio();

    aguardandoEnter = false;

    jogoAtivo = true;

    btnComecarPartida.classList.add("oculto");
    mensagem.classList.add("oculto");

    novaBola(Math.random() > 0.5 ? 1 : -1);

    loop();

}

// PAUSAR E CONTINUAR

function pausarJogo() {

    if (!jogoAtivo || jogoPausado || aguardandoProximaJogada) return;

    jogoAtivo = false;
    jogoPausado = true;

    cancelarAnimacao();
    limparControles();

    mensagem.querySelector("h2").textContent = "PAUSADO";
    mensagem.querySelector("p").textContent =
        "PRESSIONE ENTER OU ESPAÇO PARA CONTINUAR";

    nivelDificuldade.style.display = "none";
    btnIniciar.style.display = "none";
    btnComecarPartida.classList.add("oculto");

    mensagem.classList.remove("oculto");
}

function continuarJogo() {

    if (!jogoPausado) return;

    jogoPausado = false;
    jogoAtivo = true;

    mensagem.classList.add("oculto");
    loop();
}

// REINICIAR JOGO

function reiniciarJogo() {

    cancelarAnimacao();
    cancelarTemporizadorPonto();

    jogoAtivo = false;
    jogoPausado = false;
    jogoFinalizado = false;
    aguardandoEnter = false;
    aguardandoProximaJogada = false;

    pontosJ = 0;
    pontosM = 0;

    pontosJogador.textContent = "0";
    pontosMaquina.textContent = "0";

    jogador.y = (ALTURA - jogador.altura) / 2;
    maquina.y = (ALTURA - maquina.altura) / 2;

    bola.x = LARGURA / 2;
    bola.y = ALTURA / 2;

    bola.velocidadeX = 0;
    bola.velocidadeY = 0;

    teclas = {};

    nivelDificuldade.disabled = false;

    nivelDificuldade.style.display = "block";
    btnIniciar.style.display = "block";

    mensagem.querySelector("h2").textContent = "PONG";

    mensagem.querySelector("p").textContent =
        "Escolha o nível de dificuldade";

    btnIniciar.textContent = "INICIAR JOGO";
    btnComecarPartida.classList.add("oculto");

    mensagem.classList.remove("oculto");

    animacaoPonto.classList.remove("mostrar", "jogador", "cpu");

    desenhar();

}

// MOVIMENTAÇÃO DO JOGADOR

function movimentarJogador() {

    if (teclas["ArrowUp"]) {
        jogador.y -= jogador.velocidade;
    }

    if (teclas["ArrowDown"]) {
        jogador.y += jogador.velocidade;
    }

    jogador.y = Math.max(
        0,
        Math.min(ALTURA - jogador.altura, jogador.y)
    );

}

// INTELIGÊNCIA ARTIFICIAL

function movimentarMaquina() {

    let centroMaquina = maquina.y + maquina.altura / 2;

    let alvo = bola.y;

    if (bola.velocidadeX > 0) {

        alvo += (Math.random() - 0.5) * configuracaoAtual.margemErro;

    } else {

        alvo = ALTURA / 2;

    }

    let diferenca = alvo - centroMaquina;

    if (Math.abs(diferenca) > 8) {

        let movimento = Math.sign(diferenca) *
            Math.min(Math.abs(diferenca), maquina.velocidade);

        maquina.y += movimento;

    }

    maquina.y = Math.max(
        0,
        Math.min(ALTURA - maquina.altura, maquina.y)
    );

}

// MOVIMENTAÇÃO DA BOLA

function movimentarBola() {

    bola.x += bola.velocidadeX;
    bola.y += bola.velocidadeY;

    if (bola.y - bola.raio <= 0) {

        bola.y = bola.raio;
        bola.velocidadeY = Math.abs(bola.velocidadeY);

    }

    if (bola.y + bola.raio >= ALTURA) {

        bola.y = ALTURA - bola.raio;
        bola.velocidadeY = -Math.abs(bola.velocidadeY);

    }

    // COLISÃO COM JOGADOR

    if (
        bola.velocidadeX < 0 &&
        bola.x - bola.raio <= jogador.x + jogador.largura &&
        bola.x + bola.raio >= jogador.x &&
        bola.y + bola.raio >= jogador.y &&
        bola.y - bola.raio <= jogador.y + jogador.altura
    ) {

        rebater(jogador, 1);

    }

    // COLISÃO COM MÁQUINA

    if (
        bola.velocidadeX > 0 &&
        bola.x + bola.raio >= maquina.x &&
        bola.x - bola.raio <= maquina.x + maquina.largura &&
        bola.y + bola.raio >= maquina.y &&
        bola.y - bola.raio <= maquina.y + maquina.altura
    ) {

        rebater(maquina, -1);

    }

    if (bola.x > LARGURA) {

        registrarPonto("jogador");

    }

    else if (bola.x < 0) {

        registrarPonto("cpu");

    }

}

// REGISTRAR PONTO

function registrarPonto(tipo) {

    if (!jogoAtivo || aguardandoProximaJogada) return;

    aguardandoProximaJogada = true;

    bola.velocidadeX = 0;
    bola.velocidadeY = 0;

    bola.x = LARGURA / 2;
    bola.y = ALTURA / 2;

    if (tipo === "jogador") {

        pontosJ++;

        pontosJogador.textContent = pontosJ;

        mostrarAnimacaoPonto(
            "PONTO DO JOGADOR!",
            "jogador"
        );

    } else {

        pontosM++;

        pontosMaquina.textContent = pontosM;

        mostrarAnimacaoPonto(
            "PONTO DA MÁQUINA!",
            "cpu"
        );

    }

    desenhar();

    temporizadorPonto = setTimeout(function() {

        temporizadorPonto = null;

        aguardandoProximaJogada = false;

        if (pontosJ >= LIMITE_PONTOS) {

            finalizarJogo("VOCÊ VENCEU!");

            return;

        }

        if (pontosM >= LIMITE_PONTOS) {

            finalizarJogo("A MÁQUINA VENCEU!");

            return;

        }

        if (tipo === "jogador") {

            novaBola(-1);

        } else {

            novaBola(1);

        }

        loop();

    }, TEMPO_ANIMACAO);

}

// MOSTRAR ANIMAÇÃO DO PONTO

function mostrarAnimacaoPonto(texto, tipo) {

    animacaoPonto.classList.remove("mostrar", "jogador", "cpu");

    void animacaoPonto.offsetWidth;

    textoPonto.textContent = texto;

    animacaoPonto.classList.add(tipo);
    animacaoPonto.classList.add("mostrar");

    // SOM DA PONTUAÇÃO

    tocarSomPonto(tipo);

}

// SISTEMA DE REBATIDA

function rebater(raquete, direcao) {

    tocarSomRebatida(
        raquete === jogador ? "jogador" : "cpu"
    );

    let diferenca =
        bola.y - (raquete.y + raquete.altura / 2);

    let percentual = diferenca / (raquete.altura / 2);

    percentual = Math.max(-1, Math.min(1, percentual));

    let velocidadeAtual = Math.min(
        Math.hypot(bola.velocidadeX, bola.velocidadeY) + 0.4,
        bola.velocidadeMaxima
    );

    let angulo = percentual * (Math.PI / 3);

    bola.velocidadeX =
        direcao * velocidadeAtual * Math.cos(angulo);

    bola.velocidadeY =
        velocidadeAtual * Math.sin(angulo);

    if (direcao === 1) {

        bola.x = jogador.x + jogador.largura + bola.raio;

    } else {

        bola.x = maquina.x - bola.raio;

    }

}

// NOVA BOLA

function novaBola(direcao) {

    bola.x = LARGURA / 2;
    bola.y = ALTURA / 2;

    let angulo = (Math.random() * 0.8 - 0.4);

    bola.velocidadeX =
        direcao * bola.velocidadeInicial * Math.cos(angulo);

    bola.velocidadeY =
        bola.velocidadeInicial * Math.sin(angulo);

}

// VERIFICAR VENCEDOR

function verificarVencedor() {

    if (pontosJ >= LIMITE_PONTOS) {

        finalizarJogo("VOCÊ VENCEU!");

    } else if (pontosM >= LIMITE_PONTOS) {

        finalizarJogo("A MÁQUINA VENCEU!");

    }

}

// FINALIZAR JOGO

function finalizarJogo(resultado) {

    // SOM DE VITÓRIA OU DERROTA

    tocarSomFinal(resultado === "VOCÊ VENCEU!");

    jogoAtivo = false;
    jogoPausado = false;
    jogoFinalizado = true;
    aguardandoEnter = false;
    aguardandoProximaJogada = false;

    cancelarAnimacao();
    cancelarTemporizadorPonto();

    nivelDificuldade.disabled = false;

    mensagem.querySelector("h2").textContent = resultado;

    mensagem.querySelector("p").textContent =
        `Placar final: ${pontosJ} x ${pontosM}`;

    nivelDificuldade.style.display = "block";
    btnIniciar.style.display = "block";

    btnIniciar.textContent = "JOGAR NOVAMENTE";
    btnComecarPartida.classList.add("oculto");

    mensagem.classList.remove("oculto");

}

// DESENHAR ELEMENTOS

function desenhar() {

    ctx.clearRect(0, 0, LARGURA, ALTURA);

    ctx.fillStyle = "#05080e";
    ctx.fillRect(0, 0, LARGURA, ALTURA);

    ctx.strokeStyle = "#26354c";
    ctx.setLineDash([10, 12]);
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(LARGURA / 2, 0);
    ctx.lineTo(LARGURA / 2, ALTURA);
    ctx.stroke();

    ctx.setLineDash([]);

    // JOGADOR

    ctx.fillStyle = "#00aaff";

    ctx.fillRect(
        jogador.x,
        jogador.y,
        jogador.largura,
        jogador.altura
    );

    // MÁQUINA

    ctx.fillStyle = "#ff4747";

    ctx.fillRect(
        maquina.x,
        maquina.y,
        maquina.largura,
        maquina.altura
    );

    // BOLA

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.arc(
        bola.x,
        bola.y,
        bola.raio,
        0,
        Math.PI * 2
    );

    ctx.fill();

}

// LOOP PRINCIPAL

function loop() {

    if (!jogoAtivo || aguardandoProximaJogada) return;

    movimentarJogador();

    movimentarMaquina();

    movimentarBola();

    desenhar();

    animacao = requestAnimationFrame(loop);

}

// CANCELAR ANIMAÇÃO

function cancelarAnimacao() {

    if (animacao !== null) {

        cancelAnimationFrame(animacao);

        animacao = null;

    }

}

// CANCELAR TEMPORIZADOR

function cancelarTemporizadorPonto() {

    if (temporizadorPonto !== null) {

        clearTimeout(temporizadorPonto);

        temporizadorPonto = null;

    }

}

// DESENHO INICIAL

desenhar();