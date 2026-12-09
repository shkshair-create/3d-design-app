# 3D Design App

A small browser app for building 3D characters and objects by hand. You add shapes
and simple figures, move, turn and stretch them, change colours, and save the scene.
It is a first version: it works offline once it is running, and it does not use AI.

## How to run

You need Python 3 (or any other simple web server) and a modern browser such as Chrome,
Edge or Firefox.

1. Open a terminal in this folder (the one that contains `index.html`).
2. Start a local server:

   ```
   python3 -m http.server 8000
   ```

   On Windows, use `python -m http.server 8000` or `py -m http.server 8000`.
3. Open <http://localhost:8000> in your browser.

Opening `index.html` by double-clicking usually does not work, because browsers block
the scripts from loading that way. The server step is needed once per session.

No internet connection is needed to run the app. The 3D library (three.js, MIT licence)
is included in the `vendor/` folder.

## What works now

- **Add shapes:** cube, sphere, cylinder, cone.
- **Add a figure:** a simple person made of a body, head, two arms and two legs. Each part
  can be selected and changed on its own.
- **Move, rotate, scale:** pick a mode with the Move / Rotate / Scale buttons, or with the
  keys W, E and R, then drag the arrows, rings or boxes on the selected object.
- **Select:** click a part in the 3D view, or pick it from the Scene list. Esc clears the
  selection. "Select whole figure" selects the figure as one object.
- **Colour:** change the colour of the selected part. If a whole figure is selected, the
  colour changes all of its parts.
- **Size:** type X, Y and Z sizes in the Selected panel (1 means the original size).
- **Name:** rename any selected object.
- **Delete:** the Delete button or the Delete key. A figure with no parts left is removed too.
- **Save scene:** downloads `design-scene.json` with everything in the scene.
- **Load scene:** opens a scene file saved by this app. A file that is not a valid scene is
  refused and your current scene stays as it is.
- **Export 3D file:** downloads `design.glb`, a standard 3D file with the colours kept.
- **New empty scene:** clears everything, after asking you to confirm.
- **Controls in the view:** drag empty space to turn the camera, scroll to zoom.

## What is left out (for now)

- OBJ export. GLB covers the same need and keeps colours, and OBJ would lose them.
- Undo and redo.
- Making new shapes inside an existing figure. Added shapes always start as separate objects.
- Editing a figure's shape: its proportions can be changed part by part, but the figure
  layout is fixed.
- Textures, materials other than plain colour, and lighting controls.
- Automatic saving. Use Save scene to keep your work.
- A layout for phones. It is made for a laptop or desktop screen.

## Files

- `index.html`: the page and the panels.
- `style.css`: the look of the page.
- `app.js`: the app itself (adding, selecting, editing, saving, loading, exporting).
- `vendor/three/`: three.js and the add-on tools it uses, with its licence file.

## Testing done

Checked in a headless Chromium browser: adding each shape and the figure, selecting from the
list and by clicking in the view, recolouring one part and a whole figure, changing size,
deleting a part, saving, starting a new scene, loading the saved file back, refusing a bad
file, exporting a GLB file, and no errors in the console during the run.
