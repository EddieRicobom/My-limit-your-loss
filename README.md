# My Limit, Your Loss

RPG de arena em pixel art para navegador. Jogue contra um bot ou dispute um duelo local, passando a tela entre dois jogadores.

## Como funciona

1. Escolha o mago e pesquise entre 244 magias de 21 escolas. Abra uma carta para testar a animação, escolher a paleta e definir um pacto.
2. Cada limite adiciona poder, raio e alcance. O atributo escolhido como foco recebe o maior bônus. Magia lenta, alcance selado, preço de sangue e exaustão alteram as regras da batalha. O editor mostra os valores finais.
3. Escolha uma trajetória direta ou em arco. No PvP, confirme e passe a tela. A segunda pessoa escolhe em segredo.
4. As magias partem no mesmo passo da simulação. Se colidirem, uma diferença de poder de até 10% anula ambas. Caso contrário, a vencedora segue com a diferença de poder. Trajetórias diferentes podem causar dois acertos na mesma rodada. Ondas e selos têm impacto em área quando atingem o alcance máximo.
5. Prepare outra magia no turno seguinte até um mago chegar a zero de vida. Um nocaute duplo termina em empate.

As configurações de cada jogador ficam salvas no navegador. O combate roda inteiramente no cliente.

## Executar

Na raiz do repositório, execute `python -m http.server 8000` e abra http://localhost:8000. Os módulos e imagens usam caminhos relativos, inclusive no subdiretório de um site do GitHub Pages.

Execute `node --test tests/duel.test.mjs` com Node 22.7+ para verificar as colisões, os pactos, os empates e o catálogo.

## Arte e efeitos

- [PixelFX, de Patch](https://github.com/patch-gg/pixelfx), revisão `5294518ce7c72e48b6100a744596e0acf57f2826`. O jogo carrega cada efeito sob demanda. Licença MIT e créditos dos colaboradores em `vendor/pixelfx/LICENSE` e `vendor/pixelfx/NOTICE.md`.
- **Dark Ages UI** de [Hypnobius](https://hypnobius.itch.io/). Ornamentos integrados à interface.
- **Mage Evolution Pixel Art Player** de ThePixelGame. As animações dos dois magos foram integradas ao atlas do jogo. A arte desses dois pacotes mantém os termos dos respectivos autores.
