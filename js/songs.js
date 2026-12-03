/* Chansons à la demande : un seul morceau joue, les paroles suivent le lecteur. */
window.GameSongs = (function () {
  const sound = window.GameAudio;
  const songs = window.MATH_SONGS;
  const adventure = window.FlameAdventure;
  if (!songs?.length) return;
  let tracks = [];

  function pause() {
    tracks.forEach((track) => track.pause());
  }

  function stop() {
    pause();
    tracks = [];
  }

  window.addEventListener("game-mute", (event) => { if (event.detail) pause(); });
  window.addEventListener("game-voice", (event) => { if (event.detail.active) pause(); });
  window.addEventListener("pagehide", pause);

  function card(song) {
    const singer = adventure.companions[song.singer];
    return '<article class="song-card" data-singer="' + song.singer + '">' +
      '<div class="song-art" aria-hidden="true">' + adventure.figure(song.singer, 0, "happy") + '</div>' +
      '<div class="song-body"><p class="song-topic">' + song.level + " · " + song.topic + '</p>' +
      '<h2>' + song.title + '</h2><p class="song-singer">Avec ' + singer.name + '</p>' +
      '<button class="song-play">▶ Écouter</button>' +
      '<audio preload="none" src="media/chansons/' + song.id + '.mp3"></audio>' +
      '<progress class="song-progress" max="1" value="0" aria-label="Progression de ' + song.title + '"></progress>' +
      '<div class="song-cue" aria-hidden="true"><p></p><strong></strong></div>' +
      '<p class="song-status" role="status"></p>' +
      '<details class="song-lyrics"><summary>Paroles</summary><ul>' +
      song.cues.map((cue) => "<li>" + cue[1] + "</li>").join("") +
      '</ul></details></div></article>';
  }

  function bind(card, song) {
    const track = card.querySelector("audio");
    const button = card.querySelector(".song-play");
    const lyric = card.querySelector(".song-cue p");
    const math = card.querySelector(".song-cue strong");
    const progress = card.querySelector("progress");
    const status = card.querySelector(".song-status");
    function update() {
      const playing = !track.paused && !track.ended;
      const action = playing ? "Pause" : track.ended ? "Réécouter" : track.currentTime > 0 ? "Reprendre" : "Écouter";
      button.textContent = (playing ? "⏸ " : track.ended ? "↻ " : "▶ ") + action;
      button.setAttribute("aria-label", action + " « " + song.title + " »");
      card.classList.toggle("song-playing", playing);
      progress.value = track.duration ? track.currentTime / track.duration : 0;
      let cue = song.cues[0];
      for (const next of song.cues) {
        if (next[0] > track.currentTime) break;
        cue = next;
      }
      lyric.textContent = cue[1];
      math.textContent = cue[2] || "";
    }

    button.addEventListener("click", async () => {
      if (sound.isMuted()) {
        status.textContent = "Touche 🔇 pour remettre le son.";
        return;
      }
      status.textContent = "";
      if (!track.paused && !track.ended) {
        track.pause();
        return;
      }
      tracks.forEach((other) => { if (other !== track) other.pause(); });
      sound.stop();
      if (track.ended) track.currentTime = 0;
      try {
        await track.play();
      } catch (error) {
        if (error.name !== "AbortError") status.textContent = "La chanson n’a pas pu démarrer.";
      }
      update();
    });
    for (const event of ["play", "pause", "ended", "timeupdate", "loadedmetadata"]) track.addEventListener(event, update);
    update();
    return track;
  }

  function show(app) {
    stop();
    sound.stop();
    app.innerHTML = '<div class="screen songs-screen"><header class="bar">' +
      '<button class="btn-round" data-act="home" aria-label="Retour à l’accueil">🏠</button>' +
      '<h1 class="title">🎵 Chansons</h1><span></span></header>' +
      '<main class="songs-grid">' + songs.map(card).join("") + '</main></div>';
    tracks = Array.from(app.querySelectorAll(".song-card"), (element, i) => bind(element, songs[i]));
    app.querySelector(".song-play").focus({ preventScroll: true });
  }

  return { show, stop };
})();
