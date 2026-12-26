# muster

play it at https://cole-godfrey.github.io/cool-military-game/

a battle from history every day. you get one side's army as it stood that morning, draw it up on the field, give every unit its orders, and then watch the fight without being able to help. if it goes wrong, change something and try again. everyone gets the same battle on the same day.

there are 58 battles so far, from marathon in 490 bc to fox hill in 1950, and both sides of each can be played.

## run it

you need node 22 or newer.

```
npm install
npm run dev
```

then open http://localhost:5173. `?battle=waterloo&side=1` opens one battle and side, `?day=30` opens a given day. it works in chrome, safari and firefox, and it fits a phone screen.

`npm run build` puts the finished site in `dist`. it is all static files, so any web host will do. every push to `main` builds it and puts it on github pages. progress is kept in the browser and nothing is sent anywhere.

links to the game only show a picture in chats if the build knows its address: `SITE=https://example.com npm run build`. on github pages and vercel that happens by itself.

`npm test` checks the simulation and every battle.

## where things are

- `src/game/battles` has the battles: the field, both armies, the task and the text. to add one, write it like the others and add it to `index.ts`.
- `src/sim` is the fight itself. every soldier is simulated separately, 30 times a second, in a worker. the same setup always gives the same battle, on any computer.
- `src/world` builds the field, using the real shape of the land where the battle was fought.
- `src/render` draws it with three.js and hand-written shaders.
- `src/ui` is the screens, `src/audio` the sound.
- `tools` builds everything in `public/assets`: soldiers, horses, trees, ground, skies, music and sound effects. the source files it reads are downloaded into `raw`, which is not in the repo.

## difficulty

every side has a plan that is known to win. `npx tsx tools/sim/balance.ts waterloo` plays a battle a few hundred times, improves that plan, and sets how strong the player's army has to be so that a good plan wins and a careless one usually does not. the results are in `src/game/plans.json` and `src/game/odds.json`. leave the name out to do every battle, which takes hours.

## credits

the people, sounds, textures and maps this is built from are listed in [public/credits.txt](public/credits.txt).
