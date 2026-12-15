# Research Studio assets and maintenance

Serve the repository root over HTTP and open `/studio/`. The room needs no build step or package installation. Edit `studio/index.html` and run `python tools/build_travel_atlas.py` to regenerate `studio/globe/index.html` after markup changes. The generated page opens the atlas directly. The legacy `/studio/#atlas` address still works.

## Room and controls

- `css/studio.css` defines the common dialogs, atlas, and letter layout. `css/studio-study.css` sets the room proportions and responsive controls. `css/studio-exhibits.css` styles the five linked exhibits.
- `js/studio.js` connects HTML controls, scene picks, keyboard input, dialogs, and browser history. Keep each object's `data-action` and its `hint.*` translation aligned with the mesh action. Eleven buttons below the scene provide keyboard and touch access. Hovering over a mesh highlights its button. Focusing a button highlights the corresponding object.
- `js/studio-scene.js` creates the perspective camera, interactive desk, and synthetic ECG. Picking uses the nearest eligible mesh. Keep decorative outlines, glows, and other effects out of the pick list. Desk surfaces should still block clicks on hidden objects.
- `js/studio-room.js` builds the walls, wood desktop, side monitors, spatial projection, and room lighting. `js/studio-furniture.js` builds the bookshelf and specimen cabinet. The book and hinged glass door move separately from the fixed furniture. `js/studio-sky.js` draws the Marina Bay panorama and animates traffic outside the window.
- `assets/studio/study.webp` is the room preview during loading and the fallback when WebGL is unavailable. Refresh it from the Room view after visual changes, keeping the canvas aspect ratio of 1536 × 804. The folded corner on the homepage uses a separate thumbnail, `assets/studio/desk-preview.webp`.
- With JavaScript available, the HTML object buttons and exhibit dialogs still work without the 3D scene. During WebGL context loss, the camera and height controls hide until restoration. With JavaScript disabled, the preview and email link remain available.

### Views and motion

The five camera buttons select Room (`room`), Bookshelf (`shelves`), Desk (`desk`), Archive (`cabinet`), and Bay view (`bay`). Clicking the window toggles between the bay and the full room. Camera buttons change the viewpoint. Selecting the bookcase or specimen cabinet opens the corresponding exhibit.

`js/studio-entrance.js` plays multilingual greetings before the camera pulls back to show the room. Skip, Escape, a direct atlas link, returning from the atlas, or reduced motion bypasses this sequence. `js/studio-animation.js` provides cancellable animations. The computer, globe, and envelope each have a camera flight. The projects panel follows the projected monitor bounds, and the letter opens from above. Cancel or Escape interrupts a flight. Closing a panel restores the selected view.

The standing desk moves between 75 and 115 cm. Hold the arrows with a pointer or hold Space or Enter on an HTML arrow. The height display switches presets and stops a moving preset. Release, cancellation, window blur, hiding the tab, opening a dialog, and losing the graphics context stop held movement. Attach objects that rise with the desktop to the `desktop` group. Keep the feet, leg sleeves, bookshelf, cabinet, and window fixed. Extend the inner columns without changing the camera pose or zoom.

Pause motion stops ambient animation while leaving explicit adjustments and camera controls available. Reduced motion starts the room paused, skips camera travel and preset movement, and retains hover highlights. Background tabs stop rendering and pause the Singapore clock. The shared clock uses `Intl.DateTimeFormat` with `Asia/Singapore`.

## Research exhibits

`js/studio-exhibits.js` renders five exhibits in `#exhibit-dialog`. Visitors can move between them using the numbered buttons or links in each exhibit. These illustrations, records, and expression fields are synthetic. They contain no patient data.

| Object | Action | Opened exhibit |
| --- | --- | --- |
| Left monitor | `pathology` | A simulated H&E section with pink fibres and violet nuclei, shown on a labelled glass slide with a magnified detail |
| Floating projection | `spatial` | Spatial transcriptomics with two simulated expression patterns and a tissue-only view |
| Right monitor | `ehr` | A fictional electronic health record with visits and linked observations across four dates |
| Specimen cabinet | `archive` | Slide drawer and cold storage with links to the section and spatial map |
| Bookshelf | `library` | Research notebooks exploring form, space, and time |

`js/studio-section.js` draws the tissue, the glass slide on the monitor, and both spatial patterns. Use the same specimen coordinates for all views. The pathology and spatial viewers share the field position and zoom level. Zoom from 1× to 4×, pan by dragging or using the arrow keys, and reset with the magnification readout.

## Other objects

- The central computer opens the HTML research projects. Keep its links and descriptions consistent with the homepage publications. The desk notebook (`notes`) opens research questions and the CV. The bookshelf (`library`) opens the linked exhibit collection.
- The circuit board (`board`) opens the ECG dialog (`signal`). Its adjustable and freezable trace uses synthetic Gaussian P/QRS/T components and performs no medical measurements.
- The keyboard opens a local navigation terminal. `help` lists `projects`, `globe`, `notes`, `email`, `pathology`, `spatial`, `ehr`, `archive`, `library`, and `clear`. It cannot execute shell commands.
- `js/studio-letter.js` folds the letter, seals the envelope, and animates the inline SVG pigeon. Visitors can drag the stamp or use the stamp button. Closing during animation keeps the draft in memory until the page reloads. Reduced motion skips the movement. Copying offers a selectable-text fallback. The final `mailto:` link URL-encodes the subject and body and addresses `xidong03@163.com`. The visitor reviews and sends the message in their own mail application. The site has no mail backend.

## Atlas and education

- `js/travel-globe.js` builds the atlas, stand, tilted meridian, pins, and controls. Both globes share a locally generated texture from `assets/studio/countries.geojson`. Nearby pins have separate heads with stems anchored to the place coordinates so Rome and Vatican City remain individually selectable.
- Clicking the desk globe opens the atlas. Drag, pinch, scroll, use the arrow keys or press `+` and `-` to change the view. Reset and Home return to Singapore. Select a pin or a place from the list to see a note and the album. Arrows and thumbnails select a photo. The print opens a full-size viewer with keyboard navigation. HTML place and gallery controls remain available without WebGL.
- `travel/` contains the author's 59 original photographs from 20 places, including three photographs of Warsaw. Only the selected album is requested and thumbnails load lazily. `tools/build_travel_atlas.py` maintains bilingual place names, countries, and approximate coordinates. For a new folder, add a metadata row to `LOCATIONS`. Rerun the builder after adding photos to regenerate `js/travel-data.js` and the direct atlas entry. Coordinates describe the city or region. The site infers no capture dates or trip narratives.
- `educationPlaces` in `js/studio.js` adds education notes for Singapore, Shenyang, and Dundee. Keep those notes, the homepage, and the bilingual catalog consistent. The author supplied `assets/img/logo/NUS.jpg` and confirmed the NUS PhD from 2027 to present, the two 2022–2026 Bachelor of Engineering degrees in Biomedical Engineering, the Northeastern University grade of 88/100, and First Class Honours at Dundee. The homepage uses CSS to handle the NUS logo's white margins while preserving all three logos' aspect ratios.

## Language and theme

The homepage and studio share `js/preferences-init.js`, `js/preferences.js`, and `css/preferences.css`. The preferences use `xw.theme` and `xw.language` in local storage. Changes still work within the page when storage is blocked. The palette follows the system until the visitor makes a choice. Both the room and globe lighting and the Marina Bay panorama respond to the selected theme. Keep room labels and hints in the shared catalog and exhibit content in the bilingual entries in `js/studio-exhibits.js`. Typed letters and terminal history retain their original text.

## Assets and credit

The room geometry, illustrations, signal animation, and interactions are original implementations for this site. [Zhuoyuan Li's studio](https://zhuoyuan.li/studio) provided visual inspiration. No code, models, or artwork from that website are included.

- **Three.js 0.180.0** comes from the [r180 release](https://github.com/mrdoob/three.js/tree/r180) via the versioned npm distribution on jsDelivr. The site serves `js/vendor/three/three.module.js` and `three.core.js` locally. The copyright belongs to Three.js Authors. The full MIT license is retained in `js/vendor/three/LICENSE`.
- **Natural Earth, 1:110m Admin 0 – Countries** is [public-domain geographic data](https://www.naturalearthdata.com/about/terms-of-use/). The [source GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson) was reduced to country names and geometry, with coordinates rounded to three decimals. The globe is decorative and unsuitable for navigation or boundary reference.

## Verification

Run `python tools/check_site.py` from the repository root. It checks both entry pages, local references, module dependencies, the Three.js license, camera and object buttons, translations, the shared exhibit dialog, map geometry, generated atlas markup, and the travel photo index.

1. On desktop and a narrow touchscreen, check all five camera views, window toggling, hover and keyboard focus, and each object's destination. Change height in a fixed view and confirm that the feet stay still. Close or cancel each camera flight and verify focus and framing.
2. Zoom and pan the tissue, switch between spatial patterns and the tissue-only view, then return to pathology and confirm the same field. Follow the record, archive, and notebook links in both languages and themes.
3. Check the ECG dial and freeze control, terminal commands, atlas deep links and history, pins, gallery controls, globe navigation, and Home. Test folding, editing, stamping, copying, and Unicode letter encoding. Inspect the mail link without launching a mail application or sending a message.
4. Repeat with reduced motion and paused animation. Test missing WebGL, context loss, and unavailable map data separately. Confirm that the preview and accessible controls survive 3D initialization failure.
