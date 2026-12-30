# About Me — 4 Atos (Dev → Games → Música Indie → Animes, Séries & Filmes)

Um site pessoal para bio do Instagram organizado como uma narrativa em **4 atos conforme a pessoa rola a página**:

1. **Ato 1 — Engenharia de Software (`#ato-dev`)**: visual escuro minimalista com fundo animado de código colorido sendo digitado ao vivo, apresentação, progresso da graduação e links principais logo no topo.
2. **Ato 2 — Games & Pixel Art (`#ato-games`)**: transição para o crepúsculo noturno de *Kingdom* com GIF oficial, morango interativo de *Celeste*, esteira animada com 27 jogos jogados/zerados e galeria (*Kingdom*, *Roboport GIF*, *The Last of Us Part II*).
3. **Ato 3 — Música & Banda Indie (`#ato-musica`)**: um único switch alterna tanto o repertório quanto a identidade visual da seção:
   - **`Indie BR` (`data-indie-theme="br"`, padrão inicial)**: estética **cianotipia azul texturizada** (inspirada na capa do *QEVA — Quem É Você Alice?*), divisória da casinha de treliça em giz e bandas BR (**Quem É Você Alice?, Chão de Taco, Terno Rei, Bella e o Olmo da Bruxa**).
   - **`Internacionais` (`data-indie-theme="intl"`)**: estética monocromática P&B **Joy Division (*Unknown Pleasures*)**, ondas pulsar em branco puro, foto de estúdio em preto e branco e bandas (**Joy Division, The Smiths, Radiohead**).
4. **Ato 4 — O que eu assisto (`#ato-tela`)**: estética **VHS / TV retrô de anime** com scanlines sutis, OSD de videocassete (`PLAY ▶`, canal dinâmico, `● REC`, timecode ao vivo), switch **`Animes` | `Séries` | `Filmes`** e cards estilo fita VHS.

## Como personalizar

- **Tudo fica no `index.html`**: textos, links, bandas, faixa do vinil e imagens.
- **Lado inicial do Ato 3**: começa em `Indie BR` (`data-indie-theme="br"` na `<section id="ato-musica">` e `setSide("br")` no `app.js`).
- **Foto real no Ato 1**: substitua a `<div class="dev-avatar">KK</div>` por `<img src="./assets/images/sua-foto.jpg" alt="Kennedy K">`.
- **Trecho de áudio no vinil (opcional)**: coloque um MP3 curto em `assets/audio/preview.mp3` e preencha `data-audio-src="./assets/audio/preview.mp3"` no `#music-card`.
- **Imagens atuais**: artes hi-bit, AVIF, GIF e vídeos em `assets/images/` (`oni-banner.mp4`, `oni-banner-poster.avif`, `vinyl-cover.jpg`, `aliens-dark-descent-gameplay.mp4`, `roboport.gif`, `games-the-last-of-us-part-2-ellie.avif`, `nevehad.jpeg`, `kennedy.jpg`, `anime-aot.mp4`, `anime-code-geass.mp4`, `anime-steins-gate.mp4`, `anime-death-note.mp4`; `aliens-dark-descent.mp4`, `pixel-music.jpg`, `pixel-kingdom.jpg`, `kingdom-banner.mp4`, `kingdom-banner-poster.avif`, `kingdom-banner.gif`, `kingdom-banner.jpg`, `pixel-factorio.jpg`, `avatar-pixel.jpg` e `pixel-celeste.jpg` mantidos como backup).

## Hospedagem

100% estático, zero build e caminhos relativos (`./...`). Funciona abrindo `index.html` diretamente ou publicando no GitHub Pages, Vercel, Netlify ou Cloudflare Pages.
