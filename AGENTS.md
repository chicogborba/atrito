# AGENTS.md — contexto do projeto pra agentes (Claude, Codex, etc.)

Leia isto inteiro antes de mexer. Escrito em pt-BR, como o resto do projeto.

## O que é

**atrito** é uma marca brasileira de kits de eletrônica de encaixar. O produto atual é o **FAÍSCA-01**:
um gravador de 4 pistas de bolso. Você toca acordes (7 teclas), grava 2 compassos numa pista, ela repete,
e você vai somando camadas com timbre, efeito e arpejo próprios em cada pista.

O repositório é o **site** (Vite + three.js + Web Audio): landing, emulador tocável no navegador, modelo 3D,
esquema elétrico interativo, manual de montagem e lista de compras com preço.

## Regras do dono (não quebre)

1. **100% sem solda.** Só módulos prontos com os pinos já soldados de fábrica, ligados por jumpers fêmea-fêmea.
   Nem a atrito solda nada.
2. **Tudo encomendável no Brasil**, chegando em menos de 14 dias, com **link direto** da loja.
   Precisa ter estoque pra lote (~20 kits) ou ser fácil de achar em outra loja. Verifique na página da loja;
   preço e estoque marcados como "visto" só se você abriu a página. Estimativa = `checked: false`.
3. **Preço final ≤ R$ 450** (ideal ≤ R$ 400) contando tudo, com lucro de ~15–20%. Se apertar, reduza o lucro,
   não corte qualidade. A conta está em `src/product/bom.js`.
4. **Sem impressão 3D.** Base de alumínio 2 mm cortada a laser, tampa de acrílico fumê 3 mm com impressão UV branca,
   suportes de acrílico preto, espaçadores de latão M3, knobs de alumínio, botões com capa branca.
5. **Design minimalista, monocromático, estilo Nothing / Teenage Engineering.** Pouco texto, nada colorido
   (a exceção é o ponto vermelho da marca). Nada de "arco-íris".
6. **Fácil pra iniciante.** Montagem estilo LEGO: cada cabo tem um número e encaixa na trinca de mesmo número.
7. **Teste sem navegador headless.** Valide com `npm run build` e `npm test`. Não rode Chrome headless nem tire
   screenshot pra testar o site. Ao terminar, suba o `npm run dev` e abra no navegador do usuário (Brave) com
   `xdg-open http://localhost:5181/`.
8. **Código modular**: áudio, 3D, esquema elétrico e dados da lista de compras em módulos separados.
9. **Não reescreva** `firmware/`, `manual.html` nem `hardware/*.svg` sem pedido explícito — estão **desatualizados**
   (são da v1) e vão ser refeitos depois de validar o design.

## Mapa do código

| caminho | o quê |
|---|---|
| `index.html` · `src/landing.js` · `src/landing.css` | landing ultraminimalista: renders, demo, emulador, preço |
| `modelo.html` · `src/modelo.js` | só o modelo 3D tocável, em tela cheia |
| `detalhes.html` · `src/main.js` · `src/styles.css` | página completa: 3D tocável, montagem, esquema, lista de compras, custo |
| `src/product/spec.js` | **fonte única**: medidas (mm), posições, pinos do ESP32, cabos, furos da tampa |
| `src/product/wiring.js` | rotas 3D dos 57 fios (fitas no fundo ou pelo ar), furos das abraçadeiras, comprimento dos jumpers |
| `src/product/bom.js` | lista de compras com links, preço, custo, lucro |
| `src/audio/engine.js` | motor: looper de 4 pistas, 7 timbres, 8 efeitos, 7 modos de arpejo, bateria, música demo |
| `src/audio/theory.js` | acordes por grau + humor do joystick |
| `src/ui/oled.js` | o que a tela OLED 128 × 64 desenha (acorde e as 4 pistas) |
| `src/ui/panel.js` | emulador 2D (multitoque, tela cheia no celular) |
| `src/scene/*.js` | modelo 3D: peças (`parts.js`), montagem e impressão da tampa (`device.js`), estúdio (`studio.js`) |
| `src/wiring/diagram.js` | esquema elétrico interativo em SVG |
| `tools/tests/` | `npm test`: fumaça do 3D/telas, colisão de fios, motor de áudio, demo |
| `tools/render/` | exporta o 3D pra GLB e renderiza fotos no Blender (ver `LEIA.md`) |
| `public/renders/` | fotos usadas na landing |
| `archive/` | versões antigas guardadas a pedido do dono (ex.: `v9-tm1638`) |

## Hardware atual (v10)

- ESP32 DevKit V1 30 pinos + placa de expansão G·V·S (jumper em 3V3). 23 GPIO, todos usados; mapa em `PINMAP`.
- 7 acordes + REC + PLAY: módulos de botão 12 × 12 com capa branca.
- 3 encoders KY-040: TEMPO (apertar troca tempo/volume/som/estilo), PISTA (gira = pista, toque = mudo, segure = apaga),
  EFEITO (girar = quanto, apertar = qual).
- Joystick KY-023 (MOOD; clique = modo de arpejo). OLED 0,96" I2C. LM386 no DAC (GPIO 26) + alto-falante 8 Ω 2 W.
- 17 cabos numerados, 55 jumpers. `npm test` garante que nenhum fio atravessa peça, tampa ou outro fio.

## Pendências conhecidas

- 4 cabos (acordes III e VII, REC e PLAY) pedem 20–21 cm com as pontas: maiores que o jumper de 20 cm.
- Corte de alumínio e de acrílico fumê são estimativas: pedir orçamento com DXF.
- Material dos knobs MF-A e medidas do kit de espaçadores: confirmar na loja.
- Não existe OLED de placa preta nas lojas daqui; a moldura preta cobre a placa azul.
- Firmware, manual e SVG de corte ainda são da v1.

## Comandos

```bash
npm install
npm run dev     # http://localhost:5181 (também na rede local, pro celular)
npm run build
npm test
```
