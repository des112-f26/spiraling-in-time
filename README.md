# Spiraling in Time

One spiral, three turns. Push back against time while your parents sink toward the center.

- **Upright · Hold on:** type the yellow letter (A S D F) to push back.
- **On its side · Second hand:** press each letter as the clock hand reaches it.
- **Upside down · Run-on:** type the words on the rim.

Turn the spiral with the buttons, keys 1 2 3, or by swiping across it. On phones, A S D F keys appear under the spiral; in Run-on, tap the spiral to open the keyboard.

## Files

```
index.html       the page (open this)
css/style.css    all page styles, including the responsive rules
js/core.js       rules: time, the pull, your parents, the three modes
js/shape.js      the 3D spiral, the camera, the four textures
js/draw.js       everything drawn on the canvas
js/game.js       input, turning, swiping, the game loop
favicon.svg      tab icon
.nojekyll        tells GitHub Pages to serve files as they are
```

All paths are relative. Fonts load from Google Fonts; without a connection the page falls back to system fonts.

## Publish on GitHub Pages

1. Create a repository and upload everything in this folder, keeping `index.html` at the top level.
2. Open **Settings > Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and save.
3. The site goes live at `https://<your-username>.github.io/<repository-name>/`.
