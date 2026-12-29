Como adicionar um trecho de áudio ao card do disco de vinil:

1. Salve um arquivo MP3 leve aqui nesta pasta (ex.: preview.mp3 — idealmente 15s a 30s).
2. Abra o arquivo ../../index.html em qualquer editor de texto.
3. No elemento <div id="music-card" class="vinyl-deck" data-audio-src="">, preencha:
   data-audio-src="./assets/audio/preview.mp3"
4. Salve e recarregue a página. O botão "Tocar trecho" e a barra de progresso aparecem automaticamente!

Se deixar data-audio-src vazio (""), o vinil funciona em modo visual (gira/pausa ao tocar) com o link externo para o Spotify/YouTube.
