// BUSCA DE JOGOS

const campoBusca = document.getElementById("buscarJogo");
const cardsJogos = document.querySelectorAll(".card-jogo");
const mensagemBusca = document.getElementById("mensagemBusca");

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

});
