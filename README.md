# SpyBite

Hold off a swarm of pixel Claudes in a rooftop arcade shooter for one to four players. Each model family attacks differently. Model 7 keeps upgrading while you try to survive. Taunting the swarm makes it rush the whole room at double speed.

[Play in your browser](https://noclaude.pixerful.com/) · [Watch the 19-second gameplay clip](https://noclaude.pixerful.com/gameplay.mp4) · [Support SpyBite on Ko-fi](https://ko-fi.com/spybite)

SpyBite is an independent, fictional parody. The spying and dialogue are fictional. The optional taunt contains strong language.

## Play

Choose a nickname on your first visit. It is saved in your browser and used in multiplayer. Click your nickname on the title screen to change it.

- Aim with the mouse or tap. Hold to keep firing.
- Press **R** to reload. Ten kills charge your **Space** EMP.
- Press **T** or tap **Taunt** to double enemy speed for five seconds.
- Choose **Multiplayer** to create a room. Share its link or room code with friends.
- Choose **Share Score** from the pause or results screen to export a score card.

## Run from source

Install Node.js 18 or newer. Then run these commands in the repository folder.

```sh
npm ci
npm start
```

`npm ci` installs the versions pinned in the lockfile. `npm start` builds the game and starts the multiplayer server. Open <http://127.0.0.1:58432/>. Friends on your local network can join through the room's invite link.

Run `npm run build` to generate `outputs/SpyBite.html`. Open that file directly for offline play. Run `npm test` for the arena and taunt checks. With the `zip` command installed, `npm run package` builds the single-file launcher and offline multiplayer ZIP.

The client rendering and controls live in `src/`. Browser audio clips live in `src/audio/` and `src/vox/`. The room server, arena simulation and leaderboard are in `src/online/`.

## License

The original SpyBite code and game assets are source-available under the [MIT + No Claude License (MITNC-1.0)](LICENSE). The license grants MIT-style permissions and excludes Anthropic and the parties described in Section 2.

Third-party dependencies retain their own licenses. See [third-party notices](THIRD-PARTY-NOTICES.txt). Referenced trademarks and likeness rights belong to their respective holders. The artwork is drawn by the game code, and the soundtrack and synthetic voice clips are included as audio assets.
