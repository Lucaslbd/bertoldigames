const canvas = document.getElementById("campo");
const ctx = canvas.getContext("2d");

const pontuacaoElemento = document.getElementById("pontuacao");
const recordeElemento = document.getElementById("recorde");

const mensagem = document.getElementById("mensagem");
const contagemElemento = document.getElementById("contagem");

const btnIniciar = document.getElementById("btnIniciar");
const btnReiniciar = document.getElementById("btnReiniciar");
const btnPausar = document.getElementById("btnPausar");

// SELEÇÃO DE VELOCIDADE
const seletorVelocidade = document.createElement("div");
seletorVelocidade.id = "selecaoVelocidade";
seletorVelocidade.innerHTML = `
    <label for="nivelVelocidade">VELOCIDADE DA COBRINHA</label>
    <select id="nivelVelocidade">
        <option value="350" selected>Velocidade 1</option>
        <option value="150">Velocidade 2</option>
        <option value="110">Velocidade 3</option>
        <option value="80">Velocidade 4</option>
    </select>
`;
const estiloSeletorVelocidade = document.createElement("style");
estiloSeletorVelocidade.textContent = `
    #selecaoVelocidade { margin: 12px 0; display: flex; flex-direction: column; gap: 6px; align-items: center; }
    #selecaoVelocidade label { font-size: 13px; font-weight: bold; color: inherit; }
    #nivelVelocidade { padding: 8px 12px; border-radius: 6px; border: 1px solid #26354c; background: #181d29; color: #fff; font-size: 15px; }
`;
document.head.appendChild(estiloSeletorVelocidade);
const paragrafoMensagem = mensagem.querySelector("p");
if (paragrafoMensagem) mensagem.insertBefore(seletorVelocidade, paragrafoMensagem);
const nivelVelocidadeElemento = seletorVelocidade.querySelector("select");

// MEMORIZAR A ÚLTIMA VELOCIDADE ESCOLHIDA
const CHAVE_VELOCIDADE_SNAKE = "snakeClassicVelocidadeSelecionada";
const velocidadesDisponiveis = ["350", "150", "110", "80"];
const velocidadeSalva = localStorage.getItem(CHAVE_VELOCIDADE_SNAKE);
nivelVelocidadeElemento.value = velocidadesDisponiveis.includes(velocidadeSalva)
    ? velocidadeSalva
    : "350";
nivelVelocidadeElemento.addEventListener("change", function() {
    localStorage.setItem(CHAVE_VELOCIDADE_SNAKE, nivelVelocidadeElemento.value);
});

// COBRAS DESBLOQUEÁVEIS: uma nova aparência a cada fase alcançada
const coresCobrinha = [
    { id: "verde", nome: "Verde", fase: 1, corpo: ["#63ff9b", "#00cc70", "#008f50"], cabeca: ["#a0ffba", "#00ee85", "#008c50"] },
    { id: "azul", nome: "Azul", fase: 2, corpo: ["#8bdcff", "#238fe0", "#14539b"], cabeca: ["#c5f0ff", "#38b6ff", "#1264b0"] },
    { id: "vermelho", nome: "Vermelho", fase: 3, corpo: ["#ff9a91", "#e53935", "#8f1717"], cabeca: ["#ffd0c9", "#ff5148", "#a91e1e"] },
    { id: "dourado", nome: "Dourado", fase: 4, corpo: ["#fff0a1", "#e0a51b", "#91600b"], cabeca: ["#fff8c9", "#ffd13d", "#a66c08"] },
    { id: "roxo", nome: "Roxo", fase: 5, corpo: ["#d9a7ff", "#9852d1", "#54227e"], cabeca: ["#efd5ff", "#b875ed", "#67309a"] },
    { id: "onix", nome: "Ônix", fase: 6, corpo: ["#aeb6c2", "#555e6d", "#252a35"], cabeca: ["#e0e5ed", "#747f91", "#303744"] },
    { id: "laranja", nome: "Laranja", fase: 7, corpo: ["#ffd0a0", "#ed7b2e", "#9a4017"], cabeca: ["#ffe0bd", "#ff963f", "#b94e1c"] },
    { id: "turquesa", nome: "Turquesa", fase: 8, corpo: ["#a8f0e4", "#28aa9d", "#17645f"], cabeca: ["#d2fff6", "#43cbbb", "#187b73"] },
    { id: "rosa", nome: "Rosa", fase: 9, corpo: ["#ffc3dc", "#d96b9b", "#873d65"], cabeca: ["#ffe0ed", "#ed8ab4", "#a74778"] },
    { id: "gelo", nome: "Gelo", fase: 10, corpo: ["#f4f8ff", "#c9d9e8", "#71899f"], cabeca: ["#ffffff", "#e1efff", "#8da9c2"] },
    { id: "lima", nome: "Lima", fase: 11, corpo: ["#e5f7a0", "#9bbd36", "#58751d"], cabeca: ["#f2ffc7", "#b9df4b", "#668b20"] }
];
const CHAVE_COR_COBRINHA = "snakeClassicCorSelecionada";
const CHAVE_MAIOR_FASE = "snakeClassicMaiorFaseDesbloqueada";
let maiorFaseDesbloqueada = Math.max(1, Number(localStorage.getItem(CHAVE_MAIOR_FASE)) || 1);
let corCobrinhaSelecionada = localStorage.getItem(CHAVE_COR_COBRINHA) || "verde";
const seletorCores = document.createElement("div");
seletorCores.id = "selecaoCoresCobrinha";
seletorCores.innerHTML = `
    <label>ESCOLHA SUA COBRINHA</label>
    <div class="lista-cores-cobrinha"></div>
    <small class="aviso-cor-cobrinha"></small>
    <small class="proxima-cor-cobrinha"></small>
`;
const estiloCoresCobrinha = document.createElement("style");
estiloCoresCobrinha.textContent = `
    #selecaoCoresCobrinha { margin: 10px 0 12px; display:flex; flex-direction:column; align-items:center; gap:7px; width:100%; }
    #selecaoCoresCobrinha > label { font-size:13px; font-weight:bold; }
    .lista-cores-cobrinha { display:grid; grid-template-columns:repeat(6, 28px); gap:7px; justify-content:center; }
    .cor-cobrinha { width:28px; height:28px; border:2px solid rgba(255,255,255,.65); border-radius:50%; cursor:pointer; position:relative; box-shadow:0 1px 4px #0008; }
    .cor-cobrinha.selecionada { outline:2px solid #00aaff; outline-offset:2px; }
    .cor-cobrinha.bloqueada { filter:grayscale(1); opacity:.42; cursor:not-allowed; }
    .cor-cobrinha.bloqueada::after { content:'🔒'; position:absolute; inset:0; display:grid; place-items:center; font-size:13px; text-shadow:0 1px 3px #000; }
    .aviso-cor-cobrinha,.proxima-cor-cobrinha { font-size:11px; text-align:center; line-height:1.3; }
    .proxima-cor-cobrinha { opacity:.8; max-width:230px; }
`;
document.head.appendChild(estiloCoresCobrinha);
seletorVelocidade.insertAdjacentElement("afterend", seletorCores);
const listaCoresCobrinha = seletorCores.querySelector(".lista-cores-cobrinha");
const avisoCorCobrinha = seletorCores.querySelector(".aviso-cor-cobrinha");
const proximaCorCobrinha = seletorCores.querySelector(".proxima-cor-cobrinha");
function renderizarCoresCobrinha() {
    listaCoresCobrinha.innerHTML = "";
    coresCobrinha.forEach(cor => {
        const liberada = maiorFaseDesbloqueada >= cor.fase;
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "cor-cobrinha" + (corCobrinhaSelecionada === cor.id ? " selecionada" : "") + (!liberada ? " bloqueada" : "");
        botao.style.background = `linear-gradient(135deg, ${cor.corpo[0]}, ${cor.corpo[1]} 55%, ${cor.corpo[2]})`;
        botao.title = liberada ? `${cor.nome} — disponível` : `${cor.nome} — desbloqueia na fase ${cor.fase}`;
        botao.setAttribute("aria-label", botao.title);
        botao.disabled = !liberada;
        botao.addEventListener("click", () => {
            corCobrinhaSelecionada = cor.id;
            localStorage.setItem(CHAVE_COR_COBRINHA, cor.id);
            renderizarCoresCobrinha();
            desenhar();
        });
        listaCoresCobrinha.appendChild(botao);
    });
    const atual = coresCobrinha.find(c => c.id === corCobrinhaSelecionada) || coresCobrinha[0];
    avisoCorCobrinha.textContent = `${atual.nome} selecionado`;
    const proxima = coresCobrinha.find(c => maiorFaseDesbloqueada < c.fase);
    proximaCorCobrinha.textContent = proxima ? `Próxima cobra: ${proxima.nome} — fase ${proxima.fase}.` : "Todas as cobras desbloqueadas!";
}
function obterCoresCobrinha() {
    return coresCobrinha.find(c => c.id === corCobrinhaSelecionada) || coresCobrinha[0];
}

// NAVEGAÇÃO DAS COBRAS PELO TECLADO/CONTROLE (SETAS)
function moverSelecaoCobrinha(tecla) {
    const botoes = Array.from(listaCoresCobrinha.querySelectorAll(".cor-cobrinha"));
    if (!botoes.length) return;

    let indice = coresCobrinha.findIndex(cor => cor.id === corCobrinhaSelecionada);
    if (indice < 0) indice = 0;

    const colunas = 6;
    let proximo = indice;
    const passo = tecla === "ArrowLeft" ? -1 : tecla === "ArrowRight" ? 1 :
        tecla === "ArrowUp" ? -colunas : colunas;

    for (let tentativa = 0; tentativa < coresCobrinha.length; tentativa++) {
        const candidato = proximo + passo;
        if (candidato < 0 || candidato >= coresCobrinha.length) break;
        // Impede que esquerda/direita pulem para a linha seguinte.
        if (Math.abs(passo) === 1 && Math.floor(candidato / colunas) !== Math.floor(proximo / colunas)) break;
        proximo = candidato;
        if (maiorFaseDesbloqueada >= coresCobrinha[proximo].fase) {
            corCobrinhaSelecionada = coresCobrinha[proximo].id;
            localStorage.setItem(CHAVE_COR_COBRINHA, corCobrinhaSelecionada);
            renderizarCoresCobrinha();
            desenhar();
            return;
        }
    }
}

// A seleção de dificuldade foi substituída por fases automáticas.
const informacoes = document.querySelector(".informacoes");
const faseElemento = document.createElement("div");
faseElemento.innerHTML = '<span>FASE</span><strong id="faseAtual">1</strong>';
informacoes.appendChild(faseElemento);
const faseNumeroElemento = faseElemento.querySelector("#faseAtual");

// MARCADOR DE FRUTAS QUE FALTAM PARA AVANCAR
const frutasRestantesElemento = document.createElement("div");
frutasRestantesElemento.innerHTML = '<span>FRUTAS RESTANTES</span><strong id="frutasRestantes">5</strong>';
informacoes.appendChild(frutasRestantesElemento);
const frutasRestantesNumeroElemento = frutasRestantesElemento.querySelector("#frutasRestantes");

function atualizarMarcadorFrutas() {
    if (frutasRestantesNumeroElemento) {
        frutasRestantesNumeroElemento.textContent = Math.max(0, frutasParaAvancar - frutasNaFase);
    }
}

const botoesDirecionais = document.querySelectorAll(".direcional");

// TAMANHO DOS QUADRADOS

const TAMANHO = 25;

const COLUNAS = canvas.width / TAMANHO;
const LINHAS = canvas.height / TAMANHO;

// RIO E PONTE
// O rio atravessa o tabuleiro horizontalmente.
// A ponte ocupa quatro colunas e permite a travessia.

const RIO_INICIO_Y = 17;
const RIO_FIM_Y = 18;

const PONTE_INICIO_X = 16;
const PONTE_FIM_X = 19;

function ehRio(x, y) {
    return y >= RIO_INICIO_Y && y <= RIO_FIM_Y;
}

function ehPonte(x, y) {
    return (
        ehRio(x, y) &&
        x >= PONTE_INICIO_X &&
        x <= PONTE_FIM_X
    );
}


// RECORDES

const CHAVE_RECORDE = "snakeClassicRecorde";

let recorde = Number(localStorage.getItem(CHAVE_RECORDE)) || 0;

recordeElemento.textContent = recorde;
if (!coresCobrinha.some(c => c.id === corCobrinhaSelecionada && maiorFaseDesbloqueada >= c.fase)) {
    corCobrinhaSelecionada = "verde";
}
renderizarCoresCobrinha();

// FASES INFINITAS E CENÁRIOS ALEATÓRIOS
let fase = 1;
let frutasNaFase = 0;
let frutasParaAvancar = 5;
let tipoCenario = "grama";
let carros = [];
let contadorCarros = 0;

// GERA UM CENÁRIO NOVO A CADA FASE.
function criarFase() {
    const opcoes = ["grama", "rio", "estrada"];
    tipoCenario = opcoes[Math.floor(Math.random() * opcoes.length)];
    cenarioAtual = tipoCenario;
    paredes = [];
    carros = [];

    const quantidade = Math.min(5 + fase * 2, 70);
    let tentativas = 0;

    while (paredes.length < quantidade && tentativas < quantidade * 30) {
        tentativas++;
        const x = Math.floor(Math.random() * COLUNAS);
        const y = Math.floor(Math.random() * LINHAS);

        // Mantém a área inicial da cobra livre.
        if (x >= 3 && x <= 10 && y >= 7 && y <= 13) continue;
        if (cenarioAtual === "rio" && ehRio(x, y)) continue;
        if (cenarioAtual === "estrada" && y >= 15 && y <= 20) continue;
        if (paredes.some(p => p.x === x && p.y === y)) continue;

        paredes.push({
            x, y,
            tipo: Math.random() < 0.62 ? "arvore" : "pedra"
        });
    }

    if (cenarioAtual === "estrada") {
        carros = [
            { x: 0, y: 16, largura: 3, direcao: 1, cor: "#e74c3c", velocidade: 1 },
            { x: 20, y: 18, largura: 3, direcao: -1, cor: "#f1c40f", velocidade: 1 }
        ];
    }

    if (faseNumeroElemento) faseNumeroElemento.textContent = fase;
    atualizarMarcadorFrutas();
}

function avancarFase() {
    fase++;
    if (fase > maiorFaseDesbloqueada) {
        maiorFaseDesbloqueada = fase;
        localStorage.setItem(CHAVE_MAIOR_FASE, maiorFaseDesbloqueada);
        renderizarCoresCobrinha();
    }
    seletorCores.style.display = "none";
    frutasNaFase = 0;
    frutasParaAvancar *= 2;
    atualizarMarcadorFrutas();
    cobrinha = [
        { x: 7, y: 10 },
        { x: 6, y: 10 },
        { x: 5, y: 10 }
    ];
    direcao = "direita";
    proximaDirecao = "direita";
    criarFase();
    gerarComida();
    tocarSom(660, 0.16, "sine", 0.07);
    setTimeout(() => tocarSom(880, 0.2, "sine", 0.06), 150);
    mensagem.querySelector("h2").textContent = "FASE " + fase;
    mensagem.querySelector("p").textContent =
        "Novo cenário! Coma " + frutasParaAvancar + " frutas para avançar. Pressione ESPAÇO.";
    mensagem.classList.remove("oculto");
    jogoAtivo = false;
    clearInterval(intervalo);
    contagemAtiva = false;
    aguardandoEnter = true;
    btnIniciar.textContent = "CONTINUAR";
    desenhar();
}

function moverCarros() {
    contadorCarros++;
    if (contadorCarros % 2 !== 0) return;
    carros.forEach(c => {
        c.x += c.direcao;
        if (c.direcao > 0 && c.x > COLUNAS) c.x = -c.largura;
        if (c.direcao < 0 && c.x < -c.largura) c.x = COLUNAS;
    });
}

function desenharCarro(carro) {
    const x = carro.x * TAMANHO;
    const y = carro.y * TAMANHO + 3;
    const w = carro.largura * TAMANHO - 3;
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.fillRect(x + 2, y + 4, w, 18);
    ctx.fillStyle = carro.cor;
    ctx.beginPath();
    ctx.roundRect(x + 1, y, w, 17, 5);
    ctx.fill();
    ctx.fillStyle = "#bfe8f5";
    ctx.fillRect(x + 9, y + 3, Math.max(8, w - 20), 10);
    ctx.fillStyle = "#222";
    ctx.fillRect(x + 5, y - 2, 7, 4);
    ctx.fillRect(x + w - 12, y - 2, 7, 4);
    ctx.fillRect(x + 5, y + 15, 7, 4);
    ctx.fillRect(x + w - 12, y + 15, 7, 4);
}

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

let comidas = [];

// PAREDES

let paredes = [];
let cenarioAtual = "grama";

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

// INTERPOLAÇÃO VISUAL: mantém a lógica em casas da grade, mas desenha
// a cobrinha deslizando continuamente entre uma casa e outra.
let cobrinhaAnterior = null;
let instanteUltimoMovimento = 0;

// CENA DE MORTE: animação visual executada após uma colisão.
let cenaMorte = null;

function obterPosicaoVisual(parte, indice) {
    const atual = parte;
    const anterior = cobrinhaAnterior && cobrinhaAnterior[indice];

    if (!anterior || !jogoAtivo || !instanteUltimoMovimento) {
        return { x: atual.x, y: atual.y };
    }

    const progresso = Math.max(0, Math.min(1,
        (performance.now() - instanteUltimoMovimento) / velocidade
    ));

    return {
        x: anterior.x + (atual.x - anterior.x) * progresso,
        y: anterior.y + (atual.y - anterior.y) * progresso
    };
}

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

    const tecla = event.key;
    const teclaEnter = tecla === "Enter" || event.keyCode === 13;
    const teclaEspaco = event.code === "Space" || tecla === " " || event.keyCode === 32;
    const teclaEscape = tecla === "Escape" || event.keyCode === 27;

    // ESC: VOLTAR AO INDEX
    if (teclaEscape) {
        event.preventDefault();
        window.location.href = "index.html";
        return;
    }

    if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(tecla) ||
        teclaEnter ||
        teclaEspaco
    ) {
        event.preventDefault();
    }

    // ENTER / OK E ESPAÇO: INICIAR, PAUSAR, CONTINUAR OU REINICIAR.
    if (teclaEnter || teclaEspaco) {

        // Evita alternar pausa/continuação quando a tecla fica pressionada.
        if (event.repeat) return;

        iniciarAudio();

        // Não interrompe nem altera a contagem regressiva.
        if (contagemAtiva) return;

        // Início de fase ou continuação após avançar de fase.
        if (aguardandoEnter) {
            iniciarPartida();
            return;
        }

        // Durante a partida, pausa; se estiver pausado, continua.
        if (jogoAtivo || jogoPausado) {
            alternarPausa();
            return;
        }

        // Na tela inicial ou após o Game Over, inicia uma nova partida.
        iniciarJogo();
        iniciarPartida();
        return;
    }

    // Na tela inicial ou de fim de jogo, as setas escolhem a cobrinha.
    // Durante a partida, continuam controlando a direção do movimento.
    const ehSeta = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(tecla);
    const seletorVisivel = seletorCores.style.display !== "none" && !mensagem.classList.contains("oculto");
    if (ehSeta && !jogoAtivo && !jogoPausado && !contagemAtiva && seletorVisivel) {
        moverSelecaoCobrinha(tecla);
        return;
    }

    if (!jogoAtivo) return;

    switch (tecla) {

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

    cenaMorte = null;
    seletorCores.style.display = "flex";
    renderizarCoresCobrinha();

    if (jogoAtivo || aguardandoEnter || contagemAtiva) return;

    fase = 1;
    frutasNaFase = 0;
    frutasParaAvancar = 5;
    atualizarMarcadorFrutas();
    velocidade = Number(nivelVelocidadeElemento.value);
    nivelVelocidadeElemento.disabled = true;
    seletorVelocidade.style.opacity = "0.55";
    criarFase();

    jogoPausado = false;

    btnPausar.textContent = "PAUSAR";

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
    faseNumeroElemento.textContent = fase;

    gerarComida();

    // AGUARDAR COMANDO PARA COMEÇAR

    aguardandoEnter = true;

    btnIniciar.style.display = "block";
    btnIniciar.textContent = "COMEÇAR PARTIDA";

    mensagem.querySelector("h2").textContent = "PREPARE-SE!";

    mensagem.querySelector("p").textContent =
        "Fase 1 • Coma 5 frutas para avançar • Pressione ESPAÇO";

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

    cobrinhaAnterior = cobrinha.map(parte => ({ x: parte.x, y: parte.y }));
    instanteUltimoMovimento = performance.now();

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

    // COLISÃO COM O RIO: SOMENTE A PONTE É SEGURA

    if (cenarioAtual === "rio" && ehRio(cabeca.x, cabeca.y) && !ehPonte(cabeca.x, cabeca.y)) {

        finalizarJogo("VOCÊ CAIU NO RIO!");

        return;

    }

    // Atualizar carros e verificar colisão na estrada.
    if (cenarioAtual === "estrada") {
        moverCarros();
        if (carros.some(c => c.y === cabeca.y && cabeca.x >= c.x && cabeca.x < c.x + c.largura)) {
            finalizarJogo("UM CARRO ATINGIU A COBRINHA!");
            return;
        }
    }

    // VERIFICAR SE COMEU

    const indiceComida = comidas.findIndex(fruta =>
        cabeca.x === fruta.x && cabeca.y === fruta.y
    );
    const comeu = indiceComida !== -1;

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

        // O valor de cada fruta acompanha o número da fase.
        pontuacao += fase;

        pontuacaoElemento.textContent = pontuacao;

        somComida();

        // ATUALIZAR RECORDE

        if (pontuacao > recorde) {

            recorde = pontuacao;

            recordeElemento.textContent = recorde;

            localStorage.setItem(CHAVE_RECORDE, recorde);
            renderizarCoresCobrinha();

        }

        // Remove somente a fruta que a cobrinha acabou de comer.
        comidas.splice(indiceComida, 1);
        frutasNaFase++;
        atualizarMarcadorFrutas();

        if (frutasNaFase >= frutasParaAvancar) {
            // Ao avançar de fase, mantém exatamente a velocidade atual.
            // A próxima fase só começa quando o jogador pressionar Enter/Espaço.
            avancarFase();
        } else {
            // Mantém a velocidade escolhida no início da partida.
            iniciarMovimento();
        }

    } else {

        // SOM DE MOVIMENTAÇÃO

        somMovimento();

        // REMOVER CAUDA

        cobrinha.pop();

    }

    desenhar();

}

function desenharSegmento(x, y, tamanho, raio, cor) {

    ctx.fillStyle = cor;

    ctx.beginPath();

    ctx.roundRect(
        x,
        y,
        tamanho,
        tamanho,
        raio
    );

    ctx.fill();

}

// GERAR TODAS AS FRUTAS DA FASE

function gerarComida() {

    comidas = [];
    const posicoesLivres = [];

    for (let x = 0; x < COLUNAS; x++) {
        for (let y = 0; y < LINHAS; y++) {
            const ocupadaCobrinha = cobrinha.some(parte =>
                parte.x === x && parte.y === y
            );
            const ocupadaParede = paredes.some(parte =>
                parte.x === x && parte.y === y
            );
            const ocupadaRio = cenarioAtual === "rio" && ehRio(x, y);
            const ocupadaCarro = carros.some(c =>
                c.y === y && x >= c.x && x < c.x + c.largura
            );

            if (!ocupadaCobrinha && !ocupadaParede && !ocupadaRio && !ocupadaCarro) {
                posicoesLivres.push({ x, y });
            }
        }
    }

    if (posicoesLivres.length < frutasParaAvancar - frutasNaFase) {
        finalizarJogo("VOCÊ CONQUISTOU TODO O TABULEIRO!");
        return;
    }

    // Embaralha as posições para distribuir as frutas aleatoriamente.
    for (let i = posicoesLivres.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [posicoesLivres[i], posicoesLivres[j]] = [posicoesLivres[j], posicoesLivres[i]];
    }

    const quantidade = frutasParaAvancar - frutasNaFase;
    for (let i = 0; i < quantidade; i++) {
        comidas.push({
            ...posicoesLivres[i],
            tipo: ["maca", "banana", "uva"][Math.floor(Math.random() * 3)]
        });
    }

}

// CENÁRIO - FLORESTA
function desenharCenario() {

    // Fundo com variação de tons
    const fundo = ctx.createLinearGradient(
        0, 0,
        canvas.width, canvas.height
    );

    fundo.addColorStop(0, "#245b32");
    fundo.addColorStop(0.5, "#347a3c");
    fundo.addColorStop(1, "#1d502b");

    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // GRAMA
    const coresGrama = [
        "#397d3d",
        "#36763a",
        "#3c8241",
        "#34743a",
        "#3a7a3e"
    ];

    for (let x = 0; x < COLUNAS; x++) {

        for (let y = 0; y < LINHAS; y++) {

            const variacao = (x * 17 + y * 31) % coresGrama.length;

            ctx.fillStyle = coresGrama[variacao];

            ctx.fillRect(
                x * TAMANHO,
                y * TAMANHO,
                TAMANHO,
                TAMANHO
            );

            // Pequenos detalhes da vegetação
            if ((x * 13 + y * 7) % 4 === 0) {

                ctx.strokeStyle = "rgba(170, 230, 120, 0.25)";
                ctx.lineWidth = 1;

                ctx.beginPath();

                ctx.moveTo(
                    x * TAMANHO + 6,
                    y * TAMANHO + 17
                );

                ctx.lineTo(
                    x * TAMANHO + 9,
                    y * TAMANHO + 12
                );

                ctx.moveTo(
                    x * TAMANHO + 13,
                    y * TAMANHO + 18
                );

                ctx.lineTo(
                    x * TAMANHO + 15,
                    y * TAMANHO + 13
                );

                ctx.stroke();
            }
        }
    }

    // RIO E PONTE: aparecem somente na dificuldade normal.
    if (cenarioAtual === "rio") {
    const rioY = RIO_INICIO_Y * TAMANHO;
    const alturaRio = (RIO_FIM_Y - RIO_INICIO_Y + 1) * TAMANHO;

    // Água com profundidade e variação de azul
    const agua = ctx.createLinearGradient(
        0,
        rioY,
        0,
        rioY + alturaRio
    );

    agua.addColorStop(0, "#36b9e8");
    agua.addColorStop(0.35, "#168ac4");
    agua.addColorStop(0.7, "#0876b5");
    agua.addColorStop(1, "#07558d");

    ctx.fillStyle = agua;
    ctx.fillRect(0, rioY, canvas.width, alturaRio);

    // Reflexos e ondas
    for (let x = 0; x < COLUNAS; x++) {

        const posX = x * TAMANHO;

        ctx.strokeStyle = "rgba(190, 240, 255, 0.38)";
        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(posX + 3, rioY + 10);
        ctx.quadraticCurveTo(
            posX + 10,
            rioY + 5,
            posX + 18,
            rioY + 10
        );

        ctx.moveTo(posX + 7, rioY + 37);
        ctx.quadraticCurveTo(
            posX + 14,
            rioY + 32,
            posX + 22,
            rioY + 37
        );

        ctx.stroke();
    }

    // MARGENS DE TERRA
    ctx.fillStyle = "#b6a06a";
    ctx.fillRect(0, rioY - 3, canvas.width, 3);
    ctx.fillRect(0, rioY + alturaRio, canvas.width, 3);

    // PONTE DE MADEIRA
    const ponteX = PONTE_INICIO_X * TAMANHO;
    const larguraPonte =
        (PONTE_FIM_X - PONTE_INICIO_X + 1) * TAMANHO;

    // Sombra da ponte
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(
        ponteX + 3,
        rioY + 4,
        larguraPonte,
        alturaRio
    );

    // Estrutura da ponte
    const madeira = ctx.createLinearGradient(
        ponteX,
        rioY,
        ponteX + larguraPonte,
        rioY
    );

    madeira.addColorStop(0, "#70401f");
    madeira.addColorStop(0.5, "#bd854b");
    madeira.addColorStop(1, "#70401f");

    ctx.fillStyle = madeira;
    ctx.fillRect(ponteX, rioY, larguraPonte, alturaRio);

    // Tábuas individuais
    for (let x = PONTE_INICIO_X; x <= PONTE_FIM_X; x++) {

        const posX = x * TAMANHO;

        ctx.fillStyle = (x % 2 === 0) ? "#c18a50" : "#a96f3b";

        ctx.fillRect(
            posX + 1,
            rioY + 2,
            TAMANHO - 2,
            alturaRio - 4
        );

        ctx.strokeStyle = "#70401f";
        ctx.lineWidth = 1;

        ctx.strokeRect(
            posX + 1,
            rioY + 2,
            TAMANHO - 2,
            alturaRio - 4
        );

        // Veios da madeira
        ctx.strokeStyle = "rgba(75, 39, 18, 0.55)";
        ctx.beginPath();
        ctx.moveTo(posX + 5, rioY + 12);
        ctx.lineTo(posX + TAMANHO - 5, rioY + 12);
        ctx.moveTo(posX + 5, rioY + 38);
        ctx.lineTo(posX + TAMANHO - 5, rioY + 38);
        ctx.stroke();
    }

    }

    // ESTRADA E CARROS
    if (cenarioAtual === "estrada") {
        const estradaY = RIO_INICIO_Y * TAMANHO - 12;
        const estradaH = TAMANHO * 4 + 24;
        ctx.fillStyle = "#34383d";
        ctx.fillRect(0, estradaY, canvas.width, estradaH);
        ctx.fillStyle = "#d8c77a";
        ctx.fillRect(0, estradaY + 3, canvas.width, 3);
        ctx.fillRect(0, estradaY + estradaH - 6, canvas.width, 3);
        ctx.setLineDash([22, 18]);
        ctx.strokeStyle = "#f4e7a1";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, estradaY + estradaH / 2);
        ctx.lineTo(canvas.width, estradaY + estradaH / 2);
        ctx.stroke();
        ctx.setLineDash([]);
        carros.forEach(desenharCarro);
    }

    // SOMBREAMENTO NAS BORDAS
    const sombra = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        250,
        canvas.width / 2,
        canvas.height / 2,
        650
    );

    sombra.addColorStop(0, "rgba(0,0,0,0)");
    sombra.addColorStop(1, "rgba(0,0,0,0.45)");

    ctx.fillStyle = sombra;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // BORDA DO CENÁRIO
    ctx.strokeStyle = "#183d23";
    ctx.lineWidth = 8;

    ctx.strokeRect(
        3,
        3,
        canvas.width - 6,
        canvas.height - 6
    );
}


// DESENHAR ELEMENTOS
function desenhar() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // CENÁRIO
    desenharCenario();

    // ÁRVORES E PEDRAS DO CENÁRIO
    paredes.forEach(function(parte) {

        // Obstáculos e árvores são fixos no cenário; não usam interpolação da cobrinha.
        const posicao = { x: parte.x, y: parte.y };
        const x = posicao.x * TAMANHO;
        const y = posicao.y * TAMANHO;
        const centroX = x + TAMANHO / 2;
        const centroY = y + TAMANHO / 2;

        if (parte.tipo === "arvore") {
            // Árvore vista de cima, maior e com silhueta de copa bem definida.
            // Sombra projetada no gramado.
            ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
            ctx.beginPath();
            ctx.ellipse(centroX + 3, centroY + 8, 17, 12, 0, 0, Math.PI * 2);
            ctx.fill();

            // Tronco marrom visível na base da copa.
            const tronco = ctx.createLinearGradient(centroX - 5, centroY + 1, centroX + 6, centroY + 15);
            tronco.addColorStop(0, "#d49a55");
            tronco.addColorStop(0.45, "#89502a");
            tronco.addColorStop(1, "#4e2c19");
            ctx.fillStyle = tronco;
            ctx.beginPath();
            ctx.ellipse(centroX + 1, centroY + 8, 6, 8, -0.12, 0, Math.PI * 2);
            ctx.fill();

            // Contorno escuro da copa, maior que uma célula para não parecer uma bolinha.
            const copa = ctx.createRadialGradient(centroX - 7, centroY - 9, 2, centroX, centroY - 2, 21);
            copa.addColorStop(0, "#a9e86a");
            copa.addColorStop(0.30, "#62b943");
            copa.addColorStop(0.72, "#287b35");
            copa.addColorStop(1, "#103f22");
            ctx.fillStyle = copa;
            ctx.beginPath();
            ctx.arc(centroX, centroY - 3, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#10391f";
            ctx.lineWidth = 2;
            ctx.stroke();

            // Grupos de folhas sobrepostos criam uma copa irregular e reconhecível.
            const folhas = [
                [-8, -9, 7, "#80ce4e"], [2, -12, 7, "#91d95a"],
                [10, -6, 7, "#4d9f39"], [-11, 1, 7, "#3d9638"],
                [0, 1, 8, "#69b943"], [9, 5, 6, "#287b32"],
                [-5, 8, 6, "#347f31"]
            ];
            folhas.forEach(function(folha) {
                ctx.fillStyle = folha[3];
                ctx.beginPath();
                ctx.arc(centroX + folha[0], centroY - 3 + folha[1], folha[2], 0, Math.PI * 2);
                ctx.fill();
            });

            // Pequenos brilhos nas folhas para dar volume.
            ctx.fillStyle = "rgba(225, 255, 174, 0.78)";
            ctx.beginPath();
            ctx.arc(centroX - 8, centroY - 12, 2.2, 0, Math.PI * 2);
            ctx.arc(centroX + 1, centroY - 15, 1.8, 0, Math.PI * 2);
            ctx.arc(centroX + 8, centroY - 7, 1.6, 0, Math.PI * 2);
            ctx.fill();

            // Sombra entre as folhas reforça a separação dos volumes.
            ctx.strokeStyle = "rgba(12, 57, 27, 0.55)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(centroX, centroY - 3, 12, 0.25, 2.65);
            ctx.stroke();
        } else {
            // Pedra com volume e sombra
            ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
            ctx.beginPath();
            ctx.ellipse(centroX + 2, centroY + 7, 12, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            const pedra = ctx.createLinearGradient(x + 3, y + 3, x + 22, y + 23);
            pedra.addColorStop(0, "#c5c8c8");
            pedra.addColorStop(0.45, "#858d91");
            pedra.addColorStop(1, "#454d52");
            ctx.fillStyle = pedra;
            ctx.beginPath();
            ctx.moveTo(x + 3, y + 18);
            ctx.lineTo(x + 6, y + 8);
            ctx.lineTo(x + 14, y + 3);
            ctx.lineTo(x + 22, y + 9);
            ctx.lineTo(x + 23, y + 19);
            ctx.lineTo(x + 15, y + 23);
            ctx.lineTo(x + 6, y + 22);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#42494d";
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    });


    // FRUTAS: todas as frutas restantes da fase.
    comidas.forEach(comida => {
    const frutaX = comida.x * TAMANHO + TAMANHO / 2;
    const frutaY = comida.y * TAMANHO + TAMANHO / 2;

    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(frutaX + 1, frutaY + 9, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (comida.tipo === "banana") {
        // Banana curva amarela com contorno e brilho.
        ctx.save();
        ctx.translate(frutaX, frutaY);
        ctx.rotate(-0.55);
        ctx.lineCap = "round";
        ctx.strokeStyle = "#70451b";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(0, -1, 9, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.strokeStyle = "#ffd83d";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, -2, 9, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.strokeStyle = "#fff19a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-1, -3, 8, 0.35, 1.35);
        ctx.stroke();
        ctx.restore();
    } else if (comida.tipo === "uva") {
        // Cacho com várias uvas arredondadas.
        const uvas = [[-5,-5],[3,-6],[-8,2],[0,2],[8,1],[-4,9],[4,9]];
        uvas.forEach(([dx,dy], i) => {
            const grad = ctx.createRadialGradient(frutaX + dx - 2, frutaY + dy - 2, 1, frutaX + dx, frutaY + dy, 6);
            grad.addColorStop(0, "#e5a5ff");
            grad.addColorStop(0.45, "#963bd0");
            grad.addColorStop(1, "#4d176f");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(frutaX + dx, frutaY + dy, 5.5, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.strokeStyle = "#397d32";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(frutaX, frutaY - 7);
        ctx.lineTo(frutaX + 2, frutaY - 13);
        ctx.stroke();
        ctx.fillStyle = "#55b94b";
        ctx.beginPath();
        ctx.ellipse(frutaX + 6, frutaY - 11, 5, 2.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // Maçã vermelha.
        const maca = ctx.createRadialGradient(frutaX - 5, frutaY - 6, 2, frutaX, frutaY, 13);
        maca.addColorStop(0, "#ff9999");
        maca.addColorStop(0.55, "#ff3030");
        maca.addColorStop(1, "#a90000");
        ctx.fillStyle = maca;
        ctx.beginPath();
        ctx.arc(frutaX, frutaY + 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#754321";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(frutaX, frutaY - 7);
        ctx.lineTo(frutaX + 2, frutaY - 13);
        ctx.stroke();
        ctx.fillStyle = "#39d353";
        ctx.beginPath();
        ctx.ellipse(frutaX + 6, frutaY - 11, 5, 2.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
    }
    });

    // SOMBRA DO CORPO DA COBRINHA
    cobrinha.forEach(function(parte, indice) {

        if (indice === 0) return;

        const posicao = obterPosicaoVisual(parte, indice);
        const x = posicao.x * TAMANHO;
        const y = posicao.y * TAMANHO;

        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";

        ctx.beginPath();

        ctx.arc(
            x + TAMANHO / 2 + 1,
            y + TAMANHO / 2 + 2,
            12,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });


    // CORPO DA COBRINHA
    cobrinha.forEach(function(parte, indice) {

        if (indice === 0) return;

        const x = parte.x * TAMANHO;
        const y = parte.y * TAMANHO;

        const gradiente = ctx.createLinearGradient(
            x,
            y,
            x + TAMANHO,
            y + TAMANHO
        );

        const coresAtuais = obterCoresCobrinha();
        gradiente.addColorStop(0, coresAtuais.corpo[0]);
        gradiente.addColorStop(0.5, coresAtuais.corpo[1]);
        gradiente.addColorStop(1, coresAtuais.corpo[2]);

        desenharSegmento(
            x + 1,
            y + 1,
            TAMANHO - 2,
            9,
            gradiente
        );

        // Brilho
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(x + 7, y + 5);
        ctx.lineTo(x + 16, y + 5);
        ctx.stroke();

    });


    // CABEÇA
    if (cobrinha.length > 0) {

        const cabeca = cobrinha[0];
        const posicaoCabeca = obterPosicaoVisual(cabeca, 0);

        const x = posicaoCabeca.x * TAMANHO;
        const y = posicaoCabeca.y * TAMANHO;

        const centroX = x + TAMANHO / 2;
        const centroY = y + TAMANHO / 2;

        // Sombra
        ctx.fillStyle = "rgba(0,0,0,0.35)";

        ctx.beginPath();
        ctx.arc(centroX + 1, centroY + 2, 12, 0, Math.PI * 2);
        ctx.fill();

        // Cabeça
        const gradienteCabeca = ctx.createLinearGradient(
            x,
            y,
            x + TAMANHO,
            y + TAMANHO
        );

        const coresAtuais = obterCoresCobrinha();
        gradienteCabeca.addColorStop(0, coresAtuais.cabeca[0]);
        gradienteCabeca.addColorStop(0.4, coresAtuais.cabeca[1]);
        gradienteCabeca.addColorStop(1, coresAtuais.cabeca[2]);

        ctx.fillStyle = gradienteCabeca;

        ctx.beginPath();
        ctx.arc(centroX, centroY, 12, 0, Math.PI * 2);
        ctx.fill();


        // POSIÇÃO DOS OLHOS
        let olhos = [];

        switch (direcao) {

            case "direita":
                olhos = [
                    [centroX + 5, centroY - 5],
                    [centroX + 5, centroY + 5]
                ];
                break;

            case "esquerda":
                olhos = [
                    [centroX - 5, centroY - 5],
                    [centroX - 5, centroY + 5]
                ];
                break;

            case "cima":
                olhos = [
                    [centroX - 5, centroY - 5],
                    [centroX + 5, centroY - 5]
                ];
                break;

            case "baixo":
                olhos = [
                    [centroX - 5, centroY + 5],
                    [centroX + 5, centroY + 5]
                ];
                break;

        }


        // DESENHAR OLHOS
        olhos.forEach(function(olho) {

            ctx.fillStyle = "#ffffff";

            ctx.beginPath();
            ctx.arc(olho[0], olho[1], 3.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#111111";

            ctx.beginPath();
            ctx.arc(olho[0], olho[1], 1.8, 0, Math.PI * 2);
            ctx.fill();

        });


        // LÍNGUA
        if (Math.sin(Date.now() / 500) > 0.97) {

            let pontaX = centroX;
            let pontaY = centroY;

            switch (direcao) {

                case "direita":
                    pontaX += 12;
                    break;

                case "esquerda":
                    pontaX -= 12;
                    break;

                case "cima":
                    pontaY -= 12;
                    break;

                case "baixo":
                    pontaY += 12;
                    break;

            }

            ctx.strokeStyle = "#ff4444";
            ctx.lineWidth = 2;
            ctx.lineCap = "round";

            ctx.beginPath();
            ctx.moveTo(pontaX, pontaY);

            switch (direcao) {

                case "direita":
                    ctx.lineTo(pontaX + 6, pontaY);
                    ctx.lineTo(pontaX + 9, pontaY - 3);
                    ctx.moveTo(pontaX + 6, pontaY);
                    ctx.lineTo(pontaX + 9, pontaY + 3);
                    break;

                case "esquerda":
                    ctx.lineTo(pontaX - 6, pontaY);
                    ctx.lineTo(pontaX - 9, pontaY - 3);
                    ctx.moveTo(pontaX - 6, pontaY);
                    ctx.lineTo(pontaX - 9, pontaY + 3);
                    break;

                case "cima":
                    ctx.lineTo(pontaX, pontaY - 6);
                    ctx.lineTo(pontaX - 3, pontaY - 9);
                    ctx.moveTo(pontaX, pontaY - 6);
                    ctx.lineTo(pontaX + 3, pontaY - 9);
                    break;

                case "baixo":
                    ctx.lineTo(pontaX, pontaY + 6);
                    ctx.lineTo(pontaX - 3, pontaY + 9);
                    ctx.moveTo(pontaX, pontaY + 6);
                    ctx.lineTo(pontaX + 3, pontaY + 9);
                    break;

            }

            ctx.stroke();

        }

    }

    desenharCenaMorte();

}

// EFEITO VISUAL DA MORTE: a cobrinha pisca em vermelho e a tela pulsa.
function desenharCenaMorte() {
    if (!cenaMorte) return;

    const decorrido = performance.now() - cenaMorte.inicio;
    const progresso = Math.min(1, decorrido / 1100);
    const pulso = 0.12 + Math.abs(Math.sin(decorrido / 85)) * 0.20;

    ctx.save();
    ctx.fillStyle = `rgba(210, 20, 35, ${pulso * (1 - progresso * 0.35)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // A cobrinha fica avermelhada e desaparece gradualmente da cauda à cabeça.
    const partes = cenaMorte.cobrinha;
    partes.forEach((parte, indice) => {
        const atraso = indice * 75;
        const intensidade = Math.max(0, 1 - Math.max(0, decorrido - atraso) / 700);
        if (intensidade <= 0) return;

        const x = parte.x * TAMANHO + TAMANHO / 2;
        const y = parte.y * TAMANHO + TAMANHO / 2;
        ctx.globalAlpha = intensidade;
        ctx.fillStyle = indice === 0 ? "#ffefef" : "#ff3434";
        ctx.beginPath();
        ctx.arc(x, y, TAMANHO * (0.43 + Math.sin(decorrido / 65) * 0.035), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#7a0712";
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    ctx.globalAlpha = 1;
    if (progresso < 0.85) {
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - progresso)})`;
        ctx.font = "bold 30px Arial";
        ctx.textAlign = "center";
        ctx.fillText("✖", canvas.width / 2, canvas.height / 2);
    }
    ctx.restore();
}

// FINALIZAR JOGO

function finalizarJogo(resultado) {

    if (cenaMorte) return;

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

    cenaMorte = {
        inicio: performance.now(),
        cobrinha: cobrinha.map(parte => ({ x: parte.x, y: parte.y })),
        resultado: resultado
    };

    mensagem.classList.add("oculto");
    btnIniciar.style.display = "none";

    // Exibe a tela de fim somente depois da animação de morte.
    setTimeout(() => {
        if (!cenaMorte) return;
        mensagem.querySelector("h2").textContent = "FIM DE JOGO!";
        mensagem.querySelector("p").textContent =
            cenaMorte.resultado + " Pontuação: " + pontuacao;
        btnIniciar.style.display = "block";
        btnIniciar.textContent = "JOGAR NOVAMENTE";
        seletorCores.style.display = "flex";
        renderizarCoresCobrinha();

        // Após morrer, libera a escolha para a próxima partida,
        // mantendo a última velocidade selecionada.
        nivelVelocidadeElemento.disabled = false;
        seletorVelocidade.style.opacity = "1";

        mensagem.classList.remove("oculto");
    }, 1150);

}

// REINICIAR JOGO

function reiniciarJogo() {

    cenaMorte = null;
    seletorCores.style.display = "flex";
    renderizarCoresCobrinha();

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
    fase = 1;
    frutasNaFase = 0;
    frutasParaAvancar = 5;
    atualizarMarcadorFrutas();
    faseNumeroElemento.textContent = fase;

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

    // A velocidade só pode ser escolhida antes de iniciar uma nova partida.
    nivelVelocidadeElemento.disabled = false;
    seletorVelocidade.style.opacity = "1";

    btnIniciar.style.display = "block";
    btnIniciar.textContent = "INICIAR JOGO";

    mensagem.querySelector("h2").textContent = "SNAKE";

    mensagem.querySelector("p").textContent =
        "Coma frutas, avance de fase e sobreviva!";

    mensagem.classList.remove("oculto");

    desenhar();

}

// RENDERIZAÇÃO CONTÍNUA: a lógica anda por casas, enquanto a imagem
// é atualizada a cada quadro para o movimento parecer um deslizar constante.
function animarCobrinha() {
    if (jogoAtivo || cenaMorte) desenhar();
    requestAnimationFrame(animarCobrinha);
}
requestAnimationFrame(animarCobrinha);

// DESENHO INICIAL

criarFase();

cobrinha = [

    { x: 7, y: 10 },
    { x: 6, y: 10 },
    { x: 5, y: 10 }

];

gerarComida();
desenhar();
