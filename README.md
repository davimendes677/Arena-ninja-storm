# Arena Ninja Storm

Projeto fan-made de luta 3D para navegador, construído com Three.js. A direção de jogo toma como referência a apresentação de batalhas da série Ultimate Ninja STORM, sem copiar arquivos proprietários.

## Estado real desta versão

- Cena 3D com arena, iluminação, sombras, atmosfera e câmera dinâmica.
- Interface inicial, seleção inicial de Naruto/Sasuke, seleção de modos e configurações.
- Carregador de personagens GLB com esqueleto e animações via GLTFLoader, AnimationMixer e SkeletonUtils.
- Controles de teclado e interface mobile.
- Sistema inicial de vida, chakra, combo, ataque, jutsu e técnica suprema.
- **Modelos de personagens Naruto/Sasuke ainda precisam ser adicionados** em `assets/models/characters/`. Sem esses arquivos, o jogo não cria bonecos de cubos ou formas geométricas: mostra um aviso de asset ausente.

## Executar

Abra o projeto por um servidor web ou GitHub Pages. O Three.js é carregado por CDN, então é necessária conexão com a internet.

## Arquivos GLB necessários

Veja [docs/ASSETS.md](docs/ASSETS.md). Os modelos precisam ter malha skinned, esqueleto humanoide e animações nomeadas. Use apenas modelos próprios ou com licença que permita o uso e a redistribuição no projeto.

## Controles

- WASD: movimentar
- J: ataque
- K: jutsu
- L: técnica suprema
- Shift: carregar chakra
- Mobile: analógico virtual e botões na tela

## Limitações transparentes

Esta é a primeira reconstrução da fundação jogável, não um jogo AAA concluído. Não há ainda modelos oficiais/licenciados dos personagens, animações cinematográficas exclusivas, modo história completo, suporte de equipe, destruição avançada ou testes em uma variedade de aparelhos. A qualidade final depende especialmente da integração de modelos e animações profissionais. Three.js pode apresentar um jogo 3D no navegador, mas não substitui automaticamente a pipeline de produção de um título de console.

## Referências de direção

- [Bandai Namco: Naruto Shippuden Ultimate Ninja Storm 4](https://www.bandainamcoent.com/games/naruto-shippuden-ultimate-ninja-storm-4)
- [Bandai Namco: Naruto x Boruto Ultimate Ninja Storm Connections](https://www.bandainamcoent.com/pt_br/games/naruto-x-boruto-ultimate-ninja-storm-connections)
- [Trailer de sistema de jogo de Storm Connections, Bandai Namco Brasil](https://www.youtube.com/watch?v=Xc-0hjTS8F0)

O projeto é não oficial e não é afiliado à Bandai Namco, CyberConnect2 ou aos titulares de Naruto.
