# Project memory

- Production app is live at `https://agenciaafrica.com.br/stream/` (cPanel/LiteSpeed PHP, `/stream/api/*`). Verified home, search, detail, episodes, login UI and trailer player on 2026-12-05.
- FordBrowser APK uses Freecine P2P (`is_p2p=1`, placeholder `vod_url`); real full episodes cannot be streamed by the web clone. Use matching YouTube trailers, never random demo streams. Details: `2026-12-04.md`.
- YouTube embed: use `www.youtube.com/embed/<id>`, no `autoplay=1`, no `youtube-nocookie`, no restrictive `referrerPolicy`.
- Production `/stream/` is cPanel PHP; deploy via FTPS host `sobek.acquahost.com.br`, user `agencrxb`, path `domains/agenciaafrica.com.br/public_html/stream`. Do not store the password.
- Full episodes are native P2P only: web player hands off via `startPlaying`; `vod_url` is a placeholder. See `2026-12-04.md`.
- This repo (TanStack Start + Vite + Nitro) is the AFRICA briefing/landing site deployed on Coolify; `npm run dev` needs `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` for the work host and only `browser_*` tools work (Playwright chrome missing). Details: `2026-12-30.md`.
- tailwind-merge drops a `leading-*` utility that precedes a `text-[<size>]` utility inside `cn()`; always put the size class before the line-height (or set line-height in CSS). Diagnosed by rendering computed styles into the DOM.
- Landing chapter headlines: `RevealText` wraps each word in `.africa-reveal-word` (inline-block, nowrap) so words never break mid-token; the size steps down when the longest word exceeds 13 chars.
- `agenciaafrica.com.br` (raiz) é DirectAdmin em `sobek.acquahost.com.br`, docroot `/domains/agenciaafrica.com.br/public_html`, **sem SSH e sem Node**: só PHP e arquivos estáticos. O site público é o build SPA (`BUILD_TARGET=static`): `_shell.html` sobe como `index.html` e o `.htaccess` cai nele para rotas desconhecidas; `api/*` responde 404 em produção. Publicar com `scripts/deploy.sh` (FTPS) — nunca sobrescrever `api.php`, `auth.php`, `admin_api.php`, `config.local.php` nem `.htaccess`.
- O `GITHUB_TOKEN` do sandbox é **somente leitura** em `reactflowbrasil-star/agenciaafrica-729a3beb` (403 no push); o usuário precisou fornecer um PAT clássico com escopo `repo`+`workflow` para publicar. Nunca gravar o PAT em arquivo.
- O sandbox não alcança 80/443 do host de produção (curl devolve "Empty reply"/SSL EOF e IPs de datacenter recebem desafio ALTCHA). Validar deploy baixando os arquivos por FTPS e comparando com o build local.
- Auto-deploy da raiz está ativo: push em `main` dispara `.github/workflows/deploy.yml` (testes → build `BUILD_TARGET=static` → FTPS). Secrets `FTP_HOST`/`FTP_USER`/`FTP_PASS` já cadastrados no repositório.
- `git push` neste sandbox precisa de `git -c credential.helper=` + URL com PAT, senão o credential helper do ambiente sobrescreve e o GitHub responde "Invalid username or token".
- A narração do intro agora usa `/audio/africa-narracao.mp3` local (md5 d5c45c46ccaf5bfde50837a7f949e378, 30,85 s, CBR 128 kbps); os cues de `src/lib/narration.ts` batem com esse arquivo (validado por detecção de energia com PyAV).
- Para medir sincronia de verdade: `playwright-core` + `executablePath: '/usr/bin/chromium'` (o playwright MCP não acha o Chrome) e remover o `[role=status]` do preloader antes de clicar em "Iniciar".
- SPA docroot is the root of `public_html` (there is no `public_html/stream`); `/stream/` resolves through the `.htaccess` SPA fallback.
- Sandbox IP can get blocked by the host (443 returns SSL EOF even for `sobek.acquahost.com.br`) while FTPS still works — verify a deploy by FTPS `LIST`/`RETR` of `assets/*` and grepping for the change.
- Intro bed is `public/audio/trilha.mp3`; `MUSIC_FULL`/`MUSIC_DUCKED` in `src/routes/index.tsx` are calibrated to it (-15.6 dBFS RMS) and every voice ducks then lifts it. Details: `2026-12-30.md`.
