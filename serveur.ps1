# =====================================================================
#  MATHS AVENTURE - petit serveur local (PowerShell, deja present sur Windows)
#  - sert le jeu sur http://localhost:8765/ et ouvre le navigateur ;
#  - enregistre automatiquement chaque joueur dans sauvegardes\<prenom>.json.
#  Rien n'est envoye sur Internet : le serveur n'ecoute que cet ordinateur.
#  Lancement : double-clic sur "Lancer Maths Aventure.bat".
# =====================================================================
param([int]$Port = 8765, [switch]$NoBrowser)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$saves = Join-Path $root "sauvegardes"
New-Item -ItemType Directory -Force -Path $saves | Out-Null
$url = "http://localhost:$Port/"
$utf8 = New-Object System.Text.UTF8Encoding($false)

# Ouvre le jeu dans Microsoft Edge s'il est installe : Edge fournit les voix naturelles
# (Denise, Eloise, Sylvie...) qui font parler chaque personnage. Sinon, navigateur par defaut.
function Open-Game {
  $edge = @((Join-Path ${env:ProgramFiles(x86)} "Microsoft\Edge\Application\msedge.exe"), (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe")) | Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($edge) { Start-Process $edge $url } else { Start-Process $url }
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)
try { $listener.Start() }
catch {
  # Deja lance (par exemple dans une autre fenetre) : on ouvre seulement le jeu.
  if (-not $NoBrowser) { Open-Game }
  exit
}

$Host.UI.RawUI.WindowTitle = "Maths Aventure"
Write-Host ""
Write-Host "  Maths Aventure est lance : $url" -ForegroundColor Green
Write-Host "  Sauvegardes : $saves"
Write-Host ""
Write-Host "  Laissez cette fenetre ouverte pendant le jeu (vous pouvez la reduire)." -ForegroundColor Yellow
Write-Host "  Pour arreter : fermez cette fenetre."
if (-not $NoBrowser) { Open-Game }

$types = @{
  ".html" = "text/html; charset=utf-8"; ".js" = "application/javascript; charset=utf-8"; ".css" = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"; ".txt" = "text/plain; charset=utf-8"; ".md" = "text/plain; charset=utf-8"
  ".mp3" = "audio/mpeg"; ".wav" = "audio/wav"; ".png" = "image/png"; ".jpg" = "image/jpeg"; ".jpeg" = "image/jpeg"
  ".gif" = "image/gif"; ".webp" = "image/webp"; ".svg" = "image/svg+xml"; ".mp4" = "video/mp4"; ".ico" = "image/x-icon"
}

function Send($res, [int]$code, [string]$type, [byte[]]$bytes) {
  $res.StatusCode = $code
  $res.ContentType = $type
  $res.Headers.Add("Cache-Control", "no-store")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}
function SendJson($res, [int]$code, [string]$json) { Send $res $code "application/json; charset=utf-8" $utf8.GetBytes($json) }
function IsJson([string]$text) { try { $null = $text | ConvertFrom-Json; return $true } catch { return $false } }

while ($listener.IsListening) {
  try { $ctx = $listener.GetContext() } catch { break }
  $req = $ctx.Request; $res = $ctx.Response
  try {
    $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath)

    if ($path -eq "/api/ping") {
      SendJson $res 200 '{"ok":true,"dossier":"sauvegardes"}'
    }
    elseif ($path -eq "/api/saves" -and $req.HttpMethod -eq "GET") {
      # Toutes les sauvegardes du dossier (un fichier par joueur)
      $items = @()
      foreach ($f in Get-ChildItem -Path $saves -Filter "*.json" -File) {
        $text = [System.IO.File]::ReadAllText($f.FullName, $utf8)
        if (IsJson $text) { $items += $text }
      }
      SendJson $res 200 ("[" + ($items -join ",") + "]")
    }
    elseif ($path -match '^/api/saves/([a-z0-9-]{1,40})$') {
      $file = Join-Path $saves ($Matches[1] + ".json")
      if ($req.HttpMethod -eq "GET") {
        if (Test-Path $file) { SendJson $res 200 ([System.IO.File]::ReadAllText($file, $utf8)) }
        else { SendJson $res 404 '{"ok":false}' }
      }
      elseif ($req.HttpMethod -eq "PUT" -or $req.HttpMethod -eq "POST") {
        $reader = New-Object System.IO.StreamReader($req.InputStream, $utf8)
        $body = $reader.ReadToEnd(); $reader.Close()
        if (-not (IsJson $body)) { SendJson $res 400 '{"ok":false,"erreur":"json"}' }
        else {
          # Ecriture sure : fichier temporaire puis remplacement
          $tmp = $file + ".tmp"
          [System.IO.File]::WriteAllText($tmp, $body, $utf8)
          Move-Item -Force -Path $tmp -Destination $file
          SendJson $res 200 '{"ok":true}'
        }
      }
      else { SendJson $res 405 '{"ok":false}' }
    }
    else {
      # Fichiers du jeu
      if ($path -eq "/") { $path = "/index.html" }
      $full = [System.IO.Path]::GetFullPath((Join-Path $root $path.TrimStart("/")))
      if (-not $full.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $full -PathType Leaf)) {
        Send $res 404 "text/plain; charset=utf-8" $utf8.GetBytes("Introuvable")
      }
      else {
        $ext = [System.IO.Path]::GetExtension($full).ToLower()
        $type = $types[$ext]; if (-not $type) { $type = "application/octet-stream" }
        Send $res 200 $type ([System.IO.File]::ReadAllBytes($full))
      }
    }
  }
  catch {
    try { SendJson $res 500 '{"ok":false}' } catch {}
  }
  finally {
    try { $res.Close() } catch {}
  }
}
