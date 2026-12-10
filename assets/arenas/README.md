# Arenas 3D externas

O jogo aceita arenas completas em formato **GLB**. Coloque os arquivos nesta pasta:

| Arena | Arquivo |
|---|---|
| Vila Oculta da Folha | `vila-da-folha.glb` |
| Vale do Fim | `vale-do-fim.glb` |
| Floresta da Morte | `floresta-da-morte.glb` |
| Campo da Grande Guerra | `campo-da-grande-guerra.glb` |
| Vila da Areia | `vila-da-areia.glb` |
| Vila da Chuva | `vila-da-chuva.glb` |
| Konoha Destruída | `konoha-destruida.glb` |
| Esconderijo da Akatsuki | `esconderijo-akatsuki.glb` |

## Preparação dos arquivos

- Cada GLB deve representar uma arena completa, incluindo piso de combate e cenário.
- Centralize a área jogável na origem (0, 0, 0).
- Deixe o piso na altura Y=0.
- Mantenha a arena aproximadamente dentro de 66 unidades de largura/profundidade. O carregador ajusta a escala pela maior dimensão horizontal.
- Otimize polígonos, materiais e texturas para WebGL.
- Use materiais PBR e incorpore as texturas no arquivo GLB.

Se o arquivo não existir ou não puder ser carregado, a arena procedural já existente continua funcionando.

**Nenhuma arena profissional externa acompanha esta atualização.** Adicione somente arquivos próprios ou com licença compatível com o projeto.
