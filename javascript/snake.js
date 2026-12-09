const canvas = document.getElementById("campo");
const ctx = canvas.getContext("2d");

const pontuacaoElemento = document.getElementById("pontuacao");
const recordeElemento = document.getElementById("recorde");

const mensagem = document.getElementById("mensagem");
const contagemElemento = document.getElementById("contagem");

const btnIniciar = document.getElementById("btnIniciar");
const btnReiniciar = document.getElementById("btnReiniciar");
const btnPausar = document.getElementById("btnPausar");

const nivelDificuldade = document.getElementById("nivelDificuldade");

const botoesDirecionais = document.querySelectorAll(".direcional");

// TAMANHO DOS QUADRADOS

const TAMANHO = 25;

const COLUNAS = canvas.width / TAMANHO;
const LINHAS = canvas.height / TAMANHO;

const LIMITE_VELOCIDADE = 50;

// RECORDES

const CHAVE_RECORDE = "snakeClassicRecorde";

let recorde = Number(localStorage.getItem(CHAVE_RECORDE)) || 0;

recordeElemento.textContent = recorde;

// CONFIGURAÇÕES DAS DIFICULDADES

const dificuldades = {

    facil: {
        velocidade: 130,
        paredes: []
    },

    normal: {
        velocidade: 110,
        paredes: [
            ...criarParedeHorizontal(10, 7, 18),
            ...criarParedeHorizontal(10, 22, 18)
        ]
    },

    dificil: {
        velocidade: 85,
        paredes: [
            ...criarParedeHorizontal(10, 7, 18),
            ...criarParedeHorizontal(10, 22, 18),
            ...criarParedeVertical(7, 14, 19),
            ...criarParedeVertical(22, 10, 15)
        ]
    }

};

// CRIAR PAREDES HORIZONTAIS

function criarParedeHorizontal(xInicial, y, xFinal) {

    const parede = [];

    for (let x = xInicial; x <= xFinal; x++) {

        parede.push({
            x: x,
            y: y
        });

    }

    return parede;

}

// CRIAR PAREDES VERTICAIS

function criarParedeVertical(x, yInicial, yFinal) {

    const parede = [];

    for (let y = yInicial; y <= yFinal; y++) {

        parede.push({
            x: x,
            y: y
        });

    }

    return parede;

}

// COBRINHA

let cobrinha = [];

// DIREÇÃO

let direcao = "direita";
let proximaDirecao = "direita";

// COMIDA

let comida = {
    x: 10,
    y: 10
};

// PAREDES

let paredes = [];

// PONTUAÇÃO

let pontuacao = 0;

// ESTADO DO JOGO

let jogoAtivo = false;
let jogoPausado = false;
let aguardandoEnter = false;
let contagemAtiva = false;

let intervalo = null;
let intervaloContagem = null;
let timeoutContagem = null;

let velocidade = 130;

// ÁUDIO

let contextoAudio = null;

// INICIALIZAR ÁUDIO

function iniciarAudio() {

    if (!contextoAudio) {

        const AudioContext =
            window.AudioContext || window.webkitAudioContext;

        if (AudioContext) {
            contextoAudio = new AudioContext();
        }

    }

    if (contextoAudio && contextoAudio.state === "suspended") {
        contextoAudio.resume();
    }

}

// TOCAR SOM

function tocarSom(frequencia, duracao, tipo = "sine", volume = 0.04) {

    if (!contextoAudio) return;

    const oscilador = contextoAudio.createOscillator();
    const ganho = contextoAudio.createGain();

    oscilador.type = tipo;

    oscilador.frequency.setValueAtTime(
        frequencia,
        contextoAudio.currentTime
    );

    ganho.gain.setValueAtTime(
        volume,
        contextoAudio.currentTime
    );

    ganho.gain.exponentialRampToValueAtTime(
        0.001,
        contextoAudio.currentTime + duracao
    );

    oscilador.connect(ganho);
    ganho.connect(contextoAudio.destination);

    oscilador.start();

    oscilador.stop(contextoAudio.currentTime + duracao);

}

// SOM DE MOVIMENTAÇÃO

function somMovimento() {

    tocarSom(180, 0.025, "square", 0.008);

}

// SOM AO COMER

function somComida() {

    tocarSom(520, 0.10, "sine", 0.06);

    setTimeout(function() {
        tocarSom(780, 0.12, "sine", 0.05);
    }, 90);

}

// SOM DE COLISÃO

function somColisao() {

    tocarSom(220, 0.20, "sawtooth", 0.06);

    setTimeout(function() {
        tocarSom(110, 0.35, "sawtooth", 0.06);
    }, 150);

}

// EVENTOS

btnIniciar.addEventListener("click", function() {

    iniciarAudio();

    if (aguardandoEnter) {
        iniciarPartida();
    } else {
        iniciarJogo();
    }

});

btnReiniciar.addEventListener("click", reiniciarJogo);

btnPausar.addEventListener("click", alternarPausa);

// CONTROLES DO TECLADO

document.addEventListener("keydown", function(event) {

    const teclas = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Enter"
    ];

    if (teclas.includes(event.key)) {
        event.preventDefault();
    }

    // ENTER: INICIAR, PAUSAR OU CONTINUAR

    if (event.key === "Enter") {

        iniciarAudio();

        if (aguardandoEnter) {
            iniciarPartida();
            return;
        }

        if (jogoAtivo || jogoPausado) {
            alternarPausa();
        }

        return;

    }

    if (!jogoAtivo) return;

    switch (event.key) {

        case "ArrowUp":
            solicitarDirecao("cima");
            break;

        case "ArrowDown":
            solicitarDirecao("baixo");
            break;

        case "ArrowLeft":
            solicitarDirecao("esquerda");
            break;

        case "ArrowRight":
            solicitarDirecao("direita");
            break;

    }

});

// CONTROLES POR TOQUE

botoesDirecionais.forEach(function(botao) {

    botao.addEventListener("pointerdown", function(event) {

        event.preventDefault();

        iniciarAudio();

        const novaDirecao = botao.dataset.direcao;

        solicitarDirecao(novaDirecao);

    });

});

// SOLICITAR DIREÇÃO

function solicitarDirecao(novaDirecao) {

    if (!jogoAtivo) return;

    switch (novaDirecao) {

        case "cima":

            if (direcao !== "baixo") {
                proximaDirecao = "cima";
            }

            break;

        case "baixo":

            if (direcao !== "cima") {
                proximaDirecao = "baixo";
            }

            break;

        case "esquerda":

            if (direcao !== "direita") {
                proximaDirecao = "esquerda";
            }

            break;

        case "direita":

            if (direcao !== "esquerda") {
                proximaDirecao = "direita";
            }

            break;

    }

}

// INICIAR PREPARAÇÃO

function iniciarJogo() {

    if (jogoAtivo || aguardandoEnter || contagemAtiva) return;

    const dificuldadeEscolhida =
        dificuldades[nivelDificuldade.value];

    velocidade = dificuldadeEscolhida.velocidade;

    jogoPausado = false;

    btnPausar.textContent = "PAUSAR";

    // CARREGAR PAREDES DA DIFICULDADE

    paredes = dificuldadeEscolhida.paredes.map(p => ({
        x: p.x,
        y: p.y
    }));

    // POSIÇÃO INICIAL DA COBRINHA

    cobrinha = [

        { x: 7, y: 10 },
        { x: 6, y: 10 },
        { x: 5, y: 10 }

    ];

    direcao = "direita";
    proximaDirecao = "direita";

    pontuacao = 0;

    pontuacaoElemento.textContent = pontuacao;

    gerarComida();

    // AGUARDAR COMANDO PARA COMEÇAR

    aguardandoEnter = true;

    nivelDificuldade.disabled = true;

    nivelDificuldade.style.display = "none";

    btnIniciar.style.display = "block";
    btnIniciar.textContent = "COMEÇAR PARTIDA";

    mensagem.querySelector("h2").textContent = "PREPARE-SE!";

    mensagem.querySelector("p").textContent =
        "Clique no botão ou pressione ENTER";

    desenhar();

}

// INICIAR PARTIDA

function iniciarPartida() {

    if (!aguardandoEnter || contagemAtiva) return;

    iniciarAudio();

    aguardandoEnter = false;

    contagemRegressiva();

}

// CONTAGEM REGRESSIVA

function contagemRegressiva() {

    contagemAtiva = true;

    mensagem.classList.add("oculto");

    let numero = 3;

    contagemElemento.textContent = numero;

    contagemElemento.classList.remove("oculto");

    intervaloContagem = setInterval(function() {

        numero--;

        if (numero > 0) {

            contagemElemento.textContent = numero;

        } else {

            clearInterval(intervaloContagem);

            intervaloContagem = null;

            contagemElemento.textContent = "VAI!";

            timeoutContagem = setTimeout(function() {

                timeoutContagem = null;

                contagemElemento.classList.add("oculto");

                contagemAtiva = false;

                jogoAtivo = true;

                iniciarMovimento();

            }, 500);

        }

    }, 1000);

}

// MOVIMENTAÇÃO AUTOMÁTICA

function iniciarMovimento() {

    clearInterval(intervalo);

    intervalo = setInterval(function() {

        atualizar();

    }, velocidade);

}

// PAUSAR E CONTINUAR

function alternarPausa() {

    if (contagemAtiva || aguardandoEnter) return;

    if (jogoAtivo) {

        // PAUSAR

        jogoAtivo = false;
        jogoPausado = true;

        clearInterval(intervalo);

        intervalo = null;

        btnPausar.textContent = "CONTINUAR";

        mensagem.classList.add("oculto");

        const pausa = document.createElement("div");

        pausa.id = "telaPausa";
        pausa.className = "mensagem-pausa";

        pausa.innerHTML = `
            <h2>PAUSADO</h2>
            <p>Pressione ENTER ou CONTINUAR para voltar</p>
        `;

        document.querySelector(".campo-jogo").appendChild(pausa);

    } else if (jogoPausado) {

        // CONTINUAR

        jogoPausado = false;
        jogoAtivo = true;

        const pausa = document.getElementById("telaPausa");

        if (pausa) {
            pausa.remove();
        }

        btnPausar.textContent = "PAUSAR";

        iniciarMovimento();

    }

}

// ATUALIZAR JOGO

function atualizar() {

    if (!jogoAtivo) return;

    direcao = proximaDirecao;

    const cabeca = {
        x: cobrinha[0].x,
        y: cobrinha[0].y
    };

    // MOVIMENTAR CABEÇA

    switch (direcao) {

        case "cima":
            cabeca.y--;
            break;

        case "baixo":
            cabeca.y++;
            break;

        case "esquerda":
            cabeca.x--;
            break;

        case "direita":
            cabeca.x++;
            break;

    }

    // COLISÃO COM AS PAREDES EXTERNAS

    if (
        cabeca.x < 0 ||
        cabeca.x >= COLUNAS ||
        cabeca.y < 0 ||
        cabeca.y >= LINHAS
    ) {

        finalizarJogo("VOCÊ BATEU NA PAREDE EXTERNA!");

        return;

    }

    // VERIFICAR SE COMEU

    const comeu =
        cabeca.x === comida.x &&
        cabeca.y === comida.y;

    // VERIFICAR COLISÃO COM O PRÓPRIO CORPO

    const corpoParaVerificar = comeu
        ? cobrinha
        : cobrinha.slice(0, -1);

    for (let parte of corpoParaVerificar) {

        if (
            cabeca.x === parte.x &&
            cabeca.y === parte.y
        ) {

            finalizarJogo("VOCÊ BATEU EM SI MESMO!");

            return;

        }

    }

    // COLISÃO COM OBSTÁCULOS

    const bateuNaParede = paredes.some(parede =>
        parede.x === cabeca.x &&
        parede.y === cabeca.y
    );

    if (bateuNaParede) {

        finalizarJogo("VOCÊ BATEU EM UM OBSTÁCULO!");

        return;

    }

    // ADICIONAR NOVA CABEÇA

    cobrinha.unshift(cabeca);

    // SE COMEU, CRESCE

    if (comeu) {

        pontuacao += 10;

        pontuacaoElemento.textContent = pontuacao;

        somComida();

        // ATUALIZAR RECORDE

        if (pontuacao > recorde) {

            recorde = pontuacao;

            recordeElemento.textContent = recorde;

            localStorage.setItem(CHAVE_RECORDE, recorde);

        }

        // GERAR NOVA COMIDA

        gerarComida();

        // AUMENTAR VELOCIDADE

        velocidade = Math.max(
            LIMITE_VELOCIDADE,
            velocidade - 2
        );

        iniciarMovimento();

    } else {

        // SOM DE MOVIMENTAÇÃO

        somMovimento();

        // REMOVER CAUDA

        cobrinha.pop();

    }

    desenhar();

}

// GERAR COMIDA

function gerarComida() {

    const posicoesLivres = [];

    for (let x = 0; x < COLUNAS; x++) {

        for (let y = 0; y < LINHAS; y++) {

            const ocupadaCobrinha = cobrinha.some(parte =>
                parte.x === x && parte.y === y
            );

            const ocupadaParede = paredes.some(parte =>
                parte.x === x && parte.y === y
            );

            if (!ocupadaCobrinha && !ocupadaParede) {

                posicoesLivres.push({
                    x: x,
                    y: y
                });

            }

        }

    }

    // VERIFICAR SE EXISTE ESPAÇO LIVRE

    if (posicoesLivres.length === 0) {

        finalizarJogo("VOCÊ CONQUISTOU TODO O TABULEIRO!");

        return;

    }

    const indice = Math.floor(
        Math.random() * posicoesLivres.length
    );

    comida = posicoesLivres[indice];

}

// DESENHAR ELEMENTOS

function desenhar() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // FUNDO

    ctx.fillStyle = "#05080e";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // GRADE

    ctx.strokeStyle = "#151c29";
    ctx.lineWidth = 1;

    for (let x = 0; x <= canvas.width; x += TAMANHO) {

        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();

    }

    for (let y = 0; y <= canvas.height; y += TAMANHO) {

        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();

    }

    // PAREDES DO CENÁRIO

    paredes.forEach(function(parte) {

        ctx.fillStyle = "#777777";

        ctx.fillRect(
            parte.x * TAMANHO + 1,
            parte.y * TAMANHO + 1,
            TAMANHO - 2,
            TAMANHO - 2
        );

        ctx.strokeStyle = "#aaaaaa";

        ctx.strokeRect(
            parte.x * TAMANHO + 1,
            parte.y * TAMANHO + 1,
            TAMANHO - 2,
            TAMANHO - 2
        );

    });

    // COMIDA

    ctx.fillStyle = "#ff4747";

    ctx.beginPath();

    ctx.arc(
        comida.x * TAMANHO + TAMANHO / 2,
        comida.y * TAMANHO + TAMANHO / 2,
        TAMANHO / 2 - 3,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // COBRINHA

    cobrinha.forEach(function(parte, indice) {

        ctx.fillStyle = indice === 0
            ? "#00aaff"
            : "#00cc88";

        ctx.fillRect(
            parte.x * TAMANHO + 1,
            parte.y * TAMANHO + 1,
            TAMANHO - 2,
            TAMANHO - 2
        );

    });

}

// FINALIZAR JOGO

function finalizarJogo(resultado) {

    jogoAtivo = false;
    jogoPausado = false;
    aguardandoEnter = false;
    contagemAtiva = false;

    clearInterval(intervalo);
    clearInterval(intervaloContagem);
    clearTimeout(timeoutContagem);

    intervalo = null;
    intervaloContagem = null;
    timeoutContagem = null;

    contagemElemento.classList.add("oculto");

    const pausa = document.getElementById("telaPausa");

    if (pausa) {
        pausa.remove();
    }

    btnPausar.textContent = "PAUSAR";

    somColisao();

    nivelDificuldade.disabled = false;

    nivelDificuldade.style.display = "block";

    btnIniciar.style.display = "block";
    btnIniciar.textContent = "JOGAR NOVAMENTE";

    mensagem.querySelector("h2").textContent = "FIM DE JOGO!";

    mensagem.querySelector("p").textContent =
        resultado + " Pontuação: " + pontuacao;

    mensagem.classList.remove("oculto");

}

// REINICIAR JOGO

function reiniciarJogo() {

    clearInterval(intervalo);
    clearInterval(intervaloContagem);
    clearTimeout(timeoutContagem);

    intervalo = null;
    intervaloContagem = null;
    timeoutContagem = null;

    jogoAtivo = false;
    jogoPausado = false;
    aguardandoEnter = false;
    contagemAtiva = false;

    pontuacao = 0;

    pontuacaoElemento.textContent = 0;

    cobrinha = [];

    paredes = [];

    direcao = "direita";
    proximaDirecao = "direita";

    contagemElemento.classList.add("oculto");

    const pausa = document.getElementById("telaPausa");

    if (pausa) {
        pausa.remove();
    }

    btnPausar.textContent = "PAUSAR";

    nivelDificuldade.disabled = false;

    nivelDificuldade.style.display = "block";

    btnIniciar.style.display = "block";
    btnIniciar.textContent = "INICIAR JOGO";

    mensagem.querySelector("h2").textContent = "SNAKE";

    mensagem.querySelector("p").textContent =
        "Escolha a dificuldade";

    mensagem.classList.remove("oculto");

    desenhar();

}

// DESENHO INICIAL

cobrinha = [

    { x: 7, y: 10 },
    { x: 6, y: 10 },
    { x: 5, y: 10 }

];

desenhar();