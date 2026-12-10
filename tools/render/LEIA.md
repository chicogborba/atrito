# Renders do FAÍSCA-01 (Blender)

Gera fotos realistas do aparelho a partir do mesmo modelo 3D do site.

1. Fontes do site em `tools/render/fonts/` (Space Mono, Inter, Doto, Instrument Serif, do Google Fonts, licença OFL)
   e o canvas do Node: `cd tools/render && npm i @napi-rs/canvas@0.1.65`
2. Exporta o modelo: `node tools/render/export.mjs` → `tools/render/faisca.glb`
3. Blender 4.2 LTS portátil (blender.org), sem instalar:
   `blender -b -P tools/render/render.py -- public/renders` (todas as fotos)
   `blender -b -P tools/render/render.py -- /tmp estudio_heroi --quick` (teste rápido)

Cenários: estúdio claro, mesa de madeira escura, fundo terracota. Cycles na CPU, 40 amostras + denoise.
