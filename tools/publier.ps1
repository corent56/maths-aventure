# Met le jeu en ligne (GitHub Pages) ou met a jour la version en ligne.
#   powershell -ExecutionPolicy Bypass -File tools\publier.ps1            -> prepare + envoie sur GitHub
#   powershell -ExecutionPolicy Bypass -File tools\publier.ps1 -SansEnvoi -> prepare seulement (liste hors ligne de sw.js)
# 1. Reecrit la liste des fichiers du mode hors ligne dans sw.js (avec un numero de version :
#    les tablettes deja installees recuperent ainsi la nouvelle version a la prochaine ouverture).
# 2. Enregistre les changements dans git et les envoie sur GitHub (les sauvegardes ne partent jamais : .gitignore).
param([switch]$SansEnvoi)

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$files = @("index.html", "manifest.webmanifest")
$files += Get-ChildItem css, js, media -Recurse -File | Sort-Object FullName | ForEach-Object { $_.FullName.Substring($root.Length + 1).Replace('\', '/') }

# numero de version = empreinte du contenu de tous les fichiers
$sb = New-Object System.Text.StringBuilder
foreach ($f in $files) { [void]$sb.Append($f + ":" + (Get-FileHash -Algorithm MD5 -LiteralPath (Join-Path $root $f)).Hash + ";") }
$sha = [System.Security.Cryptography.SHA1]::Create()
$version = ([System.BitConverter]::ToString($sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($sb.ToString()))) -replace '-', '').Substring(0, 12).ToLower()

$list = '"./", ' + (($files | ForEach-Object { '"' + $_ + '"' }) -join ', ')
$block = "// FICHIERS-DEBUT`nconst VERSION = `"$version`";`nconst FILES = [$list];`n// FICHIERS-FIN"
$swPath = Join-Path $root "sw.js"
$sw = [System.IO.File]::ReadAllText($swPath, [System.Text.Encoding]::UTF8)
$sw = [regex]::Replace($sw, '(?s)// FICHIERS-DEBUT.*?// FICHIERS-FIN', { param($m) $block })
[System.IO.File]::WriteAllText($swPath, $sw, (New-Object System.Text.UTF8Encoding($false)))
$mo = [math]::Round(((Get-ChildItem css, js, media -Recurse -File | Measure-Object Length -Sum).Sum) / 1MB, 1)
Write-Host ("Mode hors ligne : " + $files.Count + " fichiers (" + $mo + " Mo), version " + $version)

if ($SansEnvoi) { exit 0 }
if (-not (Test-Path (Join-Path $root ".git"))) { Write-Host "Pas de depot git ici : voir README, section 'Mettre le jeu en ligne'."; exit 1 }

git add -A
if (git status --porcelain) {
  git commit -q -m ("Mise a jour du jeu " + (Get-Date -Format "yyyy-MM-dd HH:mm"))
}
git push -q
if ($LASTEXITCODE -eq 0) {
  Write-Host "Envoye ! La version en ligne se met a jour en 1 a 2 minutes."
  $url = git remote get-url origin
  if ($url -match 'github\.com[:/]([^/]+)/([^/.]+)') { Write-Host ("Adresse du jeu : https://" + $Matches[1].ToLower() + ".github.io/" + $Matches[2] + "/") }
} else { Write-Host "L'envoi a echoue (connexion a GitHub ?)." }
