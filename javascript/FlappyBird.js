const canvas = document.getElementById("canvasJogo");
const ctx = canvas.getContext("2d");

const mensagem = document.getElementById("mensagem");
const btnIniciar = document.getElementById("btnIniciar");

const elementoPontuacao = document.getElementById("pontuacao");
const elementoRecorde = document.getElementById("recorde");

let jogoAtivo = false;
let pausado = false;
let morrendo = false;
let animacao = null;
let tempoMorte = 0;
let animandoFaixaRecorde = false;
let faixaRecordeX = 0;
let faixaRecordeLargura = 0;
let faixaExibidaNestaPartida = false;

let pontuacao = 0;
let recorde = Number(localStorage.getItem("flappyRecorde")) || 0;
let recordeInicialPartida = recorde;

elementoRecorde.textContent = recorde;

const elementoPartidas = document.getElementById("totalPartidas");
const elementoCanos = document.getElementById("totalCanos");
const elementoMedia = document.getElementById("mediaPontuacao");
const seletorPassarinho = document.getElementById("seletorPassarinho");
const btnSomAmbiente = document.getElementById("btnSomAmbiente");
const avisoConquista = document.getElementById("avisoConquista");

let estatisticas = JSON.parse(localStorage.getItem("flappyEstatisticas") ||
    '{"partidas":0,"canos":0,"pontosAcumulados":0}');
let partidaRegistrada = false;
let conquistaAtivaAte = 0;
let ultimaConquista = 0;
let somAmbienteAtivo = true;
let temporizadorAmbiente = null;
let ultimoTrovão = 0;
let indiceMusicaAmbiente = 0;
let relampagoAte = 0;
let deslocamentoNuvens = 0;
let tempoVento = 0;

const passarinhoCores = [
    { id: "classico", nome: "Clássico", desbloqueio: 0, corpo: "#ffd21c", asa: "#e9a900", bico: "#f47721" },
    { id: "azul", nome: "Azul (25 pontos)", desbloqueio: 25, corpo: "#42c9ff", asa: "#1689c4", bico: "#ff9d35" },
    { id: "vermelho", nome: "Vermelho (50 pontos)", desbloqueio: 50, corpo: "#ff5b5b", asa: "#c92d3b", bico: "#ffc247" },
    { id: "roxo", nome: "Roxo (100 pontos)", desbloqueio: 100, corpo: "#bd83ff", asa: "#8044c7", bico: "#ffd05a" },
    { id: "dourado", nome: "Dourado (200 pontos)", desbloqueio: 200, corpo: "#ffdc55", asa: "#d99b19", bico: "#ff783b" },
    { id: "verde", nome: "Verde (300 pontos)", desbloqueio: 300, corpo: "#54d66b", asa: "#249b45", bico: "#f4a340" },
    { id: "turquesa", nome: "Turquesa (400 pontos)", desbloqueio: 400, corpo: "#36d6c5", asa: "#159b91", bico: "#ffad45" },
    { id: "laranja", nome: "Laranja (500 pontos)", desbloqueio: 500, corpo: "#ff9638", asa: "#d95c20", bico: "#ffe06a" },
    { id: "rosa", nome: "Rosa (600 pontos)", desbloqueio: 600, corpo: "#ff91c8", asa: "#d94d91", bico: "#ffc34d" },
    { id: "prata", nome: "Prateado (700 pontos)", desbloqueio: 700, corpo: "#d9e2ec", asa: "#8b9bab", bico: "#ffad45" },
    { id: "violeta", nome: "Violeta (800 pontos)", desbloqueio: 800, corpo: "#985bdb", asa: "#6335a3", bico: "#ffd05a" },
    { id: "turbo", nome: "Turbo (900 pontos)", desbloqueio: 900, corpo: "#f2f2f2", asa: "#e43d3d", bico: "#ffb52e" },
    { id: "oceano", nome: "Oceano (1000 pontos)", desbloqueio: 1000, corpo: "#2679d8", asa: "#17458e", bico: "#ffd05a" },
    { id: "limao", nome: "Limão (1100 pontos)", desbloqueio: 1100, corpo: "#d5ef43", asa: "#8da927", bico: "#f58b32" },
    { id: "flamingo", nome: "Flamingo (1200 pontos)", desbloqueio: 1200, corpo: "#ff6f9f", asa: "#d83c72", bico: "#333333" },
    { id: "coruja", nome: "Coruja (1300 pontos)", desbloqueio: 1300, corpo: "#a8754c", asa: "#69452f", bico: "#f5c342" },
    { id: "papagaio", nome: "Papagaio (1400 pontos)", desbloqueio: 1400, corpo: "#25bd69", asa: "#e63e3e", bico: "#f5d23d" },
    { id: "arara", nome: "Arara (1500 pontos)", desbloqueio: 1500, corpo: "#2589e8", asa: "#e94343", bico: "#f5d23d" },
    { id: "aguia", nome: "Águia (1600 pontos)", desbloqueio: 1600, corpo: "#9b6845", asa: "#5e3c2c", bico: "#f4c542" },
    { id: "pica_pau", nome: "Pica-pau (1700 pontos)", desbloqueio: 1700, corpo: "#f0eee8", asa: "#222222", bico: "#f2c230" }
];
let passarinhoSelecionado = localStorage.getItem("flappyPassarinho") || "classico";

const medalhas = [
    { pontos: 10, nome: "Primeiro voo" },
    { pontos: 25, nome: "Piloto iniciante" },
    { pontos: 50, nome: "Piloto experiente" },
    { pontos: 100, nome: "Mestre dos céus" },
    { pontos: 200, nome: "Lenda dos ares" }
];
let medalhasConquistadas = JSON.parse(localStorage.getItem("flappyMedalhas") || "[]");

function salvarEstatisticas() {
    localStorage.setItem("flappyEstatisticas", JSON.stringify(estatisticas));
    atualizarPainelEstatisticas();
}

function atualizarPainelEstatisticas() {
    if (elementoPartidas) elementoPartidas.textContent = estatisticas.partidas;
    if (elementoCanos) elementoCanos.textContent = estatisticas.canos;
    if (elementoMedia) {
        const media = estatisticas.partidas ?
            (estatisticas.pontosAcumulados / estatisticas.partidas).toFixed(1) : "0";
        elementoMedia.textContent = media;
    }
}

function atualizarSeletorPassarinhos() {
    if (!seletorPassarinho) return;
    seletorPassarinho.innerHTML = "";
    passarinhoCores.forEach(ave => {
        const opcao = document.createElement("option");
        opcao.value = ave.id;
        opcao.textContent = ave.nome;
        opcao.disabled = recorde < ave.desbloqueio;
        seletorPassarinho.appendChild(opcao);
    });
    const selecionavel = passarinhoCores.find(ave => ave.id === passarinhoSelecionado && recorde >= ave.desbloqueio);
    if (!selecionavel) passarinhoSelecionado = "classico";
    seletorPassarinho.value = passarinhoSelecionado;
}

function verificarMedalhas() {
    medalhas.forEach(medalha => {
        if (pontuacao >= medalha.pontos && !medalhasConquistadas.includes(medalha.pontos)) {
            medalhasConquistadas.push(medalha.pontos);
            localStorage.setItem("flappyMedalhas", JSON.stringify(medalhasConquistadas));
            exibirConquista("MEDALHA: " + medalha.nome);
        }
    });
    atualizarSeletorPassarinhos();
}

function exibirConquista(texto) {
    if (!avisoConquista) return;
    avisoConquista.textContent = texto;
    avisoConquista.classList.remove("mostrar");
    void avisoConquista.offsetWidth;
    avisoConquista.classList.add("mostrar");
    conquistaAtivaAte = performance.now() + 2300;
    somConquista();
}

function somConquista() {
    if (!somAmbienteAtivo || !audio) return;
    [784, 988, 1175].forEach((freq, i) => {
        setTimeout(() => tocarSom(freq, 0.13, "sine", 0.045), i * 110);
    });
}

atualizarPainelEstatisticas();
atualizarSeletorPassarinhos();

// SISTEMA DE ÁUDIO

const AudioContextAPI = window.AudioContext || window.webkitAudioContext;
const audio = new AudioContextAPI();
const volumeGeral = audio.createGain();
volumeGeral.gain.value = 1;
volumeGeral.connect(audio.destination);

function tocarSom(frequencia, duracao, tipo = "square", volume = 0.08) {

    // O botão de som controla TODOS os sons do jogo.
    if (!somAmbienteAtivo) return;

    const oscilador = audio.createOscillator();
    const ganho = audio.createGain();

    oscilador.type = tipo;
    oscilador.frequency.value = frequencia;

    ganho.gain.setValueAtTime(volume, audio.currentTime);

    ganho.gain.exponentialRampToValueAtTime(
        0.001,
        audio.currentTime + duracao
    );

    oscilador.connect(ganho);
    ganho.connect(volumeGeral);

    oscilador.start();
    oscilador.stop(audio.currentTime + duracao);
}

// SOM DE PONTUAÇÃO

function somPontuacao() {

    tocarSom(880, 0.09);

    setTimeout(() => {
        tocarSom(1320, 0.12);
    }, 70);
}

// SOM DE MORTE

function somMorte() {

    tocarSom(400, 0.15, "sawtooth", 0.10);

    setTimeout(() => {
        tocarSom(250, 0.25, "sawtooth", 0.10);
    }, 100);
}

// SOM DE VITÓRIA - NOVO RECORDE

function somVitoria() {

    const notas = [523, 659, 784, 1047, 1318];

    notas.forEach((frequencia, indice) => {

        setTimeout(() => {
            tocarSom(frequencia, 0.18, "square", 0.10);
        }, indice * 130);

    });
}

function somTrovao() {
    if (!somAmbienteAtivo || audio.state !== "running") return;
    const oscilador = audio.createOscillator();
    const ganho = audio.createGain();
    oscilador.type = "triangle";
    oscilador.frequency.setValueAtTime(85, audio.currentTime);
    oscilador.frequency.exponentialRampToValueAtTime(28, audio.currentTime + 0.8);
    ganho.gain.setValueAtTime(0.0001, audio.currentTime);
    ganho.gain.linearRampToValueAtTime(0.12, audio.currentTime + 0.08);
    ganho.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 1.1);
    oscilador.connect(ganho);
    ganho.connect(volumeGeral);
    oscilador.start();
    oscilador.stop(audio.currentTime + 1.15);
}

function somVento() {
    if (!somAmbienteAtivo || audio.state !== "running") return;
    tocarSom(110 + Math.random() * 35, 0.7, "sine", 0.012);
}

function alternarSomAmbiente() {
    somAmbienteAtivo = !somAmbienteAtivo;

    // Silencia imediatamente inclusive sons que já estavam tocando.
    const volumeAlvo = somAmbienteAtivo ? 1 : 0;
    volumeGeral.gain.cancelScheduledValues(audio.currentTime);
    volumeGeral.gain.setTargetAtTime(volumeAlvo, audio.currentTime, 0.015);

    if (btnSomAmbiente) {
        btnSomAmbiente.textContent = somAmbienteAtivo ? "SOM: LIGADO" : "SOM: DESLIGADO";
    }

    if (!somAmbienteAtivo) {
        if (temporizadorAmbiente) {
            clearInterval(temporizadorAmbiente);
            temporizadorAmbiente = null;
        }
    } else if (jogoAtivo) {
        iniciarSonsAmbiente();
    }
}

function iniciarSonsAmbiente() {
    if (!somAmbienteAtivo || temporizadorAmbiente) return;
    temporizadorAmbiente = setInterval(() => {
        if (!somAmbienteAtivo || !jogoAtivo) return;
        if (climaAtual === "chuva" && Math.random() < 0.35) somVento();
        if (climaAtual === "chuva" && Math.random() < 0.09) somTrovao();
        if (climaAtual === "neve" && Math.random() < 0.12) somVento();

        // Pequena sequência ambiente, discreta e opcional.
        const notasAmbiente = [392, 494, 587, 494, 440, 523, 659, 523];
        if (indiceMusicaAmbiente % 3 === 0) {
            tocarSom(notasAmbiente[indiceMusicaAmbiente % notasAmbiente.length], 0.65, "sine", 0.022);
        }
        indiceMusicaAmbiente++;
    }, 2600);
}

if (btnSomAmbiente) btnSomAmbiente.addEventListener("click", alternarSomAmbiente);
if (seletorPassarinho) {
    seletorPassarinho.addEventListener("change", () => {
        passarinhoSelecionado = seletorPassarinho.value;
        localStorage.setItem("flappyPassarinho", passarinhoSelecionado);
    });
}

// CONFIGURAÇÕES

const chaoY = 560;

const configuracao = {
    velocidadeCanos: 2.5,
    larguraCano: 55,
    distanciaCanos: 165,
    intervaloCanos: 100
};

// PASSARINHO

const passarinho = {
    x: 90,
    y: 280,
    largura: 34,
    altura: 26,
    velocidade: 0,
    gravidade: 0.35,
    impulso: -6.5,
    rotacao: 0,
    asa: 0
};

// OBSTÁCULOS

let canos = [];
let contadorCanos = 0;

// SISTEMA DE TEMPO E CLIMA
const ambientes = [
    { nome: "dia", ceuTopo: [112,197,206], ceuBase: [192,237,238], chao: [222,216,149], grama: [117,191,53], terra: [180,155,85], nuvem: [255,255,255] },
    { nome: "fim de tarde", ceuTopo: [238,139,83], ceuBase: [250,198,133], chao: [190,145,91], grama: [111,143,63], terra: [117,82,57], nuvem: [255,220,190] },
    { nome: "noite", ceuTopo: [10,18,48], ceuBase: [35,55,92], chao: [75,83,99], grama: [55,104,74], terra: [67,61,67], nuvem: [145,158,180] },
    { nome: "amanhecer", ceuTopo: [91,117,169], ceuBase: [255,190,139], chao: [190,174,132], grama: [105,155,78], terra: [133,108,77], nuvem: [255,220,205] }
];

let ambienteAtual = ambientes[0];
let ambienteInicialTransicao = ambientes[0];
let ambienteAlvo = ambientes[0];
let climaAtual = "nenhum";
let climaAlvo = "nenhum";
let progressoTransicao = 1;
let pontoInicioTransicao = 0;

const particulasClima = Array.from({ length: 75 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    velocidade: 2 + Math.random() * 4,
    tamanho: 1 + Math.random() * 2
}));

const estrelas = Array.from({ length: 35 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * 470,
    raio: 0.5 + Math.random() * 1.3
}));

function sortearClima() {
    const sorteio = Math.random();
    if (sorteio < 0.48) return "nenhum";
    if (sorteio < 0.78) return "chuva";
    return "neve";
}

function sortearAmbiente() {
    const opcoes = ambientes.filter(ambiente => ambiente !== ambienteAlvo);
    return opcoes[Math.floor(Math.random() * opcoes.length)];
}

function iniciarTransicaoAmbiente() {
    ambienteInicialTransicao = obterAmbienteInterpolado();
    ambienteAlvo = sortearAmbiente();
    climaAlvo = sortearClima();
    pontoInicioTransicao = pontuacao;
    progressoTransicao = 0;
}

function obterAmbienteInterpolado() {
    const t = Math.max(0, Math.min(1, progressoTransicao));
    const resultado = {};

    for (const propriedade of ["ceuTopo", "ceuBase", "chao", "grama", "terra", "nuvem"]) {
        resultado[propriedade] = ambienteInicialTransicao[propriedade].map((valor, indice) =>
            Math.round(valor + (ambienteAlvo[propriedade][indice] - valor) * t)
        );
    }

    resultado.nome = t < 0.5 ? ambienteInicialTransicao.nome : ambienteAlvo.nome;
    return resultado;
}

function atualizarAmbiente() {
    if (pontuacao > 0 && pontuacao % 10 === 0 &&
        pontoInicioTransicao !== pontuacao) {
        iniciarTransicaoAmbiente();
    }

    if (progressoTransicao < 1) {
        progressoTransicao = Math.min(1, (pontuacao - pontoInicioTransicao) / 3);
        ambienteAtual = obterAmbienteInterpolado();

        if (progressoTransicao >= 1) {
            climaAtual = climaAlvo;
        }
    }

    // Mantém o clima anterior durante a transição e mistura o novo gradualmente.
    if (progressoTransicao >= 1) {
        ambienteAtual = ambienteAlvo;
        climaAtual = climaAlvo;
    }
}

function corRGB(cor, alpha = 1) {
    return `rgba(${cor[0]}, ${cor[1]}, ${cor[2]}, ${alpha})`;
}

function atualizarParticulasClima() {
    if (climaAtual === "nenhum" && climaAlvo === "nenhum") return;
    tempoVento += 0.025;
    const tipo = progressoTransicao >= 1 ? climaAtual : climaAlvo;
    particulasClima.forEach(particula => {
        particula.y += particula.velocidade * (tipo === "neve" ? 0.42 : 1.15);
        particula.x += tipo === "neve" ? Math.sin(tempoVento + particula.y * 0.025) * 0.8 : -1.5;
        if (particula.y > canvas.height || particula.x < -8) {
            particula.y = -10 - Math.random() * 30;
            particula.x = Math.random() * (canvas.width + 20);
        }
    });
    if (tipo === "chuva" && Math.random() < 0.0018 && performance.now() > ultimoTrovão + 5000) {
        ultimoTrovão = performance.now();
        relampagoAte = performance.now() + 150;
        somTrovao();
    }
}

// INICIAR JOGO

function iniciarJogo() {

    if (audio.state === "suspended") {
        audio.resume();
    }

    if (temporizadorAmbiente) {
        clearInterval(temporizadorAmbiente);
        temporizadorAmbiente = null;
    }

    partidaRegistrada = false;
    passarinho.y = 280;
    passarinho.velocidade = 0;
    passarinho.rotacao = 0;
    passarinho.asa = 0;

    pontuacao = 0;
    recordeInicialPartida = recorde;

    canos = [];
    contadorCanos = 0;

    // Cada partida começa novamente em um dia claro.
    ambienteAtual = ambientes[0];
    ambienteInicialTransicao = ambientes[0];
    ambienteAlvo = ambientes[0];
    climaAtual = "nenhum";
    climaAlvo = "nenhum";
    progressoTransicao = 1;
    pontoInicioTransicao = 0;

    tempoMorte = 0;
    morrendo = false;
    faixaExibidaNestaPartida = false;

    elementoPontuacao.textContent = pontuacao;

    pausado = false;
    jogoAtivo = true;
    iniciarSonsAmbiente();

    mensagem.style.display = "none";

    btnIniciar.textContent = "JOGAR NOVAMENTE";

    cancelAnimationFrame(animacao);

    atualizar();
}

// ANIMAÇÃO DA FAIXA DE NOVO RECORDE

function exibirNovoRecorde() {

    // A faixa aparece no máximo uma vez por partida.
    if (faixaExibidaNestaPartida) return;

    faixaExibidaNestaPartida = true;

    jogoAtivo = false;
    animandoFaixaRecorde = true;

    faixaRecordeLargura = 430;
    faixaRecordeX = canvas.width;

    somVitoria();
}

function atualizarFaixaRecorde() {

    faixaRecordeX -= 5;

    if (faixaRecordeX + faixaRecordeLargura < 0) {
        animandoFaixaRecorde = false;
        jogoAtivo = true;
    }
}

function desenharFaixaRecorde() {

    ctx.save();

    ctx.fillStyle = "rgba(255, 193, 7, 0.96)";
    ctx.fillRect(faixaRecordeX, 235, faixaRecordeLargura, 105);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.strokeRect(faixaRecordeX, 235, faixaRecordeLargura, 105);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#202020";
    ctx.font = "bold 25px Arial";
    ctx.fillText("NOVO RECORDE!", faixaRecordeX + faixaRecordeLargura / 2, 275);

    ctx.font = "bold 17px Arial";
    ctx.fillText("PARABÉNS!", faixaRecordeX + faixaRecordeLargura / 2, 310);

    ctx.restore();
}

// VOAR

function voar() {

    if (!jogoAtivo) return;

    passarinho.velocidade = passarinho.impulso;
}

function pausarJogo() {
    if (morrendo || animandoFaixaRecorde) return;

    if (jogoAtivo) {
        pausado = true;
        jogoAtivo = false;

        if (temporizadorAmbiente) {
            clearInterval(temporizadorAmbiente);
            temporizadorAmbiente = null;
        }

        mensagem.style.display = "flex";
        mensagem.querySelector("h2").textContent = "PAUSADO";
        mensagem.querySelector("p").textContent = "Pressione ESPAÇO ou ENTER para continuar.";
        btnIniciar.textContent = "CONTINUAR";
        cancelAnimationFrame(animacao);
        return;
    }

    if (pausado) {
        pausado = false;
        jogoAtivo = true;
        mensagem.style.display = "none";
        btnIniciar.textContent = "PAUSAR";
        iniciarSonsAmbiente();
        animacao = requestAnimationFrame(atualizar);
    }
}

function executarEnter() {
    if (pausado || jogoAtivo) {
        pausarJogo();
    } else if (!morrendo && !animandoFaixaRecorde) {
        iniciarJogo();
    }
}

btnIniciar.addEventListener("click", executarEnter);

canvas.addEventListener("click", () => {
    if (!pausado) {
        if (!jogoAtivo && !morrendo && !animandoFaixaRecorde) {
            iniciarJogo();
        } else {
            voar();
        }
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape" || event.keyCode === 27) {
        event.preventDefault();
        pausado = false;
        jogoAtivo = false;
        cancelAnimationFrame(animacao);
        if (temporizadorAmbiente) {
            clearInterval(temporizadorAmbiente);
            temporizadorAmbiente = null;
        }
        window.location.href = "index.html";
        return;
    }

    if (event.code === "Enter" || event.keyCode === 13) {
        event.preventDefault();
        if (!event.repeat) executarEnter();
        return;
    }

    if (event.code === "Space" || event.keyCode === 32) {
        event.preventDefault();

        if (morrendo || animandoFaixaRecorde) return;

        // ESPAÇO também retoma o jogo quando estiver pausado.
        if (pausado) {
            pausarJogo();
        } else if (!jogoAtivo) {
            iniciarJogo();
        } else {
            voar();
        }
    }
});

// CONTROLE: botão OK (A no Xbox / X no PlayStation)
let okControlePressionado = false;
setInterval(() => {
    const controles = navigator.getGamepads ? navigator.getGamepads() : [];
    let okAgora = false;

    for (const controle of controles) {
        if (controle && controle.connected && controle.buttons[0] && controle.buttons[0].pressed) {
            okAgora = true;
            break;
        }
    }

    // Executa somente no instante em que o botão é pressionado.
    if (okAgora && !okControlePressionado) {
        if (!morrendo && !animandoFaixaRecorde) {
            if (pausado) {
                pausarJogo();
            } else if (!jogoAtivo) {
                iniciarJogo();
            } else {
                voar();
            }
        }
    }

    okControlePressionado = okAgora;
}, 50);

// ATUALIZAR FÍSICA

function atualizarFisica() {

    passarinho.velocidade += passarinho.gravidade;

    passarinho.y += passarinho.velocidade;

    passarinho.rotacao = Math.min(
        1.2,
        Math.max(-0.5, passarinho.velocidade * 0.08)
    );

    passarinho.asa += 0.25;

    // COLISÃO COM TETO E CHÃO

    if (
        passarinho.y <= 0 ||
        passarinho.y + passarinho.altura >= chaoY
    ) {

        iniciarAnimacaoMorte();
    }
}

// CRIAR CANOS

function criarCano() {

    const alturaMinima = 65;
    const alturaMaxima = chaoY - configuracao.distanciaCanos - 65;

    const alturaSuperior =
        Math.floor(
            Math.random() * (alturaMaxima - alturaMinima + 1)
        ) + alturaMinima;

    canos.push({

        x: canvas.width,

        alturaSuperior: alturaSuperior,

        alturaInferior:
            alturaSuperior + configuracao.distanciaCanos,

        largura: configuracao.larguraCano,

        pontuado: false

    });
}

// ATUALIZAR CANOS

function atualizarCanos() {

    contadorCanos++;

    if (contadorCanos >= configuracao.intervaloCanos) {

        criarCano();

        contadorCanos = 0;
    }

    for (let i = canos.length - 1; i >= 0; i--) {

        const cano = canos[i];

        cano.x -= configuracao.velocidadeCanos;

        // PONTUAÇÃO

        if (
            !cano.pontuado &&
            cano.x + cano.largura < passarinho.x
        ) {

            cano.pontuado = true;

            pontuacao++;

            elementoPontuacao.textContent = pontuacao;
            estatisticas.canos++;
            salvarEstatisticas();
            verificarMedalhas();
            atualizarAmbiente();

            if (pontuacao > recorde) {

                const recordeAnterior = recorde;

                recorde = pontuacao;

                localStorage.setItem("flappyRecorde", recorde);

                elementoRecorde.textContent = recorde;
                atualizarSeletorPassarinhos();

                // O PRIMEIRO RECORDE (QUANDO ERA ZERO) É SILENCIOSO.
                // A FAIXA SÓ É EXIBIDA UMA VEZ POR PARTIDA; NA PRÓXIMA PARTIDA,
                // PODERÁ APARECER NOVAMENTE SE O RECORDE FOR SUPERADO.

                if (
                    recordeInicialPartida > 0 &&
                    pontuacao > recordeInicialPartida &&
                    !faixaExibidaNestaPartida
                ) {
                    exibirNovoRecorde();
                    return;
                }

                somPontuacao();

            } else {

                somPontuacao();

            }
        }

        // REMOVER CANOS FORA DA TELA

        if (cano.x + cano.largura < 0) {

            canos.splice(i, 1);
        }
    }
}

// DESENHAR CANOS

function desenharCanos() {

    canos.forEach(cano => {

        const gradiente = ctx.createLinearGradient(
            cano.x,
            0,
            cano.x + cano.largura,
            0
        );

        gradiente.addColorStop(0, "#398b19");
        gradiente.addColorStop(0.3, "#65c92e");
        gradiente.addColorStop(0.7, "#54b927");
        gradiente.addColorStop(1, "#26700e");

        ctx.fillStyle = gradiente;

        // CANO SUPERIOR

        ctx.fillRect(
            cano.x,
            0,
            cano.largura,
            cano.alturaSuperior - 22
        );

        // ACABAMENTO SUPERIOR

        ctx.fillRect(
            cano.x - 5,
            cano.alturaSuperior - 22,
            cano.largura + 10,
            22
        );

        // CANO INFERIOR

        ctx.fillRect(
            cano.x,
            cano.alturaInferior + 22,
            cano.largura,
            chaoY - (cano.alturaInferior + 22)
        );

        // ACABAMENTO INFERIOR

        ctx.fillRect(
            cano.x - 5,
            cano.alturaInferior,
            cano.largura + 10,
            22
        );

        // CONTORNO

        ctx.strokeStyle = "#246c12";
        ctx.lineWidth = 2;

        ctx.strokeRect(
            cano.x,
            0,
            cano.largura,
            cano.alturaSuperior - 22
        );

        ctx.strokeRect(
            cano.x - 5,
            cano.alturaSuperior - 22,
            cano.largura + 10,
            22
        );

        ctx.strokeRect(
            cano.x,
            cano.alturaInferior + 22,
            cano.largura,
            chaoY - (cano.alturaInferior + 22)
        );

        ctx.strokeRect(
            cano.x - 5,
            cano.alturaInferior,
            cano.largura + 10,
            22
        );

    });
}

// VERIFICAR COLISÕES

function verificarColisoes() {

    const margem = 3;

    const passarinhoEsquerda = passarinho.x + margem;
    const passarinhoDireita =
        passarinho.x + passarinho.largura - margem;

    const passarinhoTopo = passarinho.y + margem;
    const passarinhoBase =
        passarinho.y + passarinho.altura - margem;

    for (const cano of canos) {

        const canoEsquerda = cano.x - 5;
        const canoDireita = cano.x + cano.largura + 5;

        const colidiuHorizontal =
            passarinhoDireita > canoEsquerda &&
            passarinhoEsquerda < canoDireita;

        const colidiuVertical =
            passarinhoTopo < cano.alturaSuperior ||
            passarinhoBase > cano.alturaInferior;

        if (colidiuHorizontal && colidiuVertical) {

            iniciarAnimacaoMorte();

            return;
        }
    }
}

// INICIAR ANIMAÇÃO DE MORTE

function iniciarAnimacaoMorte() {

    if (morrendo || !jogoAtivo) return;

    jogoAtivo = false;
    morrendo = true;

    tempoMorte = 0;

    passarinho.velocidade = -2;

    somMorte();
}

// ATUALIZAR ANIMAÇÃO DE MORTE

function atualizarMorte() {

    tempoMorte++;

    passarinho.velocidade += 0.45;

    passarinho.y += passarinho.velocidade;

    passarinho.rotacao += 0.14;

    passarinho.asa += 0.15;

    if (passarinho.y + passarinho.altura >= chaoY) {

        passarinho.y = chaoY - passarinho.altura;
    }

    if (tempoMorte >= 45) {

        morrendo = false;

        finalizarJogo();
    }
}

// FINALIZAR JOGO

function finalizarJogo() {

    jogoAtivo = false;
    pausado = false;
    if (temporizadorAmbiente) {
        clearInterval(temporizadorAmbiente);
        temporizadorAmbiente = null;
    }

    if (!partidaRegistrada) {
        estatisticas.partidas++;
        estatisticas.pontosAcumulados += pontuacao;
        partidaRegistrada = true;
        salvarEstatisticas();
    }

    mensagem.style.display = "flex";

    mensagem.querySelector("h2").textContent = "FIM DE JOGO";

    mensagem.querySelector("p").textContent =
        "Pontuação: " + pontuacao + " | Recorde: " + recorde;

    btnIniciar.textContent = "JOGAR NOVAMENTE";
}

// DESENHAR CENÁRIO COM MUDANÇAS DE TEMPO E CLIMA

function desenharCenario() {
    const gradiente = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradiente.addColorStop(0, corRGB(ambienteAtual.ceuTopo));
    gradiente.addColorStop(1, corRGB(ambienteAtual.ceuBase));

    ctx.fillStyle = gradiente;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sol ou lua, conforme o ambiente.
    if (ambienteAtual.nome === "noite") {
        ctx.fillStyle = "rgba(245, 245, 220, 0.95)";
        ctx.beginPath();
        ctx.arc(285, 85, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = corRGB(ambienteAtual.ceuTopo);
        ctx.beginPath();
        ctx.arc(295, 77, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.8)";
        estrelas.forEach(estrela => {
            ctx.beginPath();
            ctx.arc(estrela.x, estrela.y, estrela.raio, 0, Math.PI * 2);
            ctx.fill();
        });
    } else {
        ctx.fillStyle = "rgba(255, 224, 120, 0.9)";
        ctx.beginPath();
        ctx.arc(285, 85, 25, 0, Math.PI * 2);
        ctx.fill();
    }

    // Nuvens em movimento suave, com velocidades diferentes.
    deslocamentoNuvens = (deslocamentoNuvens + 0.18) % (canvas.width + 100);
    ctx.fillStyle = corRGB(ambienteAtual.nuvem, 0.78);
    desenharNuvem((65 - deslocamentoNuvens * 0.35 + 430) % 430 - 35, 100);
    desenharNuvem((260 - deslocamentoNuvens * 0.6 + 430) % 430 - 35, 180);
    desenharNuvem((160 - deslocamentoNuvens * 0.22 + 430) % 430 - 35, 390);

    // Chão.
    ctx.fillStyle = corRGB(ambienteAtual.chao);
    ctx.fillRect(0, 565, canvas.width, 35);

    ctx.fillStyle = corRGB(ambienteAtual.grama);
    ctx.fillRect(0, 560, canvas.width, 8);

    ctx.fillStyle = corRGB(ambienteAtual.terra);
    ctx.fillRect(0, 575, canvas.width, 25);

    desenharClima();

    // Clarão rápido de relâmpago durante a chuva.
    if (performance.now() < relampagoAte) {
        ctx.fillStyle = "rgba(230, 240, 255, 0.28)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = "rgba(245,250,255,0.95)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(245, 20);
        ctx.lineTo(225, 78);
        ctx.lineTo(244, 78);
        ctx.lineTo(210, 145);
        ctx.stroke();
    }

    if (performance.now() < conquistaAtivaAte && avisoConquista) {
        // O texto de conquista fica no HTML, acima da arena.
    }
}

function desenharClima() {
    const transicao = progressoTransicao >= 1 ? 1 : progressoTransicao;

    desenharEfeitoClimatico(climaAtual, 1 - transicao);
    if (climaAlvo !== climaAtual) {
        desenharEfeitoClimatico(climaAlvo, transicao);
    }
}

function desenharEfeitoClimatico(tipo, intensidade) {
    if (intensidade <= 0 || tipo === "nenhum") return;

    ctx.save();

    if (tipo === "chuva") {
        ctx.strokeStyle = `rgba(205, 225, 255, ${0.55 * intensidade})`;
        ctx.lineWidth = 1.5;

        particulasClima.forEach(particula => {
            ctx.beginPath();
            ctx.moveTo(particula.x, particula.y);
            ctx.lineTo(particula.x - 7, particula.y + 13);
            ctx.stroke();
        });
    } else if (tipo === "neve") {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * intensidade})`;

        particulasClima.forEach(particula => {
            ctx.beginPath();
            ctx.arc(particula.x, particula.y, particula.tamanho + 0.8, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    ctx.restore();
}

function desenharNuvem(x, y) {
    ctx.beginPath();

    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.arc(x + 20, y - 10, 20, 0, Math.PI * 2);
    ctx.arc(x + 42, y, 17, 0, Math.PI * 2);

    ctx.fill();
}

// DESENHAR PASSARINHO

function desenharPassarinho() {

    ctx.save();

    ctx.translate(
        passarinho.x + passarinho.largura / 2,
        passarinho.y + passarinho.altura / 2
    );

    ctx.rotate(passarinho.rotacao);

    // CORPO: cor conforme o personagem desbloqueado.
    const ave = passarinhoCores.find(item => item.id === passarinhoSelecionado) || passarinhoCores[0];
    ctx.fillStyle = ave.corpo;

    ctx.beginPath();

    ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);

    ctx.fill();

    // ASA ANIMADA

    const movimentoAsa = Math.sin(passarinho.asa) * 5;

    ctx.fillStyle = ave.asa;

    ctx.beginPath();

    ctx.ellipse(
        -5,
        movimentoAsa,
        9,
        6,
        -0.3,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // DETALHES ESPECIAIS DO PICA-PAU.
    if (ave.id === "pica_pau") {
        // Faixa preta nas costas e pequena mancha branca na lateral.
        ctx.fillStyle = "#222222";
        ctx.beginPath();
        ctx.ellipse(-11, -1, 4, 9, -0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(1, 5, 5, 3, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Topete vermelho característico.
        ctx.fillStyle = "#e32636";
        ctx.beginPath();
        ctx.moveTo(-5, -11);
        ctx.lineTo(-11, -21);
        ctx.lineTo(-1, -17);
        ctx.lineTo(3, -23);
        ctx.lineTo(5, -10);
        ctx.closePath();
        ctx.fill();
    }

    // OLHO

    ctx.fillStyle = "white";

    ctx.beginPath();

    ctx.arc(8, -6, 5, 0, Math.PI * 2);

    ctx.fill();

    ctx.fillStyle = "#222";

    ctx.beginPath();

    ctx.arc(10, -6, 2, 0, Math.PI * 2);

    ctx.fill();

    // BICO

    ctx.fillStyle = ave.bico;

    ctx.beginPath();

    ctx.moveTo(14, 0);
    ctx.lineTo(25, 4);
    ctx.lineTo(14, 8);

    ctx.closePath();

    ctx.fill();

    ctx.restore();
}

// LOOP PRINCIPAL

function atualizar() {

    if (!jogoAtivo && !morrendo && !animandoFaixaRecorde) return;

    if (jogoAtivo) {

        atualizarParticulasClima();
        atualizarFisica();

        if (jogoAtivo) {
            atualizarCanos();

            if (jogoAtivo) {
                verificarColisoes();
            }
        }

    } else if (morrendo) {

        atualizarMorte();
    }

    // A FAIXA SE MOVE ENQUANTO A FÍSICA DO JOGO FICA PAUSADA.
    if (animandoFaixaRecorde) {
        atualizarFaixaRecorde();
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    desenharCenario();
    desenharCanos();
    desenharPassarinho();

    if (animandoFaixaRecorde) {
        desenharFaixaRecorde();
    }

    if (performance.now() < conquistaAtivaAte) {
        ctx.save();
        ctx.fillStyle = "rgba(8, 15, 28, 0.82)";
        ctx.fillRect(18, 18, canvas.width - 36, 38);
        ctx.fillStyle = "#ffd65a";
        ctx.font = "bold 14px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(avisoConquista ? avisoConquista.textContent : "CONQUISTA!", canvas.width / 2, 37);
        ctx.restore();
    }

    if (jogoAtivo || morrendo || animandoFaixaRecorde) {
        animacao = requestAnimationFrame(atualizar);
    }
}
