# Modelos 3D e animações

## Estrutura esperada

Adicione arquivos com estes caminhos:

```
assets/
  models/
    characters/
      naruto.glb
      sasuke.glb
```

Os modelos precisam incluir:
- malha 3D completa com skinning;
- armature/esqueleto humanoide;
- materiais e texturas incorporados ou referenciados corretamente;
- animações no próprio GLB, com nomes que incluam `idle` e `run` para os estados básicos.

O carregador usa GLTFLoader e SkeletonUtils.clone, cria AnimationMixer e tenta localizar clipes pelo nome. Para o melhor resultado, inclua clips separados para idle, walk, run, jump, attack, guard, hit, jutsu e ultimate. O mapeamento de nomes e o retargeting avançado ainda precisam ser expandidos para cada rig.

## Licenciamento

Não baixe nem redistribua modelos extraídos de Naruto Storm, do anime, de jogos comerciais ou de sites sem licença clara. Use modelos originais criados para o projeto ou assets cuja licença permita expressamente o uso e a redistribuição. Guarde um arquivo de licença e a origem de cada modelo junto do asset.

## Referência para animações abertas

O repositório [Kinemiq/free-game-animations](https://github.com/Kinemiq/free-game-animations) documenta um conjunto de animações humanoides sob CC0, incluindo idle, walk, run, jump, punches e hit reactions. É uma fonte potencial de movimentos-base, não de personagens Naruto. Confira a licença e o pacote original antes de integrar.

## Estado atual

Os GLBs de Naruto e Sasuke não estão incluídos nesta reconstrução. A interface informa essa ausência em vez de exibir um boneco improvisado. O próximo marco de produção é integrar dois modelos originais/licenciados com rigs compatíveis e validar as animações no navegador.
