@echo off
rem Lance Maths Aventure avec la sauvegarde automatique dans le dossier "sauvegardes".
rem Une petite fenetre reste ouverte pendant le jeu : c est elle qui enregistre les parties.
cd /d "%~dp0"
start "Maths Aventure" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serveur.ps1"
