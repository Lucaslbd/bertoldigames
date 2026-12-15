const campo = document.getElementById("campo");
const ctx = campo.getContext("2d");

const mensagem = document.getElementById("mensagem");

const btnIniciar = document.getElementById("btnIniciar");
const btnReiniciar = document.getElementById("btnReiniciar");
const btnPausar = document.getElementById("btnPausar");
const btnEsquerda = document.getElementById("btnEsquerda");
const btnDireita = document.getElementById("btnDireita");
const seletorDificuldade = document.getElementById("nivelDificuldade");

let temporizadorVida = null;
let temporizadorContagem = null;
let contagemAtiva = false;

// =====================================
// CONFIGURAÇÕES DE DIFICULDADE
// =====================================

const dificuldades = {
    facil: {
        velocidadeInicial: 5.5,
        aumentoFase: 0.35,
        velocidadeMaxima: 8
    },
    medio: {
        velocidadeInicial: 7,
        aumentoFase: 0.5,
        velocidadeMaxima: 10
    },
    dificil: {
        velocidadeInicial: 8.5,
        aumentoFase: 0.7,
        velocidadeMaxima: 12.5
    }
};

let dificuldadeAtual = "medio";

const LARGURA = campo.width;
const ALTURA = campo.height;

// =====================================
// CONFIGURAÇÕES
// =====================================

let pontuacao = 0;
let vidas = 3;
let fase = 1;

let jogoIniciado = false;
let animacao;

let modoBotao = "iniciar";

// =====================================
// SISTEMA DE ÁUDIO
// =====================================

const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

let contextoAudio = null;

function ativarAudio() {

    if (!AudioContextClass) return;

    if (!contextoAudio) {
        contextoAudio = new AudioContextClass();
    }

    if (contextoAudio.state === "suspended") {
        contextoAudio.resume();
    }

}

function tocarSom(tipo) {

    if (!contextoAudio) return;

    const agora = contextoAudio.currentTime;

    const oscilador = contextoAudio.createOscillator();
    const volume = contextoAudio.createGain();

    oscilador.connect(volume);
    volume.connect(contextoAudio.destination);

    let frequencia = 400;
    let frequenciaFinal = 400;
    let duracao = 0.1;
    let onda = "sine";

    switch (tipo) {

        case "parede":
            frequencia = 300;
            frequenciaFinal = 220;
            duracao = 0.07;
            break;

        case "plataforma":
            frequencia = 500;
            frequenciaFinal = 750;
            duracao = 0.12;
            break;

        case "bloco":
            frequencia = 650;
            frequenciaFinal = 450;
            duracao = 0.08;
            break;

        case "destruicao":
            frequencia = 900;
            frequenciaFinal = 350;
            duracao = 0.15;
            break;

        case "vida":
            frequencia = 180;
            frequenciaFinal = 70;
            duracao = 0.4;
            onda = "sawtooth";
            break;

        case "fim":
            frequencia = 220;
            frequenciaFinal = 60;
            duracao = 0.8;
            onda = "triangle";
            break;

    }

    oscilador.type = onda;

    oscilador.frequency.setValueAtTime(
        frequencia,
        agora
    );

    oscilador.frequency.exponentialRampToValueAtTime(
        frequenciaFinal,
        agora + duracao
    );

    volume.gain.setValueAtTime(
        0.15,
        agora
    );

    volume.gain.exponentialRampToValueAtTime(
        0.001,
        agora + duracao
    );

    oscilador.start(agora);
    oscilador.stop(agora + duracao);

}

// MELODIA

function tocarMelodia(notas) {

    if (!contextoAudio) return;

    notas.forEach(function(nota, indice) {

        const atraso = indice * 0.16;

        const agora = contextoAudio.currentTime + atraso;

        const oscilador = contextoAudio.createOscillator();
        const volume = contextoAudio.createGain();

        oscilador.connect(volume);
        volume.connect(contextoAudio.destination);

        oscilador.type = "sine";

        oscilador.frequency.setValueAtTime(
            nota,
            agora
        );

        volume.gain.setValueAtTime(
            0.12,
            agora
        );

        volume.gain.exponentialRampToValueAtTime(
            0.001,
            agora + 0.2
        );

        oscilador.start(agora);
        oscilador.stop(agora + 0.2);

    });

}

// =====================================
// RECORDE
// =====================================

let recorde = Number(
    localStorage.getItem("breakoutRecorde")
) || 0;

document.getElementById("recorde").textContent = recorde;

// =====================================
// INDICADOR DE FASE
// =====================================

const indicadorFase = document.createElement("div");

indicadorFase.innerHTML = `
    <span>FASE</span>
    <strong id="numeroFase">1</strong>
`;

indicadorFase.style.display = "flex";
indicadorFase.style.flexDirection = "column";
indicadorFase.style.alignItems = "center";
indicadorFase.style.gap = "3px";

indicadorFase.querySelector("span").style.cssText =
    "color:#999;font-size:12px;letter-spacing:2px;";

indicadorFase.querySelector("strong").style.cssText =
    "color:#00aaff;font-size:25px;";

document.querySelector(".informacoes").appendChild(indicadorFase);

// =====================================
// CONFIGURAÇÃO DAS FASES
// =====================================

const fases = [

    // FASE 1 - CLÁSSICA

    [
        "1111111111",
        "1111111111",
        "1111111111",
        "1111111111",
        "1111111111"
    ],

    // FASE 2 - ESCADA

    [
        "1111111111",
        "0111111110",
        "0011111100",
        "0001111000",
        "0000110000"
    ],

    // FASE 3 - PIRÂMIDE

    [
        "0000110000",
        "0001111000",
        "0011111100",
        "0111111110",
        "1111111111"
    ],

    // FASE 4 - X

    [
        "1000000001",
        "0100000010",
        "0010000100",
        "0001001000",
        "0000110000",
        "0001001000",
        "0010000100",
        "0100000010",
        "1000000001"
    ],

    // FASE 5 - RESISTÊNCIA

    [
        "2222222222",
        "2111111112",
        "1222222221",
        "2111111112",
        "2222222222"
    ]

];

// CORES DOS BLOCOS

// CORES DAS CAMADAS

const coresCamadas = [
    "#ff4757", // Vermelho
    "#ffa502", // Laranja
    "#f1c40f", // Amarelo
    "#2ecc71", // Verde
    "#00aaff"  // Azul
];

// =====================================
// PLATAFORMA
// =====================================

const plataforma = {

    largura: 110,
    altura: 14,

    x: LARGURA / 2 - 55,
    y: ALTURA - 40,

    velocidade: 8,

    direita: false,
    esquerda: false

};

// =====================================
// BOLINHA
// =====================================

const bola = {

    x: LARGURA / 2,
    y: plataforma.y - 10,

    raio: 8,

    velocidadeX: 3.5,
    velocidadeY: -4.5

};

// =====================================
// CONFIGURAÇÕES DOS BLOCOS
// =====================================

const configuracaoBlocos = {

    largura: 68,
    altura: 20,
    espacamento: 8,
    margemSuperior: 65

};

let blocos = [];

// =====================================
// VELOCIDADE POR FASE
// =====================================

function calcularVelocidade() {

    const configuracao = dificuldades[dificuldadeAtual];

    return Math.min(
        configuracao.velocidadeInicial +
        (fase - 1) * configuracao.aumentoFase,
        configuracao.velocidadeMaxima
    );

}

// =====================================
// CRIAR BLOCOS
// =====================================

// =====================================
// CRIAR BLOCOS
// =====================================

function criarBlocos() {

    blocos = [];

    const modelo = fases[(fase - 1) % fases.length];

    const colunas = Math.max(
        ...modelo.map(linha => linha.length)
    );

    const larguraTotal =
        colunas * (
            configuracaoBlocos.largura +
            configuracaoBlocos.espacamento
        ) - configuracaoBlocos.espacamento;

    const margemEsquerda = (LARGURA - larguraTotal) / 2;

    modelo.forEach(function(linha, indiceLinha) {

        // Define a cor conforme a camada
        const indiceCor = Math.min(
            coresCamadas.length - 1,
            Math.floor(indiceLinha * coresCamadas.length / modelo.length)
        );

        const cor = coresCamadas[indiceCor];

        for (let coluna = 0; coluna < linha.length; coluna++) {

            const resistencia = Number(linha[coluna]);

            if (resistencia === 0) continue;

            blocos.push({

                x: margemEsquerda +
                    coluna * (
                        configuracaoBlocos.largura +
                        configuracaoBlocos.espacamento
                    ),

                y: configuracaoBlocos.margemSuperior +
                    indiceLinha * (
                        configuracaoBlocos.altura +
                        configuracaoBlocos.espacamento
                    ),

                largura: configuracaoBlocos.largura,
                altura: configuracaoBlocos.altura,

                resistencia: resistencia,

                cor: cor,

                ativo: true

            });

        }

    });

}

// =====================================
// ATUALIZAR INFORMAÇÕES
// =====================================

function atualizarInformacoes() {

    document.getElementById("pontuacao").textContent = pontuacao;

    document.getElementById("vidas").textContent = vidas;

    document.getElementById("recorde").textContent = recorde;

    document.getElementById("numeroFase").textContent = fase;

}

// =====================================
// ATUALIZAR RECORDE
// =====================================

function atualizarRecorde() {

    if (pontuacao > recorde) {

        recorde = pontuacao;

        localStorage.setItem(
            "breakoutRecorde",
            recorde
        );

        atualizarInformacoes();

    }

}

// =====================================
// POSICIONAR BOLINHA
// =====================================

function posicionarBola() {

    bola.x = plataforma.x + plataforma.largura / 2;

    bola.y = plataforma.y - bola.raio;

    const velocidade = calcularVelocidade();

    bola.velocidadeX =
        (Math.random() > 0.5 ? 1 : -1) *
        velocidade * 0.45;

    bola.velocidadeY = -Math.sqrt(
        velocidade * velocidade -
        bola.velocidadeX * bola.velocidadeX
    );

}

// =====================================
// DESENHAR BLOCOS
// =====================================

// =====================================
// DESENHAR BLOCOS
// =====================================

function desenharBlocos() {

    blocos.forEach(function(bloco) {

        if (!bloco.ativo) return;

        const cor = bloco.cor;

        ctx.fillStyle = cor;

        ctx.shadowColor = cor;
        ctx.shadowBlur = 8;

        ctx.fillRect(
            bloco.x,
            bloco.y,
            bloco.largura,
            bloco.altura
        );

        ctx.shadowBlur = 0;

        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.lineWidth = 1;

        ctx.strokeRect(
            bloco.x,
            bloco.y,
            bloco.largura,
            bloco.altura
        );

    });

}
// =====================================
// DESENHAR PLATAFORMA
// =====================================

function desenharPlataforma() {

    ctx.fillStyle = "#008cff";

    ctx.shadowColor = "#00aaff";
    ctx.shadowBlur = 12;

    ctx.fillRect(
        plataforma.x,
        plataforma.y,
        plataforma.largura,
        plataforma.altura
    );

    ctx.shadowBlur = 0;

}

// =====================================
// DESENHAR BOLINHA
// =====================================

function desenharBola() {

    ctx.beginPath();

    ctx.arc(
        bola.x,
        bola.y,
        bola.raio,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#ffffff";

    ctx.shadowColor = "#00aaff";
    ctx.shadowBlur = 15;

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.closePath();

}

// =====================================
// DESENHAR CAMPO
// =====================================

function desenharCampo() {

    ctx.clearRect(0, 0, LARGURA, ALTURA);

    ctx.fillStyle = "#05080e";

    ctx.fillRect(0, 0, LARGURA, ALTURA);

    desenharBlocos();

    desenharPlataforma();

    desenharBola();

}

// =====================================
// MOVIMENTAR PLATAFORMA
// =====================================

function movimentarPlataforma() {

    if (plataforma.esquerda) {
        plataforma.x -= plataforma.velocidade;
    }

    if (plataforma.direita) {
        plataforma.x += plataforma.velocidade;
    }

    plataforma.x = Math.max(
        0,
        Math.min(
            LARGURA - plataforma.largura,
            plataforma.x
        )
    );

}

// =====================================
// COLISÃO COM BLOCOS
// =====================================

function verificarColisaoBlocos() {

    for (let i = 0; i < blocos.length; i++) {

        const bloco = blocos[i];

        if (!bloco.ativo) continue;

        const pontoX = Math.max(
            bloco.x,
            Math.min(
                bola.x,
                bloco.x + bloco.largura
            )
        );

        const pontoY = Math.max(
            bloco.y,
            Math.min(
                bola.y,
                bloco.y + bloco.altura
            )
        );

        const distanciaX = bola.x - pontoX;
        const distanciaY = bola.y - pontoY;

        const distancia = Math.sqrt(
            distanciaX * distanciaX +
            distanciaY * distanciaY
        );

        if (distancia <= bola.raio) {

            bloco.resistencia--;

            if (bloco.resistencia <= 0) {

                bloco.ativo = false;

                pontuacao += 10;

                tocarSom("destruicao");

                atualizarRecorde();

                atualizarInformacoes();

            } else {

                tocarSom("bloco");

            }

            const bolaAnteriorX = bola.x - bola.velocidadeX;
            const bolaAnteriorY = bola.y - bola.velocidadeY;

            if (
                bolaAnteriorY + bola.raio <= bloco.y ||
                bolaAnteriorY - bola.raio >= bloco.y + bloco.altura
            ) {

                bola.velocidadeY *= -1;

            } else {

                bola.velocidadeX *= -1;

            }

            if (blocos.every(b => !b.ativo)) {
                concluirFase();
            }

            return;

        }

    }

}

// =====================================
// MOVIMENTAR BOLINHA
// =====================================

function movimentarBola() {

    bola.x += bola.velocidadeX;

    bola.y += bola.velocidadeY;

    // PAREDE ESQUERDA

    if (bola.x - bola.raio <= 0) {

        bola.x = bola.raio;

        bola.velocidadeX *= -1;

        tocarSom("parede");

    }

    // PAREDE DIREITA

    if (bola.x + bola.raio >= LARGURA) {

        bola.x = LARGURA - bola.raio;

        bola.velocidadeX *= -1;

        tocarSom("parede");

    }

    // TETO

    if (bola.y - bola.raio <= 0) {

        bola.y = bola.raio;

        bola.velocidadeY *= -1;

        tocarSom("parede");

    }

    verificarColisaoBlocos();

    if (!jogoIniciado) return;

    // COLISÃO COM PLATAFORMA

    if (

        bola.velocidadeY > 0 &&

        bola.y + bola.raio >= plataforma.y &&

        bola.y - bola.raio <= plataforma.y + plataforma.altura &&

        bola.x >= plataforma.x &&

        bola.x <= plataforma.x + plataforma.largura

    ) {

        let impacto = (

            bola.x - (
                plataforma.x + plataforma.largura / 2
            )

        ) / (plataforma.largura / 2);

        impacto = Math.max(-1, Math.min(1, impacto));

        const velocidade = calcularVelocidade();

        bola.velocidadeX = impacto * velocidade * 0.85;

        bola.velocidadeY = -Math.sqrt(
            velocidade * velocidade -
            bola.velocidadeX * bola.velocidadeX
        );

        bola.y = plataforma.y - bola.raio;

        tocarSom("plataforma");

    }

    // BOLINHA CAIU

    if (bola.y - bola.raio > ALTURA) {
        perderVida();
    }

}

// =====================================
// PAUSAR E CONTINUAR
// =====================================

function alternarPausa() {

    if (contagemAtiva) return;

    if (modoBotao === "pausado") {

        continuarJogo();

        return;

    }

    if (!jogoIniciado) return;

    jogoIniciado = false;

    plataforma.esquerda = false;
    plataforma.direita = false;

    cancelAnimationFrame(animacao);

    modoBotao = "pausado";

    mensagem.classList.remove("oculto");

    seletorDificuldade.style.display = "none";

    mensagem.querySelector("h2").textContent = "JOGO PAUSADO";

    mensagem.querySelector("p").textContent =
        "Pressione ENTER ou clique em continuar.";

    btnIniciar.textContent = "CONTINUAR";

    btnPausar.textContent = "CONTINUAR";

}

function continuarJogo() {

    if (modoBotao !== "pausado") return;

    modoBotao = "jogo";

    jogoIniciado = true;

    mensagem.classList.add("oculto");

    btnPausar.textContent = "PAUSAR";

    atualizarJogo();

}

// =====================================
// PERDER VIDA
// =====================================

function perderVida() {

    vidas--;

    jogoIniciado = false;

    cancelAnimationFrame(animacao);

    tocarSom("vida");

    atualizarInformacoes();

    campo.classList.remove("perdendo-vida");

    void campo.offsetWidth;

    campo.classList.add("perdendo-vida");

    if (vidas <= 0) {

        temporizadorVida = setTimeout(function() {

            campo.classList.remove("perdendo-vida");

            finalizarJogo();

        }, 600);

        return;

    }

    temporizadorVida = setTimeout(function() {

        campo.classList.remove("perdendo-vida");

        posicionarBola();

        jogoIniciado = true;

        atualizarJogo();

    }, 600);

}

// =====================================
// FINALIZAR JOGO
// =====================================

function finalizarJogo() {

    clearTimeout(temporizadorVida);

    campo.classList.remove("perdendo-vida");

    jogoIniciado = false;

    btnPausar.textContent = "PAUSAR";

    seletorDificuldade.style.display = "block";

    modoBotao = "reiniciar";

    mensagem.classList.remove("oculto");

    mensagem.querySelector("h2").textContent = "FIM DE JOGO";

    mensagem.querySelector("p").textContent =
        "Você chegou à fase " + fase +
        ". Pontuação: " + pontuacao;

    btnIniciar.textContent = "JOGAR NOVAMENTE";

    tocarSom("fim");

    atualizarRecorde();

    desenharCampo();

}

// =====================================
// CONCLUIR FASE
// =====================================

function concluirFase() {

    jogoIniciado = false;

    modoBotao = "proxima";

    atualizarRecorde();

    fase++;

    atualizarInformacoes();

    mensagem.classList.remove("oculto");

    seletorDificuldade.style.display = "none";

    mensagem.querySelector("h2").textContent =
        "FASE CONCLUÍDA!";

    mensagem.querySelector("p").textContent =
        "Prepare-se para a fase " + fase +
        "! A velocidade aumentou.";

    btnIniciar.textContent = "PRÓXIMA FASE";

    tocarMelodia([523, 659, 784, 1047]);

    desenharCampo();

}

// =====================================
// AVANÇAR FASE
// =====================================

function avancarFase() {

    modoBotao = "jogo";

    btnPausar.textContent = "PAUSAR";

    criarBlocos();

    plataforma.x = LARGURA / 2 - plataforma.largura / 2;

    posicionarBola();

    atualizarInformacoes();

    mensagem.classList.add("oculto");

    jogoIniciado = true;

    desenharCampo();

    atualizarJogo();

}

// =====================================
// ATUALIZAR JOGO
// =====================================

function atualizarJogo() {

    if (!jogoIniciado) return;

    movimentarPlataforma();

    movimentarBola();

    desenharCampo();

    if (jogoIniciado) {
        animacao = requestAnimationFrame(atualizarJogo);
    }

}

// =====================================
// INICIAR JOGO
// =====================================

function iniciarJogo() {

    cancelAnimationFrame(animacao);

    clearTimeout(temporizadorVida);

    campo.classList.remove("perdendo-vida");

    btnPausar.textContent = "PAUSAR";

    dificuldadeAtual = seletorDificuldade.value;

    seletorDificuldade.style.display = "none";

    pontuacao = 0;

    vidas = 3;

    fase = 1;

    plataforma.x = LARGURA / 2 - plataforma.largura / 2;

    plataforma.direita = false;
    plataforma.esquerda = false;

    criarBlocos();

    posicionarBola();

    jogoIniciado = true;

    modoBotao = "jogo";

    mensagem.classList.add("oculto");

    atualizarInformacoes();

    desenharCampo();

    atualizarJogo();

}

// =====================================
// REINICIAR JOGO
// =====================================

function reiniciarJogo() {

    cancelAnimationFrame(animacao);

    clearTimeout(temporizadorVida);

    campo.classList.remove("perdendo-vida");

    btnPausar.textContent = "PAUSAR";

    seletorDificuldade.style.display = "block";

    jogoIniciado = false;

    pontuacao = 0;

    vidas = 3;

    fase = 1;

    plataforma.x = LARGURA / 2 - plataforma.largura / 2;

    plataforma.direita = false;
    plataforma.esquerda = false;

    criarBlocos();

    posicionarBola();

    modoBotao = "iniciar";

    mensagem.querySelector("h2").textContent = "BREAKOUT";

    mensagem.querySelector("p").textContent =
        "Destrua todos os blocos e faça a maior pontuação!";

    btnIniciar.textContent = "INICIAR JOGO";

    mensagem.classList.remove("oculto");

    atualizarInformacoes();

    desenharCampo();

}

// =====================================
// CONTROLES DO TECLADO
// =====================================

document.addEventListener("keydown", function(event) {

    if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight"
    ) {
        event.preventDefault();
    }

    if (
        event.key === "ArrowLeft" ||
        event.key === "a" ||
        event.key === "A"
    ) {
        plataforma.esquerda = true;
    }

    if (
        event.key === "ArrowRight" ||
        event.key === "d" ||
        event.key === "D"
    ) {
        plataforma.direita = true;
    }

});

document.addEventListener("keyup", function(event) {

    if (
        event.key === "ArrowLeft" ||
        event.key === "a" ||
        event.key === "A"
    ) {
        plataforma.esquerda = false;
    }

    if (
        event.key === "ArrowRight" ||
        event.key === "d" ||
        event.key === "D"
    ) {
        plataforma.direita = false;
    }

});

// =====================================
// CONTROLE PELO MOUSE / CURSOR DA TV
// =====================================

// Ao movimentar o cursor sobre o campo, a plataforma acompanha
// sua posição horizontal. Isso também permite testar o direcional
// do mini teclado quando a TV o interpreta como movimento do mouse.
campo.addEventListener("mousemove", function(event) {

    if (!jogoIniciado) return;

    const retangulo = campo.getBoundingClientRect();

    const escalaX = LARGURA / retangulo.width;
    const posicaoX = (event.clientX - retangulo.left) * escalaX;

    plataforma.x = Math.max(
        0,
        Math.min(
            LARGURA - plataforma.largura,
            posicaoX - plataforma.largura / 2
        )
    );

    // Evita conflito entre o mouse e uma tecla que esteja pressionada.
    plataforma.esquerda = false;
    plataforma.direita = false;

});

// =====================================
// CONTROLES POR BOTÕES DIRECIONAIS
// =====================================

function iniciarMovimentoDirecional(botao, direcao) {

    botao.addEventListener("pointerdown", function(event) {

        event.preventDefault();

        if (!jogoIniciado) return;

        plataforma.esquerda = direcao === "esquerda";
        plataforma.direita = direcao === "direita";

        if (botao.setPointerCapture) {
            botao.setPointerCapture(event.pointerId);
        }
    });

    function pararMovimento(event) {
        if (event) event.preventDefault();

        if (direcao === "esquerda") {
            plataforma.esquerda = false;
        } else {
            plataforma.direita = false;
        }
    }

    botao.addEventListener("pointerup", pararMovimento);
    botao.addEventListener("pointercancel", pararMovimento);
    botao.addEventListener("lostpointercapture", pararMovimento);
}

iniciarMovimentoDirecional(btnEsquerda, "esquerda");
iniciarMovimentoDirecional(btnDireita, "direita");

// Garante que a plataforma pare se o dedo ou o mouse sair da janela.
window.addEventListener("pointerup", function() {
    plataforma.esquerda = false;
    plataforma.direita = false;
});

window.addEventListener("blur", function() {
    plataforma.esquerda = false;
    plataforma.direita = false;
});

// =====================================
// BOTÕES
// =====================================

btnIniciar.addEventListener("click", function() {
    executarAcaoPrincipal();
});

btnReiniciar.addEventListener("click", reiniciarJogo);

btnPausar.addEventListener("click", alternarPausa);

// =====================================
// CONTROLES GERAIS: ENTER, ESPAÇO E ESC
// =====================================

function executarAcaoPrincipal() {

    // Durante a contagem, nenhum comando pode iniciar outra ação.
    if (contagemAtiva) return;

    ativarAudio();

    // Iniciar uma partida nova ou reiniciar após o fim.
    if (modoBotao === "iniciar" || modoBotao === "reiniciar") {
        iniciarContagemRegressiva(iniciarJogo);
        return;
    }

    // Avançar para a próxima fase.
    if (modoBotao === "proxima") {
        iniciarContagemRegressiva(avancarFase);
        return;
    }

    // Pausar ou continuar a partida.
    if (jogoIniciado || modoBotao === "pausado") {
        alternarPausa();
    }

}

function voltarParaIndex() {

    // Interrompe todos os temporizadores e animações antes de sair.
    clearTimeout(temporizadorVida);
    clearTimeout(temporizadorContagem);
    cancelAnimationFrame(animacao);

    temporizadorVida = null;
    temporizadorContagem = null;
    contagemAtiva = false;
    jogoIniciado = false;

    plataforma.esquerda = false;
    plataforma.direita = false;

    window.location.href = "index.html";

}

document.addEventListener("keydown", function(event) {

    const tecla = event.key;
    const teclaEnter = tecla === "Enter" || event.keyCode === 13;
    const teclaEspaco =
        event.code === "Space" || tecla === " " || event.keyCode === 32;
    const teclaEscape = tecla === "Escape" || event.keyCode === 27;

    if (teclaEscape) {
        event.preventDefault();
        if (event.repeat) return;
        voltarParaIndex();
        return;
    }

    if (teclaEnter || teclaEspaco) {
        event.preventDefault();

        // Evita repetir a ação enquanto a tecla permanece pressionada.
        if (event.repeat) return;

        executarAcaoPrincipal();
        return;
    }

    if (
        tecla === "ArrowLeft" ||
        tecla === "ArrowRight" ||
        tecla === "a" ||
        tecla === "A" ||
        tecla === "d" ||
        tecla === "D"
    ) {
        event.preventDefault();
    }

    if (tecla === "ArrowLeft" || tecla === "a" || tecla === "A") {
        plataforma.esquerda = true;
    }

    if (tecla === "ArrowRight" || tecla === "d" || tecla === "D") {
        plataforma.direita = true;
    }

});

// =====================================
// CONTAGEM REGRESSIVA
// =====================================

function iniciarContagemRegressiva(callback) {

    // Impede duas contagens ou dois inícios simultâneos.
    if (contagemAtiva) return;

    contagemAtiva = true;

    // Remove qualquer contagem anterior que ainda esteja agendada.
    clearTimeout(temporizadorContagem);
    temporizadorContagem = null;

    const elemento = document.getElementById("contagemRegressiva");
    const numero = document.getElementById("numeroContagem");

    const sequencia = ["3", "2", "1", "VAI!"];
    let indice = 0;

    elemento.classList.remove("oculto");

    function executarContagem() {

        if (indice >= sequencia.length) {

            elemento.classList.add("oculto");

            contagemAtiva = false;
            temporizadorContagem = null;

            callback();
            return;

        }

        const textoAtual = sequencia[indice];
        numero.textContent = textoAtual;

        // Reinicia a animação visual de cada número.
        numero.style.animation = "none";
        void numero.offsetWidth;
        numero.style.animation = "animarContagem 0.8s ease";

        indice++;

        // O "VAI!" fica visível por meio segundo.
        const duracao = textoAtual === "VAI!" ? 500 : 1000;

        temporizadorContagem = setTimeout(executarContagem, duracao);

    }

    executarContagem();

}

// =====================================
// INICIALIZAÇÃO
// =====================================

seletorDificuldade.style.display = "block";

btnPausar.textContent = "PAUSAR";

criarBlocos();

posicionarBola();

atualizarInformacoes();

desenharCampo();