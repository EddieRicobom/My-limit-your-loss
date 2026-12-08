# My Limit, Your Loss

RPG de arena em pixel art para navegador. Jogue contra um bot ou dispute um duelo local, passando a tela entre dois jogadores.

## Como funciona

Cada jogador escolhe três escolas e compra cinco magias e seis condições por rodada de um baralho de 12 pactos. As cartas saem de montes individuais embaralhados e o descarte volta ao monte ao esgotar. O bot segue a mesma compra.

Abra uma magia da mão para escolher paleta, foco e condições. Cada carta pode valer só para o lançamento ou virar um voto que dura até o fim do duelo e contribui em dobro para o bônus. Os votos entram em vigor quando as escolhas secretas são reveladas. Uma rodada pode ser passada por 4 PV. Um novo duelo limpa os votos e os montes.

Cara ou silêncio lança uma moeda 3D na arena. Cara libera a magia e coroa cancela o lançamento. Quando os dois magos assumem o pacto, as moedas giram juntas. Em Controles, a moeda de treino permite experimentar o efeito. Tudo ou nada cobra metade da vida restante ao errar. Disciplina do projétil exige uma carta de projétil. Punho solitário substitui a magia por um soco de poder base 32. As duas disciplinas são incompatíveis.

Os dois magos iniciam a conjuração juntos. Concentração quebradiça aumenta o preparo de 0,4 s para 1,55 s e um acerto nesse intervalo interrompe o lançamento. Briga comprada só fere o rival após vencer um choque. Canhão de vidro se estilhaça no primeiro choque. Ruptura do vínculo cobra 6 PV de quem lançou a magia a cada choque.

## Tática da rodada

As posições são secretas até a revelação. Avançar aproxima o mago em até 30 px e aumenta em 20% o dano recebido por acerto. Recuar abre até 30 px de distância e soma 0,35 s à conjuração. Firmar preserva a posição e o tempo normal. Nos selos você pode mirar a posição atual do rival ou antecipar o avanço ou recuo, as ondas acertam quando sua frente toca o alvo e os projéteis percorrem a trajetória escolhida. O traçado dourado estima a jogada caso o rival fique onde está.

Mestre mandou exige imitar a posição secreta do rival. Não sou papagaio exige variar a escola após lançar. Batata quente põe um pavio na sua mão: um acerto entrega a batata ao rival e quem a segura ao fim da rodada perde 10 PV. Os pactos fortalecem a magia e um voto amplia o bônus pelo restante do duelo. Pagar vida por um pacto, ter o lançamento cancelado por uma condição ou sofrer interrupção rende até 1 ímpeto por rodada sobrevivida. Cada mago guarda até 2 e pode gastar 1 por rodada para ganhar 8 de poder antes da revelação.

A partir da rodada 7, o eclipse cobra 2 PV de ambos ao fim da rodada e aumenta a cobrança em 2 por rodada até 12 PV. O histórico mostra o dano causado e os PV restantes de cada mago, inclusive nos empates.

## Executar

Na raiz do repositório, execute `python -m http.server 8000` e abra http://localhost:8000. Os módulos e imagens usam caminhos relativos, inclusive no subdiretório de um site do GitHub Pages.

Execute `node --test tests/*.test.mjs` com Node 22.7+ para verificar as colisões, os pactos, os empates e o catálogo.

## Arte e efeitos

- [PixelFX, de Patch](https://github.com/patch-gg/pixelfx), revisão `5294518ce7c72e48b6100a744596e0acf57f2826`. O jogo carrega cada efeito sob demanda. Licença MIT e créditos dos colaboradores em `vendor/pixelfx/LICENSE` e `vendor/pixelfx/NOTICE.md`.
- **Dark Ages UI** de [Hypnobius](https://hypnobius.itch.io/). Molduras, pergaminhos, placas, botões, joias e barras de vida recortados do atlas do pack para a arena e o grimório.
- **Mage Evolution Pixel Art Player** de ThePixelGame. As animações dos dois magos foram integradas ao atlas do jogo. A arte desses dois pacotes mantém os termos dos respectivos autores.
