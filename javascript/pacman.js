// ======================================
// CONFIGURAÇÕES
// ======================================

const canvas = document.getElementById("tabuleiro");
const ctx = canvas.getContext("2d");

const COLUNAS = 19;
const LINHAS = 22;
const TAMANHO = 30;

const MAPA_INICIAL = [
    "###################",
    "#........#........#",
    "#.##.###.#.###.##.#",
    "#o##.###.#.###.##o#",
    "#.................#",
    "#.##.#.#####.#.##.#",
    "#....#...#...#....#",
    "####.###.#.###.####",
    "####.#.......#.####",
    "####.#.## ##.#.####",
    "...................",
    "####.#.#####.#.####",
    "####.#.......#.####",
    "####.#.#####.#.####",
    "#........#........#",
    "#.##.###.#.###.##.#",
    "#o.#.....P.....#.o#",
    "##.#.#.#####.#.#.##",
    "#....#...#...#....#",
    "#.######.#.######.#",
	"#.................#",
    "###################",
];

// ======================================
// ELEMENTOS E VARIÁVEIS
// ======================================

const mensagem = document.getElementById("mensagem");
const tituloMensagem = document.getElementById("tituloMensagem");
const textoMensagem = document.getElementById("textoMensagem");
const btnIniciar = document.getElementById("btnIniciar");
const btnPausar = document.getElementById("btnPausar");
const btnReiniciar = document.getElementById("btnReiniciar");
const btnSom = document.getElementById("btnSom");

let mapa = [];
let pacman = null;
let fantasmas = [];

let pontuacao = 0;
let recorde = Number(localStorage.getItem("pacman_recorde")) || 0;
let vidas = 3;
let proximaVidaExtra = 2000;
let nivel = 1;

let jogoAtivo = false;
let pausado = false;
let jogoFinalizado = false;

let direcaoAtual = { x: 0, y: 0 };

// Memória dos próximos comandos: no máximo 3 direções.
// Quando cheia, um novo comando substitui o terceiro (mais novo).
const filaDirecoes = [];
const LIMITE_FILA_DIRECOES = 3;

let proximaDirecao = { x: 0, y: 0 };

let tempoMovimento = 0;
let intervaloMovimento = 180;
let ultimoTempo = 0;

let tempoPoder = 0;
let tempoAnimacaoMordida = 0;
const DURACAO_MORDIDA = 130;
let tempoAnimacaoCapturaFantasma = 0;
const DURACAO_MORDIDA_FANTASMA = 560;
let tempoAnimacaoFase = 0;
let animacaoFaseAtiva = false;
let animacaoMorteAtiva = false;
let tempoAnimacaoMorte = 0;
let direcaoMorte = { x: -1, y: 0 };
let somAtivo = true;
let audioContext = null;

const DIRECOES = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
};

const CORES_FANTASMAS = ["#ff334f", "#ff8bd1", "#00d9ff", "#ffae35"];

// ======================================
// ÁUDIO
// ======================================

function tocarSom(frequencia = 440, duracao = 0.07, tipo = "square") {
    if (!somAtivo) return;

    const AudioContextRef = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextRef) return;

    if (!audioContext) audioContext = new AudioContextRef();
    if (audioContext.state === "suspended") audioContext.resume();

    const oscilador = audioContext.createOscillator();
    const ganho = audioContext.createGain();

    oscilador.type = tipo;
    oscilador.frequency.value = frequencia;
    ganho.gain.setValueAtTime(0.035, audioContext.currentTime);
    ganho.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duracao);

    oscilador.connect(ganho);
    ganho.connect(audioContext.destination);
    oscilador.start();
    oscilador.stop(audioContext.currentTime + duracao);
}

function somComer() { tocarSom(520, 0.045, "square"); }
function somPoder() {
    tocarSom(350, 0.12, "sine");
    setTimeout(() => tocarSom(650, 0.16, "sine"), 100);
}
function somVidaExtra() {
    if (!somAtivo) return;

    const AudioContextRef = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextRef) return;

    if (!audioContext) audioContext = new AudioContextRef();
    if (audioContext.state === "suspended") audioContext.resume();

    // Pequena fanfarra arcade para anunciar a conquista de uma vida extra.
    const agora = audioContext.currentTime;
    const notas = [784, 988, 1175, 1568];
    const intervalo = 0.105;

    notas.forEach((frequencia, indice) => {
        const inicio = agora + indice * intervalo;
        const oscilador = audioContext.createOscillator();
        const ganho = audioContext.createGain();

        oscilador.type = "square";
        oscilador.frequency.setValueAtTime(frequencia, inicio);

        ganho.gain.setValueAtTime(0.001, inicio);
        ganho.gain.linearRampToValueAtTime(0.045, inicio + 0.012);
        ganho.gain.exponentialRampToValueAtTime(0.001, inicio + 0.19);

        oscilador.connect(ganho);
        ganho.connect(audioContext.destination);
        oscilador.start(inicio);
        oscilador.stop(inicio + 0.2);
    });
}

function somMorte() {
    if (!somAtivo) return;

    const AudioContextRef = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextRef) return;

    if (!audioContext) audioContext = new AudioContextRef();
    if (audioContext.state === "suspended") audioContext.resume();

    // Efeito arcade descendente, inspirado no som clássico de derrota do Pac-Man.
    const agora = audioContext.currentTime;
    const oscilador = audioContext.createOscillator();
    const ganho = audioContext.createGain();

    oscilador.type = "triangle";
    oscilador.frequency.setValueAtTime(620, agora);
    oscilador.frequency.exponentialRampToValueAtTime(115, agora + 1.05);
    oscilador.frequency.setValueAtTime(115, agora + 1.05);
    oscilador.frequency.exponentialRampToValueAtTime(70, agora + 1.35);

    ganho.gain.setValueAtTime(0.001, agora);
    ganho.gain.linearRampToValueAtTime(0.12, agora + 0.04);
    ganho.gain.setValueAtTime(0.12, agora + 0.85);
    ganho.gain.exponentialRampToValueAtTime(0.001, agora + 1.4);

    oscilador.connect(ganho);
    ganho.connect(audioContext.destination);
    oscilador.start(agora);
    oscilador.stop(agora + 1.42);
}

// ======================================
// MAPA
// ======================================

function criarMapa() {
    mapa = MAPA_INICIAL.map(linha => linha.split(""));
    pacman = {
        x: 9,
        y: 16,
        spawnX: 9,
        spawnY: 16,
        raio: 11,
        boca: 0.2,
        anteriorX: 9,
        anteriorY: 16,
        progressoAnimacao: 1,
        comidaPendente: false
    };

    // Posição inicial dos fantasmas
    fantasmas = [
        criarFantasma(8, 10, 0),
        criarFantasma(9, 10, 1),
        criarFantasma(10, 10, 2),
        criarFantasma(9, 9, 3)
    ];

    // Retira o marcador do jogador e abre a casa dos fantasmas
    mapa[16][9] = " ";
    mapa[9][9] = " ";
    mapa[10][8] = " ";
    mapa[10][9] = " ";
    mapa[10][10] = " ";
}

// ======================================
// FANTASMAS
// ======================================

function criarFantasma(x, y, indice) {
    return {
        x, y,
        spawnX: x,
        spawnY: y,
        cor: CORES_FANTASMAS[indice],
        indice,
        direcao: { x: 0, y: -1 },
        passo: 0,
        anteriorX: x,
        anteriorY: y,
        progressoAnimacao: 1,
        tempoMovimento: indice * 35,
        olhosNaBase: false
    };
}

function reposicionarPersonagens() {
    pacman.x = pacman.spawnX;
    pacman.y = pacman.spawnY;
    pacman.anteriorX = pacman.x;
    pacman.anteriorY = pacman.y;
    pacman.progressoAnimacao = 1;
    pacman.comidaPendente = false;
    direcaoAtual = { x: 0, y: 0 };
    proximaDirecao = { x: 0, y: 0 };
    filaDirecoes.length = 0;

    fantasmas.forEach(f => {
        f.capturado = false;
        f.tempoCaptura = 0;
        f.olhosNaBase = false;
        f.x = f.spawnX;
        f.y = f.spawnY;
        f.anteriorX = f.x;
        f.anteriorY = f.y;
        f.progressoAnimacao = 1;
        f.tempoMovimento = f.indice * 35;
        f.direcao = { x: 0, y: -1 };
        f.passo = 0;
    });

    tempoPoder = 0;
}

// ======================================
// COLISÃO COM PAREDES
// ======================================

function ehParede(x, y) {
    if (y < 0 || y >= LINHAS) return true;

    // As duas extremidades da linha central são as saídas do túnel.
    if (y === 10 && (x < 0 || x >= COLUNAS)) return false;

    if (x < 0 || x >= COLUNAS) return true;
    return mapa[y][x] === "#";
}

function podeMover(x, y, direcao) {
    const proximoX = x + direcao.x;
    const proximoY = y + direcao.y;

    // Permite entrar e sair do túnel somente pela linha central.
    if (proximoY === 10 && (proximoX < 0 || proximoX >= COLUNAS)) {
        return true;
    }

    return !ehParede(proximoX, proximoY);
}

// ======================================
// MOVIMENTAÇÃO DO PAC-MAN
// ======================================

function moverPacman() {
    pacman.anteriorX = pacman.x;
    pacman.anteriorY = pacman.y;

    // Consulta o comando mais antigo. Se a curva ainda não for possível,
    // ele permanece na fila enquanto o Pac-Man segue no sentido atual.
    if (filaDirecoes.length > 0) {
        const solicitada = filaDirecoes[0];

        const mesmaDirecao =
            solicitada.x === direcaoAtual.x &&
            solicitada.y === direcaoAtual.y;

        if (mesmaDirecao) {
            // O comando já corresponde ao sentido atual; pode ser consumido.
            filaDirecoes.shift();
        } else if (podeMover(pacman.x, pacman.y, solicitada)) {
            // Só remove o comando quando a curva pode realmente ser feita.
            direcaoAtual = { ...solicitada };
            filaDirecoes.shift();
        }
    }

    // Mantém o movimento normal e a velocidade original.
    // Se o caminho atual estiver bloqueado, para junto à parede.
    if (direcaoAtual.x !== 0 || direcaoAtual.y !== 0) {
        if (podeMover(pacman.x, pacman.y, direcaoAtual)) {
            pacman.x += direcaoAtual.x;
            pacman.y += direcaoAtual.y;
        } else {
            direcaoAtual = { x: 0, y: 0 };
        }
    }

    // Passagem lateral pelo túnel.
    if (pacman.y === 10) {
        if (pacman.x < 0) pacman.x = COLUNAS - 1;
        if (pacman.x >= COLUNAS) pacman.x = 0;
    }

    const moveu = pacman.x !== pacman.anteriorX || pacman.y !== pacman.anteriorY;
    if (moveu) {
        pacman.progressoAnimacao = 0;
        pacman.comidaPendente = true;
    } else {
        pacman.progressoAnimacao = 1;
        pacman.comidaPendente = false;
    }
}

// ======================================
// COMER BOLINHAS
// ======================================

function comerItem() {
    // Usa a posição VISUAL interpolada do Pac-Man, não apenas a casa lógica.
    // Assim a bolinha é consumida no instante em que o corpo realmente a toca.
    if (!pacman) return;

    const posicao = obterPosicaoAnimada(pacman);
    const centroX = (posicao.x + 0.5) * TAMANHO;
    const centroY = (posicao.y + 0.5) * TAMANHO;
    const colunaCentral = Math.floor(posicao.x + 0.5);
    const linhaCentral = Math.floor(posicao.y + 0.5);

    // Verifica a casa ocupada e as vizinhas, pois o personagem pode tocar
    // uma bolinha antes de chegar exatamente ao centro da casa.
    for (let y = linhaCentral - 1; y <= linhaCentral + 1; y++) {
        for (let x = colunaCentral - 1; x <= colunaCentral + 1; x++) {
            if (y < 0 || y >= LINHAS || x < 0 || x >= COLUNAS) continue;

            const item = mapa[y][x];
            if (item !== "." && item !== "o") continue;

            const itemX = (x + 0.5) * TAMANHO;
            const itemY = (y + 0.5) * TAMANHO;
            const dx = centroX - itemX;
            const dy = centroY - itemY;
            const distancia = Math.hypot(dx, dy);
            const raioItem = item === "o" ? 7 : 4;
            const distanciaContato = pacman.raio + raioItem;

            if (distancia <= distanciaContato) {
                mapa[y][x] = " ";
                // A boca abre e fecha uma vez, exatamente quando consome um item.
                tempoAnimacaoMordida = DURACAO_MORDIDA;

                if (item === ".") {
                    registrarPontuacao(10);
                    somComer();
                } else {
                    registrarPontuacao(50);
                    tempoPoder = 7000;
                    somPoder();
                }

                atualizarPainel();
            }
        }
    }
}

function verificarVitoria() {
    const aindaTemBolinhas = mapa.some(linha =>
        linha.some(celula => celula === "." || celula === "o")
    );

    if (!aindaTemBolinhas && jogoAtivo && !jogoFinalizado) {
        nivel++;
        intervaloMovimento = Math.max(150, 180 - (nivel - 1) * 5);
        tempoMovimento = 0;
        tempoPoder = 0;
        criarMapa();

        // O Pac-Man começa a nova fase seguindo para a esquerda.
        direcaoAtual = { ...DIRECOES.left };
        proximaDirecao = { ...DIRECOES.left };
        filaDirecoes.length = 0;
        pacman.progressoAnimacao = 1;
        fantasmas.forEach(f => f.tempoMovimento = f.indice * 35);

        // Pequena pausa com animação para destacar a entrada da nova fase.
        animacaoFaseAtiva = true;
        tempoAnimacaoFase = 1800;
        atualizarPainel();
        tocarSom(700, 0.2, "sine");
        desenhar();
    }
}

// ======================================
// INTELIGÊNCIA DOS FANTASMAS
// ======================================

function obterCaminho(fantasma, alvoX, alvoY) {
    const inicio = { x: fantasma.x, y: fantasma.y };
    const fila = [inicio];
    const visitados = new Set();
    const anteriores = new Map();

    const chave = (x, y) => `${x},${y}`;
    visitados.add(chave(inicio.x, inicio.y));

    while (fila.length) {
        const atual = fila.shift();

        if (atual.x === alvoX && atual.y === alvoY) {
            let passo = atual;
            let anterior = anteriores.get(chave(passo.x, passo.y));

            while (anterior && !(anterior.x === inicio.x && anterior.y === inicio.y)) {
                passo = anterior;
                anterior = anteriores.get(chave(passo.x, passo.y));
            }

            let dx = passo.x - inicio.x;

            if (inicio.y === 10 && inicio.x === 0 && passo.x === COLUNAS - 1) dx = -1;
            if (inicio.y === 10 && inicio.x === COLUNAS - 1 && passo.x === 0) dx = 1;

            return { x: dx, y: passo.y - inicio.y };
        }

        const opcoes = [
            { x: 0, y: -1 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
            { x: 1, y: 0 }
        ];

        // Embaralha um pouco para evitar trajetos sempre iguais
        opcoes.sort(() => Math.random() - 0.5);

        for (const d of opcoes) {
            let nx = atual.x + d.x;
            const ny = atual.y + d.y;

            if (ny === 10 && nx < 0) nx = COLUNAS - 1;
            if (ny === 10 && nx >= COLUNAS) nx = 0;

            const k = chave(nx, ny);

            if (!ehParede(nx, ny) && !visitados.has(k)) {
                visitados.add(k);
                anteriores.set(k, atual);
                fila.push({ x: nx, y: ny });
            }
        }
    }

    return { x: 0, y: 0 };
}

function moverFantasma(fantasma) {
    const opcoes = [
        { x: 0, y: -1 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
        { x: 1, y: 0 }
    ].filter(d => {
        // O túnel central é exclusivo do Pac-Man.
        // Fantasmas não podem sair por uma das laterais nem reaparecer do outro lado.
        const proximoX = fantasma.x + d.x;
        const proximoY = fantasma.y + d.y;
        const tentandoAtravessarTunel = fantasma.y === 10 &&
            proximoY === 10 && (proximoX < 0 || proximoX >= COLUNAS);

        return !tentandoAtravessarTunel && podeMover(fantasma.x, fantasma.y, d);
    });

    if (!opcoes.length) return;

    let direcao;

    if (tempoPoder > 0) {
        // Quando está vulnerável, o fantasma perde a perseguição inteligente
        // e escolhe um caminho aleatório. Isso permite ao Pac-Man alcançá-lo.
        direcao = opcoes[Math.floor(Math.random() * opcoes.length)];
    } else if (Math.random() < 0.78) {
        // Busca o caminho mais curto até o jogador
        direcao = obterCaminho(fantasma, pacman.x, pacman.y);
        if (!opcoes.some(d => d.x === direcao.x && d.y === direcao.y)) {
            direcao = opcoes[Math.floor(Math.random() * opcoes.length)];
        }
    } else {
        direcao = opcoes[Math.floor(Math.random() * opcoes.length)];
    }

    fantasma.anteriorX = fantasma.x;
    fantasma.anteriorY = fantasma.y;
    fantasma.progressoAnimacao = 0;

    fantasma.x += direcao.x;
    fantasma.y += direcao.y;

    // Fantasmas não utilizam o túnel lateral.
    fantasma.direcao = direcao;
}

// Os olhos dos fantasmas capturados retornam à casa dos fantasmas.
// Diferente dos fantasmas normais, eles não usam o túnel lateral.
function moverOlhosParaBase(fantasma) {
    if (fantasma.x === fantasma.spawnX && fantasma.y === fantasma.spawnY) {
        fantasma.olhosNaBase = true;
        return;
    }

    const inicio = { x: fantasma.x, y: fantasma.y };
    const fila = [inicio];
    const visitados = new Set([`${inicio.x},${inicio.y}`]);
    const anteriores = new Map();
    const chave = (x, y) => `${x},${y}`;
    const direcoes = [
        { x: 0, y: -1 }, { x: 0, y: 1 },
        { x: -1, y: 0 }, { x: 1, y: 0 }
    ];

    while (fila.length) {
        const atual = fila.shift();
        if (atual.x === fantasma.spawnX && atual.y === fantasma.spawnY) {
            let passo = atual;
            let anterior = anteriores.get(chave(passo.x, passo.y));
            while (anterior && !(anterior.x === inicio.x && anterior.y === inicio.y)) {
                passo = anterior;
                anterior = anteriores.get(chave(passo.x, passo.y));
            }

            const direcao = { x: passo.x - inicio.x, y: passo.y - inicio.y };
            fantasma.anteriorX = fantasma.x;
            fantasma.anteriorY = fantasma.y;
            fantasma.progressoAnimacao = 0;
            fantasma.x = passo.x;
            fantasma.y = passo.y;
            fantasma.direcao = direcao;
            if (fantasma.x === fantasma.spawnX && fantasma.y === fantasma.spawnY) {
                fantasma.olhosNaBase = true;
            }
            return;
        }

        for (const d of direcoes) {
            const nx = atual.x + d.x;
            const ny = atual.y + d.y;
            const k = chave(nx, ny);
            if (nx < 0 || nx >= COLUNAS || ny < 0 || ny >= LINHAS) continue;
            if (ehParede(nx, ny) || visitados.has(k)) continue;
            visitados.add(k);
            anteriores.set(k, atual);
            fila.push({ x: nx, y: ny });
        }
    }
}

// ======================================
// COLISÕES COM FANTASMAS
// ======================================

function verificarColisaoFantasmas() {
    const posPacman = obterPosicaoAnimada(pacman);

    for (const fantasma of fantasmas) {
        const posFantasma = obterPosicaoAnimada(fantasma);
        let diferencaX = posPacman.x - posFantasma.x;
        const diferencaY = posPacman.y - posFantasma.y;

        // Considera a passagem pelo túnel como uma distância curta.
        if (posPacman.y === 10 && posFantasma.y === 10 && Math.abs(diferencaX) > COLUNAS / 2) {
            diferencaX = diferencaX > 0 ? diferencaX - COLUNAS : diferencaX + COLUNAS;
        }

        const distancia = Math.hypot(diferencaX * TAMANHO, diferencaY * TAMANHO);

        // Só perde vida quando os desenhos realmente se aproximam.
        if (distancia <= 20) {
            if (tempoPoder > 0 && !fantasma.capturado) {
                registrarPontuacao(200);
                // Mordida especial: abre bem a boca, segura por um instante e fecha.
                tempoAnimacaoCapturaFantasma = DURACAO_MORDIDA_FANTASMA;
                fantasma.capturado = true;
                fantasma.olhosNaBase = false;
                // Os olhos retornam à casa e aguardam lá até acabar o efeito.
                // O fantasma só volta ao normal quando tempoPoder chegar a zero.
                fantasma.tempoCaptura = 0;
                fantasma.tempoMovimento = 0;
                fantasma.progressoAnimacao = 1;
                atualizarPainel();
                tocarSom(880, 0.10, "sine");
                setTimeout(() => tocarSom(1175, 0.12, "sine"), 90);
            } else if (tempoPoder <= 0 && !fantasma.capturado) {
                perderVida();
                return;
            }
        }
    }
}

function perderVida() {
    if (animacaoMorteAtiva || jogoFinalizado) return;

    vidas--;
    direcaoMorte = { ...direcaoAtual };
    if (direcaoMorte.x === 0 && direcaoMorte.y === 0) {
        direcaoMorte = { ...DIRECOES.left };
    }

    animacaoMorteAtiva = true;
    tempoAnimacaoMorte = 1400;
    tempoMovimento = 0;
    somMorte();
    atualizarPainel();
    desenhar();
}

// ======================================
// DESENHO DO LABIRINTO
// ======================================

function desenharLabirinto() {
    ctx.fillStyle = "#05080e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < LINHAS; y++) {
        for (let x = 0; x < COLUNAS; x++) {
            const celula = mapa[y][x];
            const px = x * TAMANHO;
            const py = y * TAMANHO;

            if (celula === "#") {
                ctx.fillStyle = "#071b50";
                ctx.fillRect(px, py, TAMANHO, TAMANHO);
                ctx.strokeStyle = "#087bff";
                ctx.lineWidth = 1.5;
                ctx.strokeRect(px + 2, py + 2, TAMANHO - 4, TAMANHO - 4);
            } else if (celula === ".") {
                ctx.beginPath();
                ctx.fillStyle = "#ffe7b0";
                ctx.arc(px + TAMANHO / 2, py + TAMANHO / 2, 3, 0, Math.PI * 2);
                ctx.fill();
            } else if (celula === "o") {
                ctx.beginPath();
                ctx.fillStyle = "#ffffff";
                ctx.shadowColor = "#ffffff";
                ctx.shadowBlur = 10;
                ctx.arc(px + TAMANHO / 2, py + TAMANHO / 2, 7, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        }
    }
}

// ======================================
// DESENHAR PERSONAGENS
// ======================================

function obterPosicaoAnimada(personagem) {
    const progresso = Math.min(1, personagem.progressoAnimacao);
    let destinoX = personagem.x;

    // No túnel, mantém a trajetória contínua para fora da borda.
    // A cópia desenhada na borda oposta completa visualmente a travessia.
    if (personagem.anteriorY === 10 && personagem.y === 10) {
        if (personagem.anteriorX === 0 && personagem.x === COLUNAS - 1) {
            destinoX = -1;
        } else if (personagem.anteriorX === COLUNAS - 1 && personagem.x === 0) {
            destinoX = COLUNAS;
        }
    }

    return {
        x: personagem.anteriorX + (destinoX - personagem.anteriorX) * progresso,
        y: personagem.anteriorY + (personagem.y - personagem.anteriorY) * progresso
    };
}

function desenharPacman() {
    const posicao = obterPosicaoAnimada(pacman);
    const direcaoDesenho = animacaoMorteAtiva ? direcaoMorte : direcaoAtual;
    const anguloBase = Math.atan2(direcaoDesenho.y, direcaoDesenho.x);

    if (animacaoMorteAtiva) {
        const progresso = 1 - tempoAnimacaoMorte / 1400;
        const aberturaMorte = 0.12 + progresso * Math.PI * 0.98;
        const raio = pacman.raio * (1 - Math.max(0, (progresso - 0.72) / 0.28));
        if (raio <= 0) return;

        const cx = posicao.x * TAMANHO + TAMANHO / 2;
        const cy = posicao.y * TAMANHO + TAMANHO / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(progresso * Math.PI * 1.5);
        ctx.fillStyle = `rgba(255, 230, 0, ${1 - progresso * 0.25})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, raio, aberturaMorte, Math.PI * 2 - aberturaMorte);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        return;
    }

    // Ao capturar um fantasma, faz uma mordida especial: abre bem,
    // mantém aberta por um instante (delay) e depois fecha.
    let abertura;
    if (tempoAnimacaoCapturaFantasma > 0) {
        const progresso = 1 - tempoAnimacaoCapturaFantasma / DURACAO_MORDIDA_FANTASMA;
        const aberturaMaxima = 1.18;
        if (progresso < 0.22) {
            abertura = 0.06 + (aberturaMaxima - 0.06) * (progresso / 0.22);
        } else if (progresso < 0.68) {
            abertura = aberturaMaxima;
        } else {
            abertura = 0.06 + (aberturaMaxima - 0.06) * (1 - (progresso - 0.68) / 0.32);
        }
    } else {
        // Mordida curta e normal ao comer as bolinhas.
        const progressoMordida = 1 - (tempoAnimacaoMordida / DURACAO_MORDIDA);
        abertura = 0.06 + Math.sin(Math.max(0, Math.min(1, progressoMordida)) * Math.PI) * 0.62;
    }

    function desenharEm(x, y) {
        const cx = x * TAMANHO + TAMANHO / 2;
        const cy = y * TAMANHO + TAMANHO / 2;
        ctx.fillStyle = "#ffe600";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, pacman.raio, anguloBase + abertura, anguloBase + Math.PI * 2 - abertura);
        ctx.closePath();
        ctx.fill();
    }

    desenharEm(posicao.x, posicao.y);

    // Desenha uma segunda cópia na outra extremidade durante a travessia.
    if (pacman.anteriorY === 10 && pacman.y === 10) {
        if (pacman.anteriorX === 0 && pacman.x === COLUNAS - 1 && pacman.progressoAnimacao < 1) {
            desenharEm(posicao.x + COLUNAS, posicao.y);
        } else if (pacman.anteriorX === COLUNAS - 1 && pacman.x === 0 && pacman.progressoAnimacao < 1) {
            desenharEm(posicao.x - COLUNAS, posicao.y);
        }
    }
}
function desenharFantasma(fantasma) {
    const posicao = obterPosicaoAnimada(fantasma);
    const x = posicao.x * TAMANHO;
    const y = posicao.y * TAMANHO;
    const cx = x + TAMANHO / 2;
    const cy = y + TAMANHO / 2;

    // Quando capturado, o corpo desaparece e apenas os olhos ficam visíveis,
    // como no Pac-Man clássico. Eles piscam e depois o fantasma retorna ao ponto inicial.
    if (fantasma.capturado) {
        const restante = Math.max(0, fantasma.tempoCaptura || 0);
        const escala = 0.85 + Math.sin(performance.now() / 55) * 0.08;
        ctx.save();
        // Os olhos permanecem totalmente visíveis durante todo o efeito da bolinha.
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(cx - 5, cy - 2, 4 * escala, 5 * escala, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 5, cy - 2, 4 * escala, 5 * escala, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#10131b";
        ctx.beginPath();
        const olhoDx = (fantasma.direcao?.x || 0) * 2 * escala;
        const olhoDy = (fantasma.direcao?.y || 0) * 2 * escala;
        ctx.arc(cx - 5 + olhoDx, cy - 2 + olhoDy, 2 * escala, 0, Math.PI * 2);
        ctx.arc(cx + 5 + olhoDx, cy - 2 + olhoDy, 2 * escala, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
    }
    const cor = tempoPoder > 0
        ? (tempoPoder < 1800 && Math.floor(performance.now() / 150) % 2 ? "#ffffff" : "#245bdb")
        : fantasma.cor;

    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 12, Math.PI, 0);
    ctx.lineTo(cx + 12, cy + 11);
    ctx.lineTo(cx + 6, cy + 7);
    ctx.lineTo(cx, cy + 12);
    ctx.lineTo(cx - 6, cy + 7);
    ctx.lineTo(cx - 12, cy + 11);
    ctx.closePath();
    ctx.fill();

    // Olhos
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy - 2, 4, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 5, cy - 2, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#10131b";
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 1, 2, 0, Math.PI * 2);
    ctx.arc(cx + 6, cy - 1, 2, 0, Math.PI * 2);
    ctx.fill();
}

// ======================================
// DESENHAR JOGO
// ======================================

function desenhar() {
    // Pequena tremida somente no momento em que a boca fica bem aberta
    // para capturar um fantasma. A intensidade cresce e diminui suavemente.
    let deslocamentoX = 0;
    let deslocamentoY = 0;

    if (tempoAnimacaoCapturaFantasma > 0) {
        const progresso = 1 - tempoAnimacaoCapturaFantasma / DURACAO_MORDIDA_FANTASMA;
        if (progresso >= 0.22 && progresso <= 0.68) {
            const intensidade = Math.sin(
                ((progresso - 0.22) / 0.46) * Math.PI
            );
            const instante = performance.now();
            deslocamentoX = Math.sin(instante * 0.075) * 2.4 * intensidade;
            deslocamentoY = Math.cos(instante * 0.091) * 1.8 * intensidade;
        }
    }

    // Preenche antes de deslocar o cenário para não revelar bordas vazias.
    ctx.fillStyle = "#05080e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(deslocamentoX, deslocamentoY);
    desenharLabirinto();
    fantasmas.forEach(desenharFantasma);
    if (pacman) desenharPacman();
    if (animacaoFaseAtiva) desenharAnimacaoFase();
    ctx.restore();
}

function desenharAnimacaoFase() {
    const progresso = 1 - Math.max(0, tempoAnimacaoFase) / 1800;
    const pulso = 1 + Math.sin(progresso * Math.PI * 4) * 0.06;
    const opacidade = Math.min(1, progresso * 5, (1 - progresso) * 5);

    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.48 * opacidade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = opacidade;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(pulso, pulso);
    ctx.font = "bold 38px Arial";
    ctx.fillStyle = "#00aaff";
    ctx.shadowColor = "#00aaff";
    ctx.shadowBlur = 18;
    ctx.fillText(`FASE ${nivel}`, 0, -8);
    ctx.shadowBlur = 0;
    ctx.font = "bold 14px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("PREPARE-SE!", 0, 30);
    ctx.restore();
}

// ======================================
// PAINEL
// ======================================

function registrarPontuacao(pontos) {
    pontuacao += pontos;

    // Concede uma vida extra a cada 2.000 pontos acumulados.
    // O limite avança para que cada faixa de pontuação seja premiada apenas uma vez.
    while (pontuacao >= proximaVidaExtra) {
        vidas++;
        proximaVidaExtra += 2000;

        // Fanfarra arcade ao conquistar uma vida extra.
        somVidaExtra();
    }
}

function atualizarPainel() {
    if (pontuacao > recorde) {
        recorde = pontuacao;
        localStorage.setItem("pacman_recorde", recorde);
    }

    document.getElementById("pontuacao").textContent = pontuacao;
    document.getElementById("recorde").textContent = recorde;
    document.getElementById("vidas").textContent = vidas;
    document.getElementById("nivel").textContent = nivel;
}

// ======================================
// INICIAR E REINICIAR
// ======================================

function iniciarJogo() {
    if (audioContext && audioContext.state === "suspended") audioContext.resume();

    pontuacao = 0;
    vidas = 3;
    proximaVidaExtra = 2000;
    nivel = 1;
    intervaloMovimento = 180;
    tempoMovimento = 0;
    tempoPoder = 0;

    criarMapa();
    // Começa imediatamente andando para a esquerda, sem aguardar uma tecla.
    direcaoAtual = { ...DIRECOES.left };
    proximaDirecao = { ...DIRECOES.left };
    filaDirecoes.length = 0;
    animacaoFaseAtiva = false;
    tempoAnimacaoFase = 0;
    animacaoMorteAtiva = false;
    tempoAnimacaoMorte = 0;
    jogoAtivo = true;
    pausado = false;
    jogoFinalizado = false;

    mensagem.classList.add("escondido");
    btnPausar.textContent = "PAUSAR";
    atualizarPainel();
    ultimoTempo = performance.now();
    desenhar();
}

function finalizarJogo() {
    jogoAtivo = false;
    pausado = false;
    jogoFinalizado = true;

    tituloMensagem.textContent = "GAME OVER";
    textoMensagem.textContent = "Pontuação final: " + pontuacao;
    btnIniciar.textContent = "JOGAR NOVAMENTE";
    mensagem.classList.remove("escondido");
    atualizarPainel();
}

function pausarJogo() {
    if (!jogoAtivo || jogoFinalizado) return;

    pausado = !pausado;

    if (pausado) {
        tituloMensagem.textContent = "PAUSADO";
        textoMensagem.textContent = "Sua partida está pausada.";
        btnIniciar.textContent = "CONTINUAR";
        btnPausar.textContent = "CONTINUAR";
        mensagem.classList.remove("escondido");
    } else {
        mensagem.classList.add("escondido");
        btnPausar.textContent = "PAUSAR";
        ultimoTempo = performance.now();
    }
}

// ======================================
// LOOP PRINCIPAL
// ======================================

function atualizar(tempo = 0) {
    const delta = Math.min(tempo - ultimoTempo, 50);
    ultimoTempo = tempo;

    if (jogoAtivo && !pausado && !jogoFinalizado) {
        if (animacaoMorteAtiva) {
            tempoAnimacaoMorte = Math.max(0, tempoAnimacaoMorte - delta);
            if (tempoAnimacaoMorte === 0) {
                animacaoMorteAtiva = false;
                if (vidas <= 0) {
                    finalizarJogo();
                } else {
                    reposicionarPersonagens();
                    direcaoAtual = { ...DIRECOES.left };
                    proximaDirecao = { ...DIRECOES.left };
                    tempoMovimento = 0;
                }
            }
            desenhar();
        } else if (animacaoFaseAtiva) {
            tempoAnimacaoFase = Math.max(0, tempoAnimacaoFase - delta);
            if (tempoAnimacaoFase === 0) animacaoFaseAtiva = false;
            desenhar();
        } else {
        tempoMovimento += delta;
        if (tempoPoder > 0) tempoPoder = Math.max(0, tempoPoder - delta);
        if (tempoAnimacaoMordida > 0) {
            tempoAnimacaoMordida = Math.max(0, tempoAnimacaoMordida - delta);
        }
        if (tempoAnimacaoCapturaFantasma > 0) {
            tempoAnimacaoCapturaFantasma = Math.max(0, tempoAnimacaoCapturaFantasma - delta);
        }

        // Atualiza a interpolação visual continuamente, quadro a quadro.
        if (pacman) {
            pacman.progressoAnimacao = Math.min(
                1,
                pacman.progressoAnimacao + delta / intervaloMovimento
            );

            // Verifica o contato real entre o corpo desenhado e as bolinhas
            // em todos os quadros da animação, não somente ao fim do passo.
            comerItem();
            pacman.comidaPendente = false;
            verificarVitoria();
        }

        fantasmas.forEach(fantasma => {
            if (fantasma.capturado) {
                // Os olhos continuam se movimentando de volta à base enquanto
                // o efeito da bolinha grande ainda está ativo.
                fantasma.progressoAnimacao = Math.min(
                    1,
                    fantasma.progressoAnimacao + delta / (intervaloMovimento * 0.65)
                );

                if (tempoPoder > 0 && !fantasma.olhosNaBase) {
                    fantasma.tempoMovimento += delta;
                    const intervaloOlhos = Math.max(65, intervaloMovimento * 0.65);
                    if (fantasma.tempoMovimento >= intervaloOlhos) {
                        fantasma.tempoMovimento -= intervaloOlhos;
                        moverOlhosParaBase(fantasma);
                    }
                }

                // Ao terminar o poder, o corpo reaparece na base.
                if (tempoPoder <= 0) {
                    fantasma.x = fantasma.spawnX;
                    fantasma.y = fantasma.spawnY;
                    fantasma.anteriorX = fantasma.x;
                    fantasma.anteriorY = fantasma.y;
                    fantasma.progressoAnimacao = 1;
                    fantasma.capturado = false;
                    fantasma.olhosNaBase = false;
                    fantasma.tempoCaptura = 0;
                    fantasma.tempoMovimento = 0;
                }
                return;
            }

            fantasma.progressoAnimacao = Math.min(
                1,
                fantasma.progressoAnimacao + delta / intervaloMovimento
            );
            fantasma.tempoMovimento += delta;
        });

        // Movimento do Pac-Man.
        if (tempoMovimento >= intervaloMovimento) {
            tempoMovimento -= intervaloMovimento;
            moverPacman();
        }

        // Movimentos dos fantasmas em instantes ligeiramente diferentes.
        if (jogoAtivo && !jogoFinalizado) {
            fantasmas.forEach(fantasma => {
                if (fantasma.capturado) return;

                // Com a bolinha grande ativa, os fantasmas ficam mais lentos
                // que o Pac-Man, dando tempo para persegui-los e capturá-los.
                const intervaloFantasma = tempoPoder > 0
                    ? intervaloMovimento * 1.6
                    : intervaloMovimento;

                if (fantasma.tempoMovimento >= intervaloFantasma) {
                    fantasma.tempoMovimento -= intervaloFantasma;
                    moverFantasma(fantasma);
                }
            });

        }

        // Verifica a colisão pela posição visual, não pela casa lógica de destino.
        if (jogoAtivo && !jogoFinalizado) {
            verificarColisaoFantasmas();
        }

        desenhar();
        }
    }

    requestAnimationFrame(atualizar);
}

// ======================================
// CONTROLES
// ======================================

function definirDirecao(nome) {
    if (!jogoAtivo || pausado || jogoFinalizado) return;

    const direcao = DIRECOES[nome];
    if (!direcao) return;

    const comando = { ...direcao };

    if (filaDirecoes.length < LIMITE_FILA_DIRECOES) {
        filaDirecoes.push(comando);
    } else {
        // A fila está cheia: mantém os dois comandos mais antigos
        // e substitui somente o comando mais novo (última posição).
        filaDirecoes[LIMITE_FILA_DIRECOES - 1] = comando;
    }

    // Mantém a variável antiga sincronizada para compatibilidade
    // com os trechos existentes que consultam proximaDirecao.
    proximaDirecao = { ...comando };
}

document.addEventListener("keydown", evento => {
    let tecla = (evento.key || "").toLowerCase();

    // Alguns navegadores de Smart TV identificam as teclas pelo keyCode.
    // Este fallback mantém a compatibilidade com os controles direcionais.
    if (!tecla) {
        const teclasPorCodigo = {
            13: "enter",
            32: " ",
            37: "arrowleft",
            38: "arrowup",
            39: "arrowright",
            40: "arrowdown"
        };
        tecla = teclasPorCodigo[evento.keyCode] || "";
    }

    // ENTER/OK inicia, continua ou reinicia a partida.
    // "Select" e "Accept" cobrem alguns navegadores de Smart TV.
    const comandoConfirmar = ["enter", "select", "accept", "ok", " "].includes(tecla);

    if (comandoConfirmar) {
        evento.preventDefault();
        if (evento.repeat) return;

        if (pausado && !jogoFinalizado) {
            pausarJogo();
        } else if (!jogoAtivo || jogoFinalizado) {
            iniciarJogo();
        }
        return;
    }

    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(tecla)) {
        evento.preventDefault();
    }

    if (tecla === "p" || tecla === "escape") {
        pausarJogo();
        return;
    }

    const mapaTeclas = {
        arrowup: "up", w: "up",
        arrowdown: "down", s: "down",
        arrowleft: "left", a: "left",
        arrowright: "right", d: "right"
    };

    if (mapaTeclas[tecla]) definirDirecao(mapaTeclas[tecla]);
});

document.querySelectorAll("[data-acao]").forEach(botao => {
    botao.addEventListener("pointerdown", evento => {
        evento.preventDefault();
        definirDirecao(botao.dataset.acao);
    });
});

// ======================================
// BOTÕES DA INTERFACE
// ======================================

btnIniciar.addEventListener("click", () => {
    if (pausado && !jogoFinalizado) {
        pausarJogo();
    } else {
        iniciarJogo();
    }
});

btnPausar.addEventListener("click", pausarJogo);
btnReiniciar.addEventListener("click", iniciarJogo);

btnSom.addEventListener("click", () => {
    somAtivo = !somAtivo;
    btnSom.textContent = somAtivo ? "SOM: ON" : "SOM: OFF";
    if (somAtivo) tocarSom(600, 0.12);
});

// ======================================
// INICIALIZAÇÃO
// ======================================

document.getElementById("recorde").textContent = recorde;
criarMapa();
desenhar();
requestAnimationFrame(atualizar);
