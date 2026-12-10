# Modelos 3D de personagens

O jogo agora aceita modelos **GLB** com texturas, esqueletos e animações.

Coloque os arquivos nesta pasta usando exatamente os nomes abaixo. Os nomes são convertidos para minúsculas, sem acentos, com hífens:

| Personagem | Arquivo |
|---|---|
| Naruto Uzumaki | `naruto-uzumaki.glb` |
| Sasuke Uchiha | `sasuke-uchiha.glb` |
| Sakura Haruno | `sakura-haruno.glb` |
| Kakashi Hatake | `kakashi-hatake.glb` |
| Itachi Uchiha | `itachi-uchiha.glb` |
| Madara Uchiha | `madara-uchiha.glb` |
| Gaara | `gaara.glb` |
| Rock Lee | `rock-lee.glb` |
| Minato Namikaze | `minato-namikaze.glb` |
| Pain | `pain.glb` |
| Boruto Uzumaki | `boruto-uzumaki.glb` |
| Sarada Uchiha | `sarada-uchiha.glb` |
| Mitsuki | `mitsuki.glb` |
| Kawaki | `kawaki.glb` |
| Hinata Hyuga | `hinata-hyuga.glb` |
| Hashirama Senju | `hashirama-senju.glb` |
| Naruto Modo Bárion | `naruto-modo-barion.glb` |
| Naruto Hokage | `naruto-hokage.glb` |
| Naruto Clássico | `naruto-classico.glb` |
| Sasuke Hebi | `sasuke-hebi.glb` |

## Requisitos recomendados

- Modelo humanoide em pé, com os pés próximos da origem do chão.
- Frente do personagem apontando para o eixo +Z ou -Z; teste a orientação no jogo.
- Altura de referência: cerca de 2,85 unidades. O carregador normaliza a altura automaticamente.
- Malha otimizada, materiais PBR e texturas incorporadas no GLB.
- Rig humanoide e animações nomeadas com termos reconhecíveis:
  - `Idle`, `Stand` ou `Wait`
  - `Walk`, `Run` ou `Move`
  - `Attack`, `Punch`, `Kick` ou `Combo`
  - `Hit`, `Damage` ou `Hurt`
  - `Jump` ou `Air`

O jogo tenta carregar automaticamente o GLB correspondente. Se o arquivo não existir ou falhar, mantém o personagem procedural atual como fallback.

**Importante:** nenhum modelo profissional está incluído automaticamente nesta atualização. Adicione apenas modelos próprios ou arquivos cuja licença permita uso e distribuição no projeto. Não use extrações não autorizadas de jogos comerciais.
