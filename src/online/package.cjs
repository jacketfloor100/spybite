'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),esbuild=require('esbuild');
process.chdir(__dirname);
cp.execFileSync(process.execPath,['../build.cjs'],{stdio:'inherit'});
const src=['world','models','game','boss'].map(k=>fs.readFileSync('../'+k+'.js','utf8')).join('\n');
const out=path.resolve('../../outputs'),dist=path.resolve('package');
fs.mkdirSync(dist,{recursive:true});
const noticeFiles=['LICENSE','THIRD-PARTY-NOTICES.txt'];
const license=noticeFiles.map(file=>fs.readFileSync(path.resolve('../..',file),'utf8')).join('\n\n');
const result=esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['./server.cjs'],bundle:true,platform:'node',target:'node18',write:false,define:{PACKED_SOURCE:JSON.stringify(src),'process.env.WS_NO_BUFFER_UTIL':'"1"','process.env.WS_NO_UTF_8_VALIDATE':'"1"'},banner:{js:'/*!\n'+license+'\n*/'}});
const code=result.outputFiles[0].text;
const mac='#!/bin/zsh\ncd "${0:A:h}" || exit 1\nexport PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"\nif ! command -v node >/dev/null; then\n  echo "Install Node.js 18 or newer on the host Mac to play with friends."\n  exit 1\nfi\nif [[ ! -f SpyBite.html ]]; then\n  echo "Keep SpyBite.html beside this launcher."\n  exit 1\nfi\nif curl --fail --silent --max-time 1 http://127.0.0.1:${PORT:-58432}/league | grep -q \'"rows"\'; then\n  echo "SpyBite is already running at http://127.0.0.1:${PORT:-58432}/"\n  exit 0\nfi\necho "Keep this window open to host games. Press Control-C to stop."\nexec node - <<\'SPYBITE_HOST_SOURCE\'\n'+code+'\nSPYBITE_HOST_SOURCE\n';
fs.writeFileSync(path.join(dist,'server.cjs'),code);
for(const file of noticeFiles)fs.copyFileSync(path.resolve('../..',file),path.join(dist,file));
for(const dir of [out,dist]){
 const launcher=path.join(dir,'Start SpyBite.command');
 fs.writeFileSync(launcher,mac);fs.chmodSync(launcher,0o755);
}
fs.copyFileSync(path.join(out,'SpyBite.html'),path.join(dist,'SpyBite.html'));
fs.writeFileSync(path.join(dist,'Play.txt'),`SPYBITE   /   CLAUDE EVOLUTION
==============================

Play alone
Open SpyBite.html in a browser for the offline campaign.

Host a league game
Use one computer with Node.js 18 or newer on your local network.
On a Mac, double-click Start SpyBite.command.
On other systems, run "node server.cjs" from this folder.
No npm installation is needed. Keep the host running while you play.
Open http://127.0.0.1:58432/ in the host browser.

1. Choose Multiplayer, pick a unique nickname and select Create Room.
2. Friends on the same network can scan your QR code or open the
   copied invite link. They need only a browser. They can also use
   the five-character room code from the host's LAN game page.
3. Select Start Match for 2–4 players. Start Solo lets you play a
   ranked game while alone. Other players must join before you start.
4. Hold click or touch to shoot. R reloads. Space fires your EMP.
   Press T or tap Taunt to shout "Fuck Claude!" Everyone hears it.
   All Claudes charge or scan twice as fast for five seconds of combat.
   The owner gets angry too. The whole room shares one rage timer.
   Claude answers with a random comeback. Everyone hears the same line.
   Use Jukebox > Random Line to preview all 29 clips in shuffled order.
   Everyone shares health. Ammo, charge, and scores are individual.
   Escape opens the match menu. The online match continues.
5. Choose League on the home screen for rankings. Each nickname's
   best room score counts. SEED marks fictional starter scores.
   The offline campaign has its own personal best.

Share a score
Choose Share Score from the pause menu, Game Over or Round Over.
Pick Post or Story, edit the caption and select your app. Browser
links pass text. Add the saved PNG to include your score card.
On supported devices, choose Instagram in the share menu. Otherwise
save the Story PNG and upload it manually. No post is automatic.
Co-op cards use your own kills. Boss-only cards count scan eyes.

Enemy tactics
An approaching Claude looks closer. Newer models keep the same body size.
Instant flashes blue before a dash. Hit Haiku to stop its sidestep.
Sonnet attacks in linked pairs. Take out one to stun the other.
Shoot Opus's two gold locks to break its shield in just two shots.
Hit Gov twice while its laser charges. Shoot the spy marked by Mythos
to prevent a health drain. The real Fable casts a shadow.
Model 7 is immortal. Its eyes drift from Model 8 onward. Starting at
Model 9, blue armor takes an extra hit. Model 10 adds paired volleys.

Scores persist in scores.json beside the launcher. Use the same name
to improve your score. Nicknames are local and have no sign-in.
The server listens on this computer and its local network only.
Press Control-C in the host terminal to stop it.
`);
const zip=path.join(out,'SpyBite-Multiplayer.zip');
cp.execFileSync('zip',['-q','-X',zip,'SpyBite.html','server.cjs','Start SpyBite.command','Play.txt',...noticeFiles],{cwd:dist});
console.log('Host bundled, size',code.length);
