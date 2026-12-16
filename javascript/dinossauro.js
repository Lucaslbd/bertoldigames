(() => {
    "use strict";

    const canvas = document.getElementById("canvasJogo");
    const ctx = canvas.getContext("2d");
    const mensagem = document.getElementById("mensagem");
    const tituloMensagem = document.getElementById("tituloMensagem");
    const textoMensagem = document.getElementById("textoMensagem");
    const btnIniciar = document.getElementById("btnIniciar");
    const btnSom = document.getElementById("btnSom");
    const btnAbaixar = document.getElementById("btnAbaixar");
    const listaCores = document.getElementById("listaCores");
    const progressoCores = document.getElementById("progressoCores");
    const elPontos = document.getElementById("pontuacao");
    const elRecorde = document.getElementById("recorde");
    const elVidas = document.getElementById("vidas");
    const elPartidas = document.getElementById("totalPartidas");
    const elObstaculos = document.getElementById("totalObstaculos");
    const elMelhor = document.getElementById("melhorDistancia");

    const W = canvas.width, H = canvas.height, chaoY = 337;
    const STORAGE = {
        recorde: "dinoRecorde",
        stats: "dinoEstatisticas",
        som: "dinoSom",
        corSelecionada: "dinoCorSelecionada",
        coresDesbloqueadas: "dinoCoresDesbloqueadas"
    };

    const paletaDino = [
        { id: "verde", nome: "Verde", pontos: 0, cor: "#43865b", sombra: "#286342", escama: "#36764e" },
        { id: "azul", nome: "Azul", pontos: 10000, cor: "#3988c9", sombra: "#20527f", escama: "#2d70aa" },
        { id: "vermelho", nome: "Vermelho", pontos: 20000, cor: "#c94b45", sombra: "#7e2928", escama: "#a83b36" },
        { id: "dourado", nome: "Dourado", pontos: 30000, cor: "#d6a52f", sombra: "#8d6419", escama: "#b88924" },
        { id: "roxo", nome: "Roxo", pontos: 40000, cor: "#9162c5", sombra: "#58377e", escama: "#754ba4" },
        { id: "onix", nome: "Ônix", pontos: 50000, cor: "#555b66", sombra: "#292e38", escama: "#414752" },
        { id: "laranja", nome: "Laranja", pontos: 60000, cor: "#e47b32", sombra: "#98471e", escama: "#c65e25" },
        { id: "turquesa", nome: "Turquesa", pontos: 70000, cor: "#35aaa5", sombra: "#1d6667", escama: "#288985" },
        { id: "rosa", nome: "Rosa", pontos: 80000, cor: "#d86b9d", sombra: "#873c63", escama: "#b4517f" },
        { id: "gelo", nome: "Gelo", pontos: 90000, cor: "#a9d8e8", sombra: "#5d8fa5", escama: "#82b8cc" },
        { id: "lima", nome: "Lima", pontos: 100000, cor: "#91b83b", sombra: "#526c20", escama: "#73952e" }
    ];
    let coresDesbloqueadas = JSON.parse(localStorage.getItem(STORAGE.coresDesbloqueadas) || '["verde"]');
    let corSelecionada = localStorage.getItem(STORAGE.corSelecionada) || "verde";

    function salvarCores() {
        localStorage.setItem(STORAGE.coresDesbloqueadas, JSON.stringify(coresDesbloqueadas));
        localStorage.setItem(STORAGE.corSelecionada, corSelecionada);
    }
    function obterPaletaAtual() {
        return paletaDino.find(c => c.id === corSelecionada) || paletaDino[0];
    }
    function verificarDesbloqueiosCores() {
        let mudou = false;
        const maiorPontuacao = Math.max(recorde, pontos);
        paletaDino.forEach(cor => {
            if (maiorPontuacao >= cor.pontos && !coresDesbloqueadas.includes(cor.id)) {
                coresDesbloqueadas.push(cor.id);
                mudou = true;
            }
        });
        if (mudou) atualizarSeletorCores();
    }

    function atualizarSeletorCores() {
        if (!listaCores) return;
        listaCores.innerHTML = "";
        const maiorPontuacao = Math.max(recorde, pontos);
        paletaDino.forEach(cor => {
            const liberada = coresDesbloqueadas.includes(cor.id) || maiorPontuacao >= cor.pontos;
            if (liberada && !coresDesbloqueadas.includes(cor.id)) coresDesbloqueadas.push(cor.id);
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "cor-opcao" + (cor.id === corSelecionada ? " selecionada" : "") + (!liberada ? " bloqueada" : "");
            botao.disabled = !liberada;
            botao.title = liberada ? cor.nome : `${cor.nome} — ${cor.pontos.toLocaleString("pt-BR")} pontos`;
            botao.innerHTML = `<span class="amostra" style="background:${cor.cor}"></span><span>${liberada ? cor.nome : "🔒 " + (cor.pontos / 1000) + "k"}</span>`;
            botao.addEventListener("click", () => {
                if (!liberada) return;
                corSelecionada = cor.id;
                salvarCores();
                atualizarSeletorCores();
                desenhar();
            });
            listaCores.appendChild(botao);
        });
        const proxima = paletaDino.find(c => !coresDesbloqueadas.includes(c.id));
        progressoCores.textContent = proxima
            ? `Próxima cor: ${proxima.pontos.toLocaleString("pt-BR")} pontos`
            : "Todas as cores desbloqueadas!";
        salvarCores();
    }

    function navegarCores(direcao) {
        if (estado !== "inicio" && estado !== "fim") return;
        const disponiveis = paletaDino.filter(c => coresDesbloqueadas.includes(c.id) || recorde >= c.pontos);
        if (disponiveis.length < 2) return;
        let indice = disponiveis.findIndex(c => c.id === corSelecionada);
        indice = (indice + direcao + disponiveis.length) % disponiveis.length;
        corSelecionada = disponiveis[indice].id;
        salvarCores();
        atualizarSeletorCores();
        desenhar();
    }

    let recorde = Number(localStorage.getItem(STORAGE.recorde)) || 0;
    let stats = JSON.parse(localStorage.getItem(STORAGE.stats) || '{"partidas":0,"obstaculos":0,"melhor":0}');
    let somAtivo = localStorage.getItem(STORAGE.som) !== "false";
    let estado = "inicio"; // inicio, jogando, pausado, fim
    let raf = 0, ultimoTempo = 0, tempoJogo = 0, pontos = 0, velocidade = 360;
    let distancia = 0, obstaculosPassados = 0, spawnEm = 0, piscada = 0;
    let objetos = [], particulas = [], nuvens = [], estrelas = [], arvores = [], poeira = [];
    let ambiente = 0, proximoAmbiente = 650;
    // Clima visual: efeitos leves desenhados no próprio Canvas.
    const climas = ["sol", "chuva", "neve", "tempestade"];
    let climaAtual = "sol", climaTransicao = 0, tempoClima = 0;
    let gotasChuva = [], flocosNeve = [], tempoRelampago = 5, relampago = 0, caminhoRelampago = [];
    let audio = null, ganhoGeral = null;
    let teclaBaixoAtiva = false, botaoBaixoAtivo = false, controleBaixoAtivo = false, pressionadoBaixo = false, gamepadOKAnterior = false, gamepadDirAnterior = 0;
    let recordeDaPartida = recorde;
    let faixaRecorde = null;
    let faixaExibidaNestaPartida = false;
    let morteAnim = null;
    let reacaoAnim = null;
    let vidas = 1;
    let proximaVidaExtra = 10000;
    let invulnerabilidade = 0;

    const dino = {
        x: 112, y: chaoY - 76, w: 92, h: 76, vy: 0,
        noChao: true, abaixado: false, anim: 0, morto: false
    };

    const ambientes = [
        { top: "#75c9e5", bottom: "#d8f1e8", sol: "#ffe28a", montanha: "#8bb9a5", montanha2: "#6d9e86", chao: "#d6bd82", grama: "#6caa55" },
        { top: "#e98e72", bottom: "#f6d2a0", sol: "#ffdc9a", montanha: "#bd927e", montanha2: "#9a766b", chao: "#c6a078", grama: "#8e9b5a" },
        { top: "#111d3d", bottom: "#354c70", sol: "#f1edcf", montanha: "#52677b", montanha2: "#3b5267", chao: "#68717a", grama: "#66836d" },
        { top: "#6b8fc0", bottom: "#f4c7a1", sol: "#ffe1ae", montanha: "#9e9eb0", montanha2: "#71849a", chao: "#c9b58b", grama: "#7e9c68" }
    ];

    function atualizarPainel() {
        elPontos.textContent = String(Math.floor(pontos)).padStart(5, "0");
        elRecorde.textContent = String(recorde).padStart(5, "0");
        if (elVidas) {
            elVidas.textContent = vidas > 0 ? `❤️ ${vidas}` : "0";
            elVidas.setAttribute("aria-label", `${vidas} ${vidas === 1 ? "vida" : "vidas"}`);
        }
        elPartidas.textContent = stats.partidas;
        elObstaculos.textContent = stats.obstaculos;
        elMelhor.textContent = stats.melhor;
    }
    function salvar() {
        localStorage.setItem(STORAGE.recorde, String(recorde));
        localStorage.setItem(STORAGE.stats, JSON.stringify(stats));
        atualizarPainel();
    }
    atualizarPainel();
    btnSom.textContent = somAtivo ? "SOM: LIGADO" : "SOM: DESLIGADO";
    btnSom.setAttribute("aria-pressed", String(somAtivo));

    function iniciarAudio() {
        if (!somAtivo) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audio) {
            audio = new AC();
            ganhoGeral = audio.createGain();
            ganhoGeral.gain.value = somAtivo ? 0.45 : 0;
            ganhoGeral.connect(audio.destination);
        }
        if (audio.state === "suspended") audio.resume();
    }
    function som(freq, dur = .09, tipo = "square", volume = .07) {
        if (!somAtivo) return;
        iniciarAudio();
        if (!audio || !ganhoGeral) return;
        const osc = audio.createOscillator(), g = audio.createGain();
        osc.type = tipo; osc.frequency.value = freq;
        g.gain.setValueAtTime(volume, audio.currentTime);
        g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + dur);
        osc.connect(g); g.connect(ganhoGeral);
        osc.start(); osc.stop(audio.currentTime + dur);
    }
    function alternarSom() {
        somAtivo = !somAtivo;
        localStorage.setItem(STORAGE.som, String(somAtivo));
        btnSom.textContent = somAtivo ? "SOM: LIGADO" : "SOM: DESLIGADO";
        btnSom.setAttribute("aria-pressed", String(somAtivo));
        if (somAtivo) iniciarAudio();
        if (ganhoGeral && audio) {
            ganhoGeral.gain.setTargetAtTime(somAtivo ? .45 : 0, audio.currentTime, .015);
        }
    }
    btnSom.addEventListener("click", alternarSom);

    function iniciarJogo() {
        iniciarAudio();
        cancelAnimationFrame(raf);
        estado = "jogando";
        morteAnim = null; reacaoAnim = null; faixaRecorde = null; faixaExibidaNestaPartida = false;
        mensagem.style.display = "none";
        pontos = 0; velocidade = 360; distancia = 0; tempoJogo = 0;
        vidas = 1; proximaVidaExtra = 10000; invulnerabilidade = 0;
        atualizarPainel();
        obstaculosPassados = 0; spawnEm = 1.15; objetos = []; particulas = [];
        ambiente = 0; proximoAmbiente = 650; recordeDaPartida = recorde;
        climaAtual = "sol"; climaTransicao = 0; tempoClima = 0;
        relampago = 0; tempoRelampago = 5 + Math.random() * 5; caminhoRelampago = [];
        inicializarClima();
        dino.y = chaoY - 76; dino.vy = 0; dino.w = 92; dino.h = 76;
        dino.noChao = true; dino.abaixado = false; dino.anim = 0; dino.morto = false;
        ultimoTempo = 0;
        raf = requestAnimationFrame(loop);
    }
    function pausar() {
        if (estado === "jogando") {
            estado = "pausado";
            teclaBaixoAtiva = false; botaoBaixoAtivo = false; controleBaixoAtivo = false;
            pressionadoBaixo = false; dino.abaixado = false; dino.w = 92; dino.h = 76; dino.y = chaoY - dino.h;
            mostrarMensagem("PAUSADO", "Pressione ENTER para continuar.", "CONTINUAR");
            cancelAnimationFrame(raf);
        } else if (estado === "pausado") {
            estado = "jogando";
            mensagem.style.display = "none";
            ultimoTempo = 0;
            raf = requestAnimationFrame(loop);
        }
    }
    function mostrarMensagem(titulo, texto, botao) {
        tituloMensagem.textContent = titulo;
        textoMensagem.textContent = texto;
        btnIniciar.textContent = botao;
        mensagem.style.display = "flex";
    }
    function terminarJogo(tipo = "cacto", obstaculo = null) {
        if (estado !== "jogando") return;

        // Com vida extra, o Dino reage de forma diferente a cada obstáculo.
        if (vidas > 1) {
            vidas--;
            const alvo = obstaculo || { tipo, x: dino.x + 55, y: chaoY - 45, w: 45, h: 45 };
            const duracoes = { rocha: .88, latao: .92, ave: .82, cacto: .86 };
            reacaoAnim = {
                tipo, tempo: 0, duracao: duracoes[tipo] || .86,
                obstaculo: { ...alvo }, particulas: [],
                inicioX: alvo.x, inicioY: alvo.y,
                rotacao: 0, escala: 1
            };
            if (tipo === "rocha") {
                for (let i = 0; i < 15; i++) {
                    reacaoAnim.particulas.push({
                        x: alvo.x + alvo.w / 2, y: alvo.y + alvo.h / 2,
                        vx: (Math.random() - .5) * 260, vy: -50 - Math.random() * 230,
                        r: 3 + Math.random() * 7, vida: .55 + Math.random() * .4
                    });
                }
                som(115, .16, "triangle", .13);
                setTimeout(() => som(85, .12, "square", .08), 90);
            } else if (tipo === "latao") {
                som(420, .10, "triangle", .10);
                setTimeout(() => som(760, .13, "square", .08), 100);
            } else if (tipo === "ave") {
                som(660, .09, "triangle", .09);
                setTimeout(() => som(880, .12, "triangle", .07), 90);
            } else {
                som(180, .12, "square", .10);
                setTimeout(() => som(110, .14, "triangle", .08), 100);
            }
            objetos = objetos.filter(o => o !== obstaculo);
            estado = "reagindo";
            dino.morto = false;
            dino.noChao = true;
            dino.vy = 0;
            dino.abaixado = false;
            dino.w = 92; dino.h = 76; dino.y = chaoY - dino.h;
            teclaBaixoAtiva = false; botaoBaixoAtivo = false;
            controleBaixoAtivo = false; pressionadoBaixo = false;
            atualizarPainel();
            ultimoTempo = 0;
            return;
        }

        vidas = 0;
        atualizarPainel();
        estado = "morrendo";
        dino.morto = true;
        morteAnim = { tipo, tempo: 0, duracao: tipo === "ave" ? 1.45 : 1.05, x: dino.x, y: dino.y,
            rotacao: 0, ave: obstaculo && tipo === "ave" ? { ...obstaculo } : null, particulas: [], espinhos: Array.from({length: 13}, (_, i) => ({ x: 25 + Math.random()*55, y: 10 + Math.random()*55, a: Math.random()*Math.PI*2 })) };
        if (tipo === "latao") {
            somExplosao();
            for (let i=0;i<34;i++) morteAnim.particulas.push({ x:dino.x+48, y:dino.y+38, vx:(Math.random()-.5)*360, vy:(Math.random()-.7)*330, r:2+Math.random()*6, life:.45+Math.random()*.55, cor:["#ffcf45","#ff642e","#e92332","#777"][i%4] });
        } else if (tipo === "rocha") som(105, .22, "triangle", .12);
        else if (tipo === "ave") som(260, .22, "sawtooth", .08);
        else som(150, .22, "square", .09);
        stats.partidas++;
        stats.melhor = Math.max(stats.melhor, Math.floor(pontos));
        salvar();
        ultimoTempo = 0;
        raf = requestAnimationFrame(loop);
    }
    function somExplosao() {
        if (!somAtivo) return;
        iniciarAudio(); if (!audio || !ganhoGeral) return;
        const dur = .55, tamanho = Math.floor(audio.sampleRate * dur);
        const buffer = audio.createBuffer(1, tamanho, audio.sampleRate), dados = buffer.getChannelData(0);
        for (let i=0;i<tamanho;i++) dados[i] = (Math.random()*2-1) * (1-i/tamanho) * .9;
        const fonte = audio.createBufferSource(), filtro = audio.createBiquadFilter(), ganho = audio.createGain();
        filtro.type = "lowpass"; filtro.frequency.setValueAtTime(1300, audio.currentTime); filtro.frequency.exponentialRampToValueAtTime(90, audio.currentTime+dur);
        ganho.gain.setValueAtTime(.65, audio.currentTime); ganho.gain.exponentialRampToValueAtTime(.001, audio.currentTime+dur);
        fonte.buffer=buffer; fonte.connect(filtro); filtro.connect(ganho); ganho.connect(ganhoGeral); fonte.start();
    }
    function atualizarReacao(dt) {
        if (!reacaoAnim) return;
        const r = reacaoAnim;
        r.tempo += dt;
        const t = Math.min(1, r.tempo / r.duracao);

        if (r.tipo === "latao") {
            // O galão recebe o tapa e sai voando para longe.
            r.obstaculo.x = r.inicioX + 300 * t;
            r.obstaculo.y = r.inicioY - Math.sin(t * Math.PI) * 155 - 80 * t;
            r.rotacao = t * 7;
        } else if (r.tipo === "ave") {
            // O passarinho é puxado até a boca do Dino e desaparece.
            r.obstaculo.x = r.inicioX - 52 * t;
            r.obstaculo.y = r.inicioY + 34 * t;
            r.escala = Math.max(0, 1 - t * 1.15);
        } else if (r.tipo === "cacto") {
            // O cacto amassa contra o chão.
            r.escala = Math.max(.06, 1 - t * .94);
        } else if (r.tipo === "rocha") {
            r.particulas.forEach(p => {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += 480 * dt;
                p.vida -= dt;
            });
        }

        if (r.tempo >= r.duracao) {
            reacaoAnim = null;
            invulnerabilidade = 2.6;
            dino.y = chaoY - 76; dino.vy = 0;
            dino.w = 92; dino.h = 76; dino.noChao = true;
            dino.abaixado = false;
            objetos = objetos.filter(o => o.x > dino.x + 230);
            spawnEm = Math.max(spawnEm, 1.05);
            estado = "jogando";
            ultimoTempo = 0;
        }
    }

    function desenharReacao() {
        if (!reacaoAnim) return;
        const r = reacaoAnim;
        const t = Math.min(1, r.tempo / r.duracao);
        const o = r.obstaculo;

        if (r.tipo === "rocha") {
            // A pedra se parte em vários fragmentos.
            r.particulas.forEach(p => {
                if (p.vida <= 0) return;
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, p.vida * 1.8));
                ctx.fillStyle = "#778391";
                ctx.beginPath();
                ctx.moveTo(p.x, p.y - p.r);
                ctx.lineTo(p.x + p.r, p.y);
                ctx.lineTo(p.x, p.y + p.r);
                ctx.lineTo(p.x - p.r, p.y);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            });
            ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t);
            ctx.fillStyle = "#dce6ed"; ctx.font = "bold 25px Arial";
            ctx.fillText("CRASH!", dino.x + 28, dino.y - 10 - t * 24);
            ctx.restore();
        } else if (r.tipo === "latao") {
            // Galão girando para longe; traço mostra o tapa do Dino.
            ctx.save();
            ctx.strokeStyle = "rgba(255,230,150,.9)"; ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(dino.x + 91, dino.y + 39, 25 + t * 16, -.9, .65);
            ctx.stroke();
            ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
            ctx.rotate(r.rotacao);
            ctx.translate(-o.w / 2, -o.h / 2);
            desenharLatao({ ...o, x: 0, y: 0 });
            ctx.restore();
            ctx.save(); ctx.fillStyle = "#fff1a8"; ctx.font = "bold 22px Arial";
            ctx.fillText("POW!", dino.x + 75, dino.y - 5 - t * 18); ctx.restore();
        } else if (r.tipo === "ave") {
            // Bico aberto durante a mordida e passarinho entrando na boca.
            ctx.save();
            ctx.fillStyle = "#273d2e";
            ctx.beginPath();
            ctx.moveTo(dino.x + 88, dino.y + 25);
            ctx.lineTo(dino.x + 112, dino.y + 31 + Math.sin(t * Math.PI) * 13);
            ctx.lineTo(dino.x + 91, dino.y + 39);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "#fff4d8"; ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(dino.x + 94 + i * 5, dino.y + 31);
                ctx.lineTo(dino.x + 96 + i * 5, dino.y + 36);
                ctx.stroke();
            }
            ctx.restore();
            if (r.escala > .03) {
                ctx.save();
                ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
                ctx.scale(r.escala, r.escala);
                desenharAve({ ...o, x: -o.w / 2, y: -o.h / 2, anim: (o.anim || 0) + r.tempo * 18 });
                ctx.restore();
            }
            if (t > .45) {
                ctx.save(); ctx.fillStyle = "#fff4d8"; ctx.font = "bold 18px Arial";
                ctx.fillText("NHAC!", dino.x + 80, dino.y - 8); ctx.restore();
            }
        } else if (r.tipo === "cacto") {
            // O cacto fica achatado no chão.
            ctx.save();
            ctx.globalAlpha = Math.max(.15, 1 - t * .25);
            ctx.translate(o.x, chaoY - 7);
            ctx.scale(1 + t * .18, r.escala);
            ctx.fillStyle = "#287b45";
            ctx.strokeStyle = "#174f32"; ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(8, -o.h); ctx.lineTo(o.w - 8, -o.h);
            ctx.quadraticCurveTo(o.w, -o.h, o.w, -o.h + 8);
            ctx.lineTo(o.w, 0); ctx.lineTo(0, 0); ctx.lineTo(0, -o.h + 8);
            ctx.quadraticCurveTo(0, -o.h, 8, -o.h);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#7fc56a";
            ctx.fillRect(4, -7, Math.max(4, o.w - 8), 5);
            ctx.restore();
            ctx.save(); ctx.fillStyle = "#eaffd8"; ctx.font = "bold 19px Arial";
            ctx.fillText("SPLAT!", dino.x + 42, dino.y - 8 - t * 12); ctx.restore();
        }
    }

    function atualizarMorte(dt) {
        if (!morteAnim) return;
        morteAnim.tempo += dt;
        const m = morteAnim;
        if (m.tipo === "rocha") m.rotacao = Math.min(1.2, m.tempo * 2.8);
        if (m.tipo === "ave") { m.x += 210*dt; m.y -= 105*dt; if (m.ave) { m.ave.x = m.x + 22; m.ave.y = m.y - 4; m.ave.anim += dt * 22; } }
        m.particulas.forEach(p => { p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=520*dt; p.life-=dt; });
        if (m.tempo >= m.duracao) {
            estado = "fim"; morteAnim = null;
            mostrarMensagem("FIM DE JOGO", `Pontuação: ${Math.floor(pontos)}  |  Recorde: ${recorde}`, "JOGAR NOVAMENTE");
        }
    }
    function desenharMorte() {
        if (!morteAnim) return;
        const m=morteAnim, t=Math.min(1,m.tempo/m.duracao);
        if (m.tipo === "latao") {
            m.particulas.forEach(p=>{ if(p.life<=0)return; ctx.globalAlpha=Math.max(0,p.life); ctx.fillStyle=p.cor; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); }); ctx.globalAlpha=1;
            ctx.save(); ctx.globalAlpha=Math.max(0,1-t*1.5); ctx.fillStyle="#ff9c2e"; ctx.beginPath(); ctx.arc(dino.x+48,dino.y+38,18+t*65,0,Math.PI*2); ctx.fill(); ctx.restore();
        } else if (m.tipo === "cacto") {
            ctx.save(); ctx.strokeStyle="#eaffd8"; ctx.lineWidth=3; ctx.lineCap="round";
            m.espinhos.forEach(e=>{ const x=dino.x+e.x,y=dino.y+e.y; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.cos(e.a)*13,y+Math.sin(e.a)*13); ctx.stroke(); }); ctx.restore();
        } else if (m.tipo === "rocha") {
            ctx.save(); ctx.translate(dino.x+48,dino.y+65); ctx.rotate(m.rotacao); ctx.fillStyle="#7b8490"; ctx.font="bold 27px Arial"; ctx.fillText("✦",-8,-20); ctx.restore();
        } else if (m.tipo === "ave") {
            ctx.save(); ctx.fillStyle="rgba(255,255,255,.75)"; ctx.font="bold 18px Arial"; ctx.fillText("",0,0); ctx.restore();
        }
    }
    function pular() {
        if (estado === "inicio" || estado === "fim") { iniciarJogo(); return; }
        if (estado !== "jogando") return;
        if (dino.noChao) {
            dino.abaixado = false; dino.w = 92; dino.h = 76;
            dino.y = chaoY - dino.h; dino.vy = -735; dino.noChao = false;
            som(520, .075, "square", .045);
        }
    }
    // Cada dispositivo mantém seu próprio estado. Assim, o gamepad não cancela
    // uma tecla pressionada no teclado (o problema que impedia o agachamento).
    function atualizarAbaixado() {
        pressionadoBaixo = teclaBaixoAtiva || botaoBaixoAtivo || controleBaixoAtivo;
        if (estado !== "jogando" || !dino.noChao) return;
        dino.abaixado = pressionadoBaixo;
        dino.w = pressionadoBaixo ? 100 : 92;
        dino.h = pressionadoBaixo ? 48 : 76;
        dino.y = chaoY - dino.h;
    }

    function iniciarAbaixar(e) {
        if (e) e.preventDefault();
        botaoBaixoAtivo = true;
        if (estado === "inicio" || estado === "fim") iniciarJogo();
        atualizarAbaixado();
        if (btnAbaixar && e && btnAbaixar.setPointerCapture) {
            try { btnAbaixar.setPointerCapture(e.pointerId); } catch (_) {}
        }
    }
    function pararAbaixar(e) {
        if (e) e.preventDefault();
        botaoBaixoAtivo = false;
        atualizarAbaixado();
    }
    if (btnAbaixar) {
        btnAbaixar.addEventListener("pointerdown", iniciarAbaixar);
        btnAbaixar.addEventListener("pointerup", pararAbaixar);
        btnAbaixar.addEventListener("pointercancel", pararAbaixar);
        btnAbaixar.addEventListener("lostpointercapture", pararAbaixar);
        btnAbaixar.addEventListener("contextmenu", e => e.preventDefault());
    }

    btnIniciar.addEventListener("click", () => {
        if (estado === "pausado") pausar();
        else iniciarJogo();
    });

    canvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (estado === "pausado") return;
        pular();
    });
    canvas.addEventListener("contextmenu", e => e.preventDefault());

    // ESC em captura: funciona inclusive durante animações/transições do jogo,
    // antes que outros controles ou elementos da página consumam o evento.
    window.addEventListener("keydown", e => {
        const teclaEscape = e.key === "Escape" || e.key === "Esc" || e.code === "Escape" || e.keyCode === 27;
        if (!teclaEscape) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        cancelAnimationFrame(raf);
        raf = 0;
        estado = "inicio";
        faixaRecorde = null;
        morteAnim = null;
        teclaBaixoAtiva = false;
        botaoBaixoAtivo = false;
        controleBaixoAtivo = false;
        pressionadoBaixo = false;
        window.location.href = "index.html";
    }, true);

    document.addEventListener("keydown", e => {
        if (["Space", "ArrowUp", "ArrowDown"].includes(e.code) || e.key === "ArrowDown") e.preventDefault();
        if ((e.code === "ArrowLeft" || e.code === "ArrowRight") && (estado === "inicio" || estado === "fim")) {
            e.preventDefault();
            if (!e.repeat) navegarCores(e.code === "ArrowRight" ? 1 : -1);
            return;
        }
        if (e.code === "Enter" || e.keyCode === 13) {
            if (!e.repeat) {
                if (estado === "inicio" || estado === "fim") iniciarJogo();
                else if (estado === "pausado") pausar();
            }
            return;
        }
        if (e.code === "KeyP" && !e.repeat) { pausar(); return; }
        if (e.code === "ArrowDown" || e.key === "ArrowDown" || e.code === "KeyS") {
            teclaBaixoAtiva = true;
            atualizarAbaixado();
            return;
        }
        if ((e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") && !e.repeat) pular();
    });
    document.addEventListener("keyup", e => {
        if (e.code === "ArrowDown" || e.key === "ArrowDown" || e.code === "KeyS") {
            teclaBaixoAtiva = false;
            atualizarAbaixado();
        }
    });
    window.addEventListener("blur", () => { if (estado === "jogando") pausar(); });

    function lerControle() {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        let ok = false, baixo = false, direcao = 0;
        for (const pad of pads) {
            if (!pad || !pad.connected) continue;
            ok = ok || !!(pad.buttons[0] && pad.buttons[0].pressed);
            baixo = baixo || !!(pad.buttons[13] && pad.buttons[13].pressed) ||
                !!(pad.axes[1] > .55);
            const esquerda = !!(pad.buttons[14] && pad.buttons[14].pressed) || pad.axes[0] < -.6;
            const direita = !!(pad.buttons[15] && pad.buttons[15].pressed) || pad.axes[0] > .6;
            if (esquerda) direcao = -1;
            if (direita) direcao = 1;
        }
        if ((estado === "inicio" || estado === "fim") && direcao !== 0 && gamepadDirAnterior === 0) navegarCores(direcao);
        gamepadDirAnterior = direcao;
        if (ok && !gamepadOKAnterior) pular();
        gamepadOKAnterior = ok;
        controleBaixoAtivo = baixo;
        atualizarAbaixado();
    }

    function criarObstaculo() {
        const chance = Math.random();
        if (pontos > 180 && chance < .24) {
            const y = 235 + Math.random() * 7; // altura ajustada: permite passar por baixo ao abaixar
            const coresAve = [
                { corpo: "#e74c3c", asa: "#ff9b83", bico: "#ffd166" }, // vermelho
                { corpo: "#2878d0", asa: "#75c8ff", bico: "#ffbd59" }, // azul
                { corpo: "#2eaa70", asa: "#8be0a9", bico: "#f5c451" }, // verde
                { corpo: "#9b59b6", asa: "#d3a0ed", bico: "#ffd166" }, // roxo
                { corpo: "#e68a24", asa: "#ffc477", bico: "#ffe08a" }, // laranja
                { corpo: "#e45b9a", asa: "#ffadd1", bico: "#ffd166" }  // rosa
            ];
            const corAve = coresAve[Math.floor(Math.random() * coresAve.length)];
            objetos.push({ tipo: "ave", x: W + 25, y, w: 62, h: 34, anim: 0, cor: corAve, passou: false });
        } else {
            const tipoExtra = Math.random();
            if (tipoExtra < .20) {
                const tamanho = 42 + Math.random() * 15;
                objetos.push({ tipo: "rocha", x: W + 20, y: chaoY - tamanho, w: tamanho + 8, h: tamanho, passou: false });
            } else if (tipoExtra < .38) {
                objetos.push({ tipo: "latao", x: W + 20, y: chaoY - 66, w: 54, h: 66, passou: false });
            } else {
                const quantidade = Math.random() < .28 ? 2 : (Math.random() < .12 ? 3 : 1);
                const largura = quantidade * 23 + (quantidade - 1) * 7;
                const altura = Math.random() < .35 ? 58 : 43;
                objetos.push({ tipo: "cacto", x: W + 20, y: chaoY - altura, w: largura, h: altura, quantidade, passou: false });
            }
        }
    }

    function atualizar(dt) {
        tempoJogo += dt;
        distancia += velocidade * dt;
        pontos = Math.floor(distancia / 12);

        // Concede uma vida a cada 10.000 pontos alcançados nesta partida.
        while (pontos >= proximaVidaExtra) {
            vidas++;
            proximaVidaExtra += 10000;
            atualizarPainel();
            som(880, .16, "triangle", .10);
            setTimeout(() => som(1175, .18, "triangle", .08), 130);
        }
        if (invulnerabilidade > 0) invulnerabilidade = Math.max(0, invulnerabilidade - dt);

        velocidade = Math.min(760, 360 + pontos * 1.15);
        if (pontos >= proximoAmbiente) {
            ambiente = (ambiente + 1) % ambientes.length;
            climaAtual = climas[(climas.indexOf(climaAtual) + 1) % climas.length];
            climaTransicao = 1.8;
            proximoAmbiente += 650;
        }
        atualizarClima(dt);
        // Detecta o recorde da partida ANTES de depender do estado final/morte.
        // A faixa é disparada no próprio quadro em que a pontuação supera o recorde inicial.
        if (recordeDaPartida > 0 && pontos > recordeDaPartida && !faixaExibidaNestaPartida) {
            faixaExibidaNestaPartida = true;
            faixaRecorde = { x: W, largura: 430 };
            recorde = Math.max(recorde, pontos);
            localStorage.setItem(STORAGE.recorde, String(recorde));
            atualizarPainel();
            estado = "recorde";
            somNovoRecorde();
            return;
        }
        if (pontos > recorde) {
            recorde = pontos;
            localStorage.setItem(STORAGE.recorde, String(recorde));
        }
        verificarDesbloqueiosCores();
        dino.anim += dt * (dino.noChao ? velocidade * .035 : 7);
        if (!dino.noChao) {
            dino.vy += 1900 * dt;
            dino.y += dino.vy * dt;
            if (dino.y + dino.h >= chaoY) {
                dino.y = chaoY - dino.h; dino.vy = 0; dino.noChao = true;
                criarPoeira(dino.x + 22, chaoY - 3, 7);
                som(145, .035, "triangle", .018);
                atualizarAbaixado();
            }
        } else {
            atualizarAbaixado();
        }

        spawnEm -= dt;
        if (spawnEm <= 0) {
            criarObstaculo();
            const intervalo = Math.max(.78, 1.45 - (velocidade - 360) / 950);
            spawnEm = intervalo + Math.random() * .55;
        }

        for (let i = objetos.length - 1; i >= 0; i--) {
            const o = objetos[i];
            o.x -= velocidade * dt;
            o.anim += dt * 10;
            if (!o.passou && o.x + o.w < dino.x) {
                o.passou = true; obstaculosPassados++; stats.obstaculos++;
            }
            if (o.x + o.w < -20) objetos.splice(i, 1);
            if (invulnerabilidade <= 0 && colisao(dino, o)) { terminarJogo(o.tipo, o); break; }
        }
        nuvens.forEach(n => { n.x -= n.vel * dt; if (n.x < -150) n.x = W + 100; });
        arvores.forEach(t => { t.x -= velocidade * dt * t.parallax; if (t.x < -100) t.x = W + 80 + Math.random() * 260; });
        poeira.forEach((p, i) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; if (p.life <= 0) poeira.splice(i, 1); });
        particulas.forEach(p => { p.x -= p.vel * dt; p.y += Math.sin(tempoJogo * 2 + p.fase) * 4 * dt; if (p.x < -5) p.x = W + Math.random() * 50; });
        atualizarPainel();
    }

    function colisao(a, b) {
        const ax = a.x + (a.abaixado ? 8 : 7), ay = a.y + 7;
        const aw = a.w - 14, ah = a.h - 12;
        const bx = b.x + (b.tipo === "ave" ? 7 : 3), by = b.y + 4;
        const bw = b.w - (b.tipo === "ave" ? 14 : 6), bh = b.h - 7;
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    function inicializarClima() {
        gotasChuva = Array.from({ length: 95 }, () => ({
            x: Math.random() * W, y: Math.random() * H,
            velocidade: 430 + Math.random() * 330, tamanho: 8 + Math.random() * 9
        }));
        flocosNeve = Array.from({ length: 48 }, () => ({
            x: Math.random() * W, y: Math.random() * H,
            velocidade: 24 + Math.random() * 48, tamanho: 1.5 + Math.random() * 3,
            fase: Math.random() * Math.PI * 2, oscilacao: 12 + Math.random() * 22
        }));
    }

    function atualizarClima(dt) {
        tempoClima += dt;
        if (climaTransicao > 0) climaTransicao = Math.max(0, climaTransicao - dt);
        if (climaAtual === "chuva" || climaAtual === "tempestade") {
            gotasChuva.forEach(g => {
                g.x -= 95 * dt; g.y += g.velocidade * dt;
                if (g.y > H + 15) { g.y = -15; g.x = Math.random() * (W + 80); }
                if (g.x < -15) g.x = W + 10;
            });
        }
        if (climaAtual === "neve") {
            flocosNeve.forEach(f => {
                f.y += f.velocidade * dt;
                f.x += Math.sin(tempoClima * 1.8 + f.fase) * f.oscilacao * dt;
                if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
                if (f.x < -5) f.x = W + 5;
                if (f.x > W + 5) f.x = -5;
            });
        }
        if (climaAtual === "tempestade") {
            tempoRelampago -= dt;
            if (tempoRelampago <= 0) {
                relampago = .22;
                tempoRelampago = 5 + Math.random() * 7;
                const inicioX = 120 + Math.random() * (W - 240);
                let x = inicioX, y = 0;
                caminhoRelampago = [{ x, y }];
                while (y < chaoY - 35) {
                    x += (Math.random() - .5) * 48;
                    y += 22 + Math.random() * 28;
                    caminhoRelampago.push({ x, y });
                }
            }
        }
        if (relampago > 0) relampago = Math.max(0, relampago - dt);
    }

    function desenharClima() {
        ctx.save();
        if (climaAtual === "chuva" || climaAtual === "tempestade") {
            if (climaAtual === "tempestade") {
                ctx.fillStyle = "rgba(13, 22, 43, .25)";
                ctx.fillRect(0, 0, W, H);
            }
            ctx.strokeStyle = climaAtual === "tempestade" ? "rgba(205,225,255,.72)" : "rgba(225,245,255,.62)";
            ctx.lineWidth = climaAtual === "tempestade" ? 1.8 : 1.25;
            ctx.beginPath();
            gotasChuva.forEach(g => { ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - 4, g.y + g.tamanho); });
            ctx.stroke();
        } else if (climaAtual === "neve") {
            ctx.fillStyle = "rgba(255,255,255,.88)";
            flocosNeve.forEach(f => { ctx.beginPath(); ctx.arc(f.x, f.y, f.tamanho, 0, Math.PI * 2); ctx.fill(); });
        }
        if (climaAtual === "tempestade" && relampago > 0) {
            ctx.fillStyle = `rgba(225,238,255,${Math.min(.62, relampago * 2.8)})`;
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = "rgba(255,255,255,.98)";
            ctx.lineWidth = 4;
            ctx.shadowColor = "#dceaff"; ctx.shadowBlur = 16;
            ctx.beginPath();
            caminhoRelampago.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
        if (climaTransicao > 0) {
            ctx.fillStyle = `rgba(255,255,255,${(1.8 - climaTransicao) * .055})`;
            ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
    }

    function desenharCeu() {
        const a = ambientes[ambiente];
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, a.top); g.addColorStop(1, a.bottom);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        if (ambiente === 2) {
            ctx.fillStyle = "rgba(255,255,255,.8)";
            estrelas.forEach(s => { ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); });
        }
        ctx.save();
        ctx.globalAlpha = .16; ctx.fillStyle = a.sol; ctx.beginPath(); ctx.arc(755, 83, 62, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = a.sol; ctx.beginPath(); ctx.arc(755, 83, 34, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save(); ctx.globalAlpha = .75; ctx.fillStyle = a.montanha;
        ctx.beginPath(); ctx.moveTo(0, 280);
        for (let x = 0; x <= W + 100; x += 100) ctx.lineTo(x, 180 + Math.sin(x * .012) * 42);
        ctx.lineTo(W, chaoY); ctx.lineTo(0, chaoY); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = .9; ctx.fillStyle = a.montanha2;
        ctx.beginPath(); ctx.moveTo(0, 305);
        for (let x = 0; x <= W + 80; x += 80) ctx.lineTo(x, 245 + Math.sin(x * .017 + 1) * 28);
        ctx.lineTo(W, chaoY); ctx.lineTo(0, chaoY); ctx.closePath(); ctx.fill();
        ctx.restore();
        nuvens.forEach(n => desenharNuvem(n.x, n.y, n.s));
        desenharArvoresDistantes();
    }
    function desenharNuvem(x, y, s) {
        ctx.save(); ctx.globalAlpha = ambiente === 2 ? .35 : .7; ctx.fillStyle = ambiente === 2 ? "#c7d5e8" : "#fff";
        ctx.beginPath(); ctx.arc(x, y, 19*s, 0, Math.PI*2); ctx.arc(x+23*s, y-10*s, 24*s, 0, Math.PI*2);
        ctx.arc(x+49*s, y, 18*s, 0, Math.PI*2); ctx.fill(); ctx.restore();
    }
    function desenharArvoresDistantes() {
        arvores.forEach(t => {
            ctx.save(); ctx.globalAlpha = t.alpha;
            ctx.fillStyle = t.cor;
            ctx.fillRect(t.x + t.w * .43, t.y + t.h * .48, t.w * .14, t.h * .52);
            ctx.beginPath();
            ctx.arc(t.x + t.w * .5, t.y + t.h * .32, t.w * .43, 0, Math.PI * 2);
            ctx.arc(t.x + t.w * .25, t.y + t.h * .48, t.w * .28, 0, Math.PI * 2);
            ctx.arc(t.x + t.w * .75, t.y + t.h * .48, t.w * .28, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }
    function desenharArbustos() {
        const a = ambientes[ambiente];
        const offset = (distancia * .72) % 170;
        for (let x = -offset; x < W + 100; x += 170) {
            ctx.fillStyle = ambiente === 2 ? "#344d4a" : "#477e4e";
            ctx.beginPath();
            ctx.arc(x + 25, chaoY - 8, 13, Math.PI, 0);
            ctx.arc(x + 43, chaoY - 8, 17, Math.PI, 0);
            ctx.arc(x + 62, chaoY - 8, 11, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = a.grama;
            ctx.fillRect(x + 20, chaoY - 5, 47, 4);
        }
    }
    function criarPoeira(x, y, quantidade) {
        for (let i = 0; i < quantidade; i++) {
            poeira.push({ x, y, vx: -35 - Math.random() * 100, vy: -25 - Math.random() * 95,
                life: .22 + Math.random() * .28, max: .5, r: 1.5 + Math.random() * 3 });
        }
    }
    function desenharPoeira() {
        poeira.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life / p.max) * .65;
            ctx.fillStyle = ambiente === 2 ? "#d7e1eb" : "#fff2d5";
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;
    }
    function desenharChao() {
        const a = ambientes[ambiente];
        ctx.fillStyle = a.chao; ctx.fillRect(0, chaoY, W, H-chaoY);
        ctx.fillStyle = a.grama; ctx.fillRect(0, chaoY, W, 8);
        ctx.fillStyle = "rgba(65,75,53,.35)";
        const offset = (distancia * 1.1) % 80;
        for (let x = -offset; x < W; x += 80) {
            ctx.fillRect(x, chaoY + 25, 24, 3);
            ctx.fillRect(x + 42, chaoY + 43, 12, 2);
        }
        ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, chaoY + 1); ctx.lineTo(W, chaoY + 1); ctx.stroke();
        desenharArbustos();
    }
    function desenharCacto(o) {
        ctx.save(); ctx.translate(o.x, o.y);
        const n = o.quantidade || 1;
        for (let i = 0; i < n; i++) {
            const x = i * 29;
            // Contorno escuro e corpo verde vivo para destacar em qualquer cenário.
            ctx.lineJoin = "round";
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = "#173d27";
            ctx.fillStyle = "#42b957";
            ctx.fillRect(x + 7, 0, 13, o.h);
            ctx.strokeRect(x + 7, 0, 13, o.h);
            // Braços do cacto
            ctx.fillRect(x, o.h * .30, 9, o.h * .20);
            ctx.strokeRect(x, o.h * .30, 9, o.h * .20);
            ctx.fillRect(x + 18, o.h * .43, 9, o.h * .20);
            ctx.strokeRect(x + 18, o.h * .43, 9, o.h * .20);
            // Faixa de luz e pequenos espinhos claros
            ctx.fillStyle = "#9af078";
            ctx.fillRect(x + 10, 5, 3, Math.max(12, o.h - 10));
            ctx.fillRect(x + 2, o.h * .34, 2, o.h * .12);
            ctx.fillRect(x + 21, o.h * .47, 2, o.h * .12);
            ctx.fillStyle = "#e5ffd2";
            for (let sy = 10; sy < o.h - 5; sy += 13) {
                ctx.fillRect(x + 5, sy, 2, 3);
                ctx.fillRect(x + 19, sy + 5, 2, 3);
            }
        }
        ctx.restore();
    }
    function desenharRocha(o) {
        ctx.save(); ctx.translate(o.x, o.y);
        ctx.fillStyle = "#777f89"; ctx.strokeStyle = "#4b535d"; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(2, o.h - 2); ctx.lineTo(7, o.h * .48); ctx.lineTo(o.w * .28, o.h * .12);
        ctx.lineTo(o.w * .62, 2); ctx.lineTo(o.w - 3, o.h * .42); ctx.lineTo(o.w - 1, o.h - 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.22)";
        ctx.beginPath(); ctx.moveTo(o.w * .28, o.h * .2); ctx.lineTo(o.w * .61, 5); ctx.lineTo(o.w * .49, o.h * .48); ctx.closePath(); ctx.fill();
        ctx.restore();
    }
    function desenharLatao(o) {
        ctx.save(); ctx.translate(o.x, o.y);
        const w = o.w, h = o.h;
        // Tambor vermelho de combustível, inspirado na referência enviada.
        const corpo = ctx.createLinearGradient(0, 0, w, 0);
        corpo.addColorStop(0, "#790b12");
        corpo.addColorStop(.18, "#d51b27");
        corpo.addColorStop(.48, "#ff2635");
        corpo.addColorStop(.78, "#c91520");
        corpo.addColorStop(1, "#65070d");
        ctx.fillStyle = corpo;
        ctx.strokeStyle = "#280509";
        ctx.lineWidth = 3;
        ctx.fillRect(4, 7, w - 8, h - 14);
        ctx.strokeRect(4, 7, w - 8, h - 14);
        // Tampa superior e abertura
        ctx.fillStyle = "#f51c2b";
        ctx.beginPath(); ctx.ellipse(w/2, 8, (w-7)/2, 8, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#69070e";
        ctx.beginPath(); ctx.ellipse(w*.76, 8, 5, 2.7, 0, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = "#3b0509"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(w*.76, 8, 5, 2.7, 0, 0, Math.PI*2); ctx.stroke();
        // Reflexo lateral
        ctx.fillStyle = "rgba(255,155,165,.48)";
        ctx.fillRect(12, 16, 4, h - 32);
        // Aros metálicos
        ctx.strokeStyle = "#650810"; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(3, h*.34); ctx.quadraticCurveTo(w/2, h*.41, w-3, h*.34); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3, h*.72); ctx.quadraticCurveTo(w/2, h*.79, w-3, h*.72); ctx.stroke();
        ctx.strokeStyle = "#ff5360"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(3, h*.32); ctx.quadraticCurveTo(w/2, h*.39, w-3, h*.32); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3, h*.70); ctx.quadraticCurveTo(w/2, h*.77, w-3, h*.70); ctx.stroke();
        // Símbolo de perigo simplificado
        ctx.fillStyle = "#fff4e8"; ctx.strokeStyle = "#e51a27"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(w*.55, h*.48); ctx.lineTo(w*.88, h*.48); ctx.lineTo(w*.72, h*.68); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#e51a27";
        ctx.beginPath(); ctx.moveTo(w*.72, h*.52); ctx.lineTo(w*.68, h*.59); ctx.lineTo(w*.72, h*.57); ctx.lineTo(w*.75, h*.63); ctx.lineTo(w*.79, h*.55); ctx.lineTo(w*.75, h*.57); ctx.closePath(); ctx.fill();
        // Base arredondada
        ctx.strokeStyle = "#ed1727"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(w/2, h-6, (w-7)/2, 5, 0, 0, Math.PI); ctx.stroke();
        ctx.restore();
    }
    function desenharAve(o) {
        ctx.save(); ctx.translate(o.x, o.y);
        const asa = Math.sin(o.anim) * 9;
        const cores = o.cor || { corpo: "#48566b", asa: "#718096", bico: "#e2a45d" };
        // Corpo e asas recebem uma combinação de tons para diferenciar cada ave.
        ctx.fillStyle = cores.corpo;
        ctx.beginPath(); ctx.ellipse(31, 18, 25, 11, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = cores.asa;
        ctx.beginPath(); ctx.moveTo(26, 17); ctx.lineTo(8, 1 + asa); ctx.lineTo(20, 23); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(37, 17); ctx.lineTo(53, 1 - asa); ctx.lineTo(47, 24); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cores.bico; ctx.beginPath(); ctx.moveTo(52, 17); ctx.lineTo(63, 21); ctx.lineTo(52, 24); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(48, 13, 3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(49, 13, 1.5, 0, Math.PI*2); ctx.fill();
        ctx.restore();
    }
    function misturarCor(hex1, hex2, proporcao) {
        const a = hex1.match(/[0-9a-f]{2}/gi).map(v => parseInt(v, 16));
        const b = hex2.match(/[0-9a-f]{2}/gi).map(v => parseInt(v, 16));
        return "#" + a.map((v, i) => Math.round(v * (1 - proporcao) + b[i] * proporcao).toString(16).padStart(2, "0")).join("");
    }

    // T-Rex em perfil lateral, com passada alternada inspirada na referência.
    function desenharDino() {
        ctx.save();
        if (invulnerabilidade > 0 && Math.floor(invulnerabilidade * 10) % 2 === 0) ctx.globalAlpha = .32;
        const agachado = dino.abaixado && dino.noChao;
        const correndo = dino.noChao && !agachado && estado === "jogando";
        const fase = dino.anim;
        const balanco = correndo ? Math.sin(fase) : 0;
        const sobeDesce = correndo ? Math.abs(Math.sin(fase * 2)) * 1.5 : 0;
        const deslocaMorte = morteAnim && morteAnim.tipo === "ave" ? { x: (morteAnim.x-dino.x), y: (morteAnim.y-dino.y) } : {x:0,y:0};
        ctx.translate(dino.x + deslocaMorte.x, dino.y + sobeDesce + deslocaMorte.y);
        if (morteAnim && morteAnim.tipo === "rocha") {
            ctx.translate(46, 38); ctx.rotate(Math.min(1.05, morteAnim.tempo * 2.4)); ctx.translate(-46, -38);
        }

        const pele = obterPaletaAtual();
        const cor = ambiente === 2 ? misturarCor(pele.cor, "#a9c5c8", .35) : pele.cor;
        const sombra = ambiente === 2 ? misturarCor(pele.sombra, "#789b83", .25) : pele.sombra;
        const barriga = ambiente === 2 ? "#d0d8b5" : "#b4c987";
        const escama = ambiente === 2 ? misturarCor(pele.escama, "#8eae91", .25) : pele.escama;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";

        if (!agachado) {
            // Cauda longa, alinhada ao corpo e com leve balanço contrário à passada.
            ctx.fillStyle = sombra;
            ctx.beginPath();
            ctx.moveTo(38, 43); ctx.quadraticCurveTo(19, 41 - balanco * 1.2, 1, 26 - balanco * 1.5);
            ctx.quadraticCurveTo(19, 32, 43, 34); ctx.closePath(); ctx.fill();
            ctx.fillStyle = cor;
            ctx.beginPath();
            ctx.moveTo(37, 42); ctx.quadraticCurveTo(18, 38 - balanco, 4, 27 - balanco);
            ctx.quadraticCurveTo(23, 34, 44, 35); ctx.closePath(); ctx.fill();

            // Pernas em perfil: coxas e canelas flexionam para frente e para trás.
            // A perna distante é mais escura; ambas avançam no mesmo plano, sem abrir para os lados.
            function desenharPerna(fasePerna, distante) {
                const passada = Math.sin(fasePerna);
                const flexao = Math.max(0, Math.cos(fasePerna));
                const quadrilX = distante ? 62 : 53;
                const quadrilY = 52;
                const joelhoX = quadrilX + passada * 10;
                const joelhoY = 65 - flexao * 2;
                const peX = joelhoX + passada * 7 + 2;
                const peY = 72 - Math.max(0, -passada) * 3;
                const tom = distante ? sombra : cor;
                ctx.strokeStyle = distante ? "#244f39" : sombra;
                ctx.lineWidth = 14;
                ctx.beginPath();
                ctx.moveTo(quadrilX, quadrilY);
                ctx.lineTo(joelhoX, joelhoY);
                ctx.lineTo(peX, peY);
                ctx.stroke();
                ctx.strokeStyle = tom;
                ctx.lineWidth = 9;
                ctx.beginPath();
                ctx.moveTo(quadrilX, quadrilY);
                ctx.lineTo(joelhoX, joelhoY);
                ctx.lineTo(peX, peY);
                ctx.stroke();
                // Pé largo apontando para a frente, com pequenas garras.
                ctx.strokeStyle = distante ? "#315d43" : sombra;
                ctx.lineWidth = 6;
                ctx.beginPath();
                ctx.moveTo(peX - 1, peY);
                ctx.lineTo(peX + 9, peY + .5);
                ctx.stroke();
                ctx.strokeStyle = "#d7d9b5";
                ctx.lineWidth = 1.8;
                for (let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    ctx.moveTo(peX + 6 + i * 2, peY);
                    ctx.lineTo(peX + 9 + i * 2, peY + 1.5);
                    ctx.stroke();
                }
            }
            if (correndo) {
                desenharPerna(fase + Math.PI, true);
                desenharPerna(fase, false);
            } else {
                desenharPerna(0, true);
                desenharPerna(0, false);
            }

            // Tronco robusto e horizontal, cobrindo a junção das pernas.
            ctx.fillStyle = cor;
            ctx.beginPath(); ctx.ellipse(58, 42, 30, 20, -.06, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = barriga;
            ctx.beginPath(); ctx.ellipse(64, 53, 19, 7, .05, 0, Math.PI * 2); ctx.fill();

            // Pescoço inclinado e cabeça grande de T-Rex.
            ctx.fillStyle = cor;
            ctx.beginPath(); ctx.moveTo(69, 39); ctx.lineTo(75, 17); ctx.quadraticCurveTo(81, 8, 91, 15);
            ctx.lineTo(88, 39); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.ellipse(82, 18, 17, 14, -.12, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(83, 14); ctx.quadraticCurveTo(99, 10, 104, 20);
            ctx.quadraticCurveTo(103, 29, 87, 28); ctx.lineTo(78, 23); ctx.closePath(); ctx.fill();
            ctx.fillStyle = sombra;
            ctx.beginPath(); ctx.moveTo(82, 25); ctx.quadraticCurveTo(95, 31, 103, 25);
            ctx.lineTo(99, 31); ctx.quadraticCurveTo(87, 34, 80, 28); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#fff4d8";
            for (let i = 0; i < 4; i++) {
                const tx = 87 + i * 3.5;
                ctx.beginPath(); ctx.moveTo(tx, 25); ctx.lineTo(tx + 2, 25); ctx.lineTo(tx + 1, 29); ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = "#fff3d5"; ctx.beginPath(); ctx.arc(85, 14, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#17251d"; ctx.beginPath(); ctx.arc(87, 14, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = sombra; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(80, 8); ctx.lineTo(89, 7); ctx.stroke();
            ctx.fillStyle = sombra; ctx.beginPath(); ctx.arc(99, 19, 1.5, 0, Math.PI * 2); ctx.fill();

            // Braços pequenos característicos do T-Rex.
            ctx.strokeStyle = sombra; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(73, 37); ctx.lineTo(81, 42); ctx.lineTo(78, 47); ctx.stroke();
            ctx.strokeStyle = cor; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(73, 36); ctx.lineTo(80, 41); ctx.lineTo(78, 45); ctx.stroke();
            ctx.strokeStyle = barriga; ctx.lineWidth = 1.7;
            ctx.beginPath(); ctx.moveTo(78, 45); ctx.lineTo(82, 46); ctx.moveTo(78, 45); ctx.lineTo(80, 48); ctx.stroke();

            // Pequenas escamas no dorso.
            ctx.fillStyle = escama;
            for (let i = 0; i < 4; i++) {
                ctx.beginPath(); ctx.arc(43 + i * 8, 25 - (i % 2) * 2, 2.2, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            // Postura baixa para passar sob os pterodáctilos.
            ctx.fillStyle = sombra;
            ctx.beginPath(); ctx.moveTo(47, 31); ctx.lineTo(3, 23); ctx.lineTo(22, 34); ctx.lineTo(52, 39); ctx.closePath(); ctx.fill();
            ctx.fillStyle = cor;
            ctx.beginPath(); ctx.ellipse(51, 30, 35, 15, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = barriga;
            ctx.beginPath(); ctx.ellipse(56, 39, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = sombra; ctx.lineWidth = 10;
            ctx.beginPath(); ctx.moveTo(43, 37); ctx.lineTo(38, 45); ctx.lineTo(25, 45); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(66, 37); ctx.lineTo(70, 45); ctx.lineTo(83, 45); ctx.stroke();
            ctx.strokeStyle = cor; ctx.lineWidth = 7;
            ctx.beginPath(); ctx.moveTo(43, 36); ctx.lineTo(38, 43); ctx.lineTo(26, 43); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(66, 36); ctx.lineTo(70, 43); ctx.lineTo(82, 43); ctx.stroke();
            ctx.fillStyle = cor;
            ctx.beginPath(); ctx.moveTo(69, 29); ctx.lineTo(77, 13); ctx.lineTo(91, 14); ctx.lineTo(91, 34); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.ellipse(84, 17, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(87, 16); ctx.quadraticCurveTo(103, 13, 105, 21);
            ctx.quadraticCurveTo(102, 28, 87, 26); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#fff4d8";
            for (let i = 0; i < 3; i++) {
                ctx.beginPath(); ctx.moveTo(91 + i * 3, 24); ctx.lineTo(93 + i * 3, 24); ctx.lineTo(92 + i * 3, 27); ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = "#fff3d5"; ctx.beginPath(); ctx.arc(85, 13, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#17251d"; ctx.beginPath(); ctx.arc(87, 13, 2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = sombra; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(73, 34); ctx.lineTo(81, 39); ctx.stroke();
        }
        ctx.restore();
    }
    function desenharObjetos() {
        objetos.forEach(o => {
            if (o.tipo === "ave") desenharAve(o);
            else if (o.tipo === "rocha") desenharRocha(o);
            else if (o.tipo === "latao") desenharLatao(o);
            else desenharCacto(o);
        });
    }
    function desenharHudCanvas() {
        ctx.save(); ctx.fillStyle = "rgba(15,28,43,.55)"; ctx.fillRect(W-180, 18, 155, 34);
        ctx.fillStyle = "#fff"; ctx.font = "bold 17px Arial"; ctx.textAlign = "right";
        ctx.fillText(String(Math.floor(pontos)).padStart(5, "0"), W-42, 41);
        ctx.restore();
    }
    function somNovoRecorde() {
        if (!somAtivo) return;
        [523, 659, 784, 1047, 1318].forEach((freq, i) => {
            setTimeout(() => { if (somAtivo) som(freq, .18, "square", .10); }, i * 130);
        });
    }

    function desenharFaixaRecorde(dt) {
        if (!faixaRecorde) return;
        // Movimento suave e independente da taxa de quadros: atravessa em cerca de 7 s.
        faixaRecorde.x -= 190 * (dt || 1 / 60);
        const largura = faixaRecorde.largura;
        const y = (H - 105) / 2;
        ctx.save();
        ctx.fillStyle = "rgba(255, 193, 7, 0.96)";
        ctx.fillRect(faixaRecorde.x, y, largura, 105);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.strokeRect(faixaRecorde.x, y, largura, 105);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#202020";
        ctx.font = "bold 25px Arial";
        ctx.fillText("NOVO RECORDE!", faixaRecorde.x + largura / 2, y + 40);
        ctx.font = "bold 17px Arial";
        ctx.fillText("PARABÉNS!", faixaRecorde.x + largura / 2, y + 75);
        ctx.restore();
        if (faixaRecorde.x + largura < 0) {
            faixaRecorde = null;
            estado = "jogando";
            ultimoTempo = 0;
        }
    }
    function desenhar() {
        desenharCeu(); desenharChao(); desenharObjetos(); desenharPoeira(); desenharDino(); if (morteAnim && morteAnim.tipo === "ave" && morteAnim.ave) desenharAve(morteAnim.ave); desenharMorte(); desenharReacao();
        desenharClima();
        if (estado === "jogando" || estado === "morrendo") desenharHudCanvas();
    }
    function loop(tempo) {
        if (estado !== "jogando" && estado !== "morrendo" && estado !== "reagindo" && estado !== "recorde") return;
        if (estado === "jogando") lerControle();
        if (!ultimoTempo) ultimoTempo = tempo;
        const dt = Math.min((tempo - ultimoTempo) / 1000, .032);
        ultimoTempo = tempo;
        if (estado === "jogando") atualizar(dt);
        else if (estado === "morrendo") atualizarMorte(dt);
        else if (estado === "reagindo") atualizarReacao(dt);
        desenhar();
        if (faixaRecorde) desenharFaixaRecorde(dt);
        if (estado === "jogando" || estado === "morrendo" || estado === "reagindo" || estado === "recorde" || faixaRecorde) raf = requestAnimationFrame(loop);
        else desenhar();
    }

    function inicializarDecoracao() {
        nuvens = [
            {x:120,y:80,s:.9,vel:18},{x:390,y:130,s:.65,vel:13},
            {x:680,y:70,s:1.1,vel:22},{x:920,y:155,s:.75,vel:16}
        ];
        estrelas = Array.from({length:55}, () => ({x:Math.random()*W,y:Math.random()*190,r:.7+Math.random()*1.5}));
        particulas = Array.from({length:30}, () => ({x:Math.random()*W,y:Math.random()*H,vel:10+Math.random()*15,fase:Math.random()*6}));
        arvores = Array.from({length:13}, (_, i) => ({
            x: i * 95 + Math.random() * 55, y: 190 + Math.random() * 62,
            w: 45 + Math.random() * 45, h: 75 + Math.random() * 60,
            parallax: .12 + Math.random() * .13, alpha: .22 + Math.random() * .2,
            cor: ["#315e58", "#477968", "#668b70"][i % 3]
        }));
    }
    inicializarDecoracao();
    atualizarSeletorCores();
    desenhar();

    // Controles direcionais do gamepad também são lidos no loop para resposta imediata.
    // A navegação de saída mantém o caminho index.html usado pelo portal.
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && estado === "jogando") pausar();
    });
})();
