# Telecharge les cris d'animaux manquants (Wikimedia Commons, licences libres : voir media/animaux/CREDITS.md).
# Lancer depuis le dossier du jeu :  powershell -ExecutionPolicy Bypass -File tools\telecharger-cris.ps1
$dir = Join-Path (Split-Path $PSScriptRoot -Parent) "media\animaux"
New-Item -ItemType Directory -Force $dir | Out-Null
$sons = @(
  @{ f = "ecureuil.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/7/75/Three_Squirrels_chirping.ogg" },
  @{ f = "elephant.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/4/40/Elephant_voice_-_trumpeting.ogg" },
  @{ f = "flamant.mp3"; u = "https://upload.wikimedia.org/wikipedia/commons/5/5d/Phoenicopterus_roseus_-_Greater_Flamingo_XC432217.mp3" },
  @{ f = "girafe.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/a/a8/Giraffe_Hum.oga" },
  @{ f = "grenouille.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/9/9f/Single_Frog_Croak.oga" },
  @{ f = "guepard.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/c/ca/Acoustic-Structure-and-Contextual-Use-of-Calls-by-Captive-Male-and-Female-Cheetahs-%28Acinonyx-pone.0158546.s001.oga" },
  @{ f = "hippo.mp3"; u = "https://upload.wikimedia.org/wikipedia/commons/d/d3/Moo_Deng.mp3" },
  @{ f = "kangourou.wav"; u = "https://upload.wikimedia.org/wikipedia/commons/2/28/Roo.12.wav" },
  @{ f = "lion.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/7/7d/Lion_raring-sound1TamilNadu178.ogg" },
  @{ f = "manchot.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/9/97/King_Penguin_Rookery_Audio.oga" },
  @{ f = "ours.mp3"; u = "https://upload.wikimedia.org/wikipedia/commons/e/ef/Yellowstone_sound_library_-_Grizzly_Bears_Roar_-_001.mp3" },
  @{ f = "panda.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/b/b8/Giant_panda_twittering.ogg" },
  @{ f = "phoque.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/3/36/AudioElleSeals.oga" },
  @{ f = "zebre.ogg"; u = "https://upload.wikimedia.org/wikipedia/commons/8/8a/Gr%C3%A9vys_zebra_%28Sound_Effects%29.ogg" }
)
foreach ($s in $sons) {
  $dest = Join-Path $dir $s.f
  if (Test-Path $dest) { Write-Host ("deja la : " + $s.f); continue }
  try { Invoke-WebRequest -Uri $s.u -OutFile $dest -UserAgent "MathsAventure/1.0 (jeu educatif hors ligne)" -UseBasicParsing; Write-Host ("ok : " + $s.f) }
  catch { Write-Host ("echec (reessayer plus tard) : " + $s.f); if (Test-Path $dest) { Remove-Item $dest } }
  Start-Sleep -Seconds 20
}
