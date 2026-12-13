# Como o mundo grande não pesa

✅ No jogo.

1. **Gerado uma vez, guardado no navegador.** Na primeira abertura, workers rodam o ruído do
   mundo: a altura a cada 4 m e o brilho do chão a cada 8 m nos 8 km, onde fica cada planta (6
   bytes por planta) e a terra grossa até 20 km. Tudo vai para o IndexedDB (~21 MB, ~3 s atrás
   de uma barra de carregamento); as aberturas seguintes leem o cache em ~0,1 s. Em voo **nada é
   gerado**: um tile de terreno é uma cópia da grade, e um tile de vegetação é decodificado em
   menos de 1 ms, o mais perto primeiro.
2. **Distância horizontal, sem bandas.** Cada planta tem um posto fixo; quanto mais longe, menos
   postos são desenhados, e a planta além do seu limite encolhe até sumir no vertex shader.
   Lavoura: toda até 110 m, rareando até 260 m. Árvores: todas até 200 m, rareando até 600 m;
   o modelo completo só até 150 m. A QUALIDADE do MENU multiplica esses alcances (0,7 · 1 · 1,3).
3. **Poucos draw calls.** Um `InstancedMesh` de lavoura por tile de 256 m, de um pool; um por
   espécie de árvore para o anel inteiro.
4. **O chão é pintado.** Os talhões são rasterizados num mapa de 2048² sobre os 8 km (um texel a
   cada 4 m), com a borda deslocada por ruído; o shader do terreno amostra esse mapa por pixel.
5. **Relevo sem buraco.** A terra grossa é rebaixada só onde precisa, e os tiles finos (até
   2560 m) penduram uma saia de 80 m na borda.
6. **Aconchegante, não denso.** Campo aberto limpo, lavoura nos talhões, árvores só nas matas.

Densidade: `DENSITY` em `spots.ts` e os alcances `CROP_*` e `TREE_*` em
`vegetation-streamer.ts` são o lugar da decisão.
