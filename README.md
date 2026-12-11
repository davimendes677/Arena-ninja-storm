# Naruto Ultimate Ninja Storm 3D

Projeto de jogo de luta 3D para navegador, usando HTML, CSS, JavaScript e Three.js.

## Estado do projeto

A base existente foi mantida e está evoluindo em etapas. Esta etapa reforça o combate inspirado em Storm:

- Chakra Dash com consumo contínuo de chakra e aproximação do adversário.
- Jutsu de substituição com teleportação, tronco de madeira e efeito de fumaça.
- Projéteis e efeitos visuais diferentes para Naruto, Sasuke, Sakura, Kakashi, Gaara, Rock Lee, Itachi e Pain.
- Carregador GLB mais rigoroso: um modelo externo só substitui o personagem provisório quando contém malha esquelética (SkinnedMesh) e animações.
- Controles de toque continuam disponíveis.

## Referências de mecânica e visual

Consulte [docs/REFERENCIAS.md](docs/REFERENCIAS.md) para manuais, páginas oficiais e guia de gameplay.

## Modelos 3D necessários

O projeto ainda não contém modelos de personagens profissionais em GLB. Para obter o visual anime 3D de qualidade Storm, adicione modelos originais ou licenciados com esqueleto humanoide, malha skinned, animações e materiais preparados para cel-shading. O carregador procura assets/models/<nome-do-personagem>.glb. Veja [assets/models/README.md](assets/models/README.md).

As arenas externas podem ser colocadas em assets/arenas/. Veja [assets/arenas/README.md](assets/arenas/README.md).

**Importante:** não há modelos GLB profissionais incluídos nesta versão. Sem esses arquivos, o jogo mantém o rig procedural provisório e não deve ser descrito como tendo personagens equivalentes aos modelos de Storm 4. Não use modelos, texturas, animações ou áudio extraídos dos jogos comerciais sem autorização.

## Controles

- WASD: movimentar
- J: ataque
- F: golpe pesado
- R: shuriken
- K: jutsu
- L: técnica suprema
- U: defesa
- Q: substituição
- I: carregar chakra
- Espaço: salto
- Shift: Chakra Dash

No Android, use o analógico e os botões na tela.

## Executar

Abra por um servidor estático ou publique a raiz do repositório com GitHub Pages. Three.js é carregado por CDN, portanto é necessária conexão com a internet.

## Próximas etapas

1. Integrar modelos 3D licenciados com rig e animações profissionais.
2. Implementar combos encadeados e jutsus individuais com animações dedicadas.
3. Completar suporte, troca de líder e despertar.
4. Criar modos História, Sobrevivência e Torneio com progressão real.
5. Fazer testes de navegador Android, colisões, câmera e desempenho.
