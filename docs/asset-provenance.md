# Asset provenance

## Independent static anatomy study

`public/models/teddy-study.glb` and the editable master in `outputs/Teddy-character-review` use the MakeHuman Community MPFB core base and MakeHuman system assets, explicitly released under CC0. These are separate from the original Casual Walker and rejected v1 asset. Software and asset licensing are distinct; MPFB code is not incorporated into the web application.

Primary asset pack: https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html

Primary asset license explanation: https://static.makehumancommunity.org/about/license.html

Local tools: MPFB source https://github.com/makehumancommunity/mpfb2 and Blender 4.5.9 LTS from Blender's official download server. Face landmarks were estimated locally with MediaPipe Face Landmarker: https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker . These estimates constrained an approximate morph fit; they do not establish an accurate scan or digital double.

The neutral supplied photograph contributes a face-only texture patch baked into a CC0 skin atlas. Full private photos/video remain outside public web assets. CC0 eyes, eyebrows, short02 hair underlayer, male_casualsuit06 and shoes01 were fitted to the new base; generated mesh fibres supplement the hair underlayer. Source clothing logos were removed from the local derived texture. Hair, face, clothing and rig remain separate in the Blender master. No Guillaume mesh, texture, animation or other artwork was downloaded or reused.

This study used local computation, with no paid fal job. It remains below the requested photographic quality benchmark and has no new locomotion clips.

## Supplied character

`casual-walker-v1-lod0.glb` from the exact Downloads path supplied by the user. Copied intact to `public/models/casual-walker-original.glb`. Its attachment did not include a license document. This prototype remains local. The original mesh, UVs, weights, rig and four clips form the basis of the custom asset.

Original data: 19,731 exported vertices, 27,997 triangles, one material, a 55-joint skeleton, idle/look_around/walk/wave. Texture maps: 2048×2048 base color, 1024×1024 tangent normal, 512×512 packed roughness. Original delivery uses EXT_meshopt_compression, KHR_mesh_quantization and KHR_texture_basisu.

## Additional motion

Quaternius Universal Animation Library, Standard, CC0 1.0.

Primary license and pack page: https://quaternius.com/packs/universalanimationlibrary.html

The original Standard GLB was retrieved unchanged from the documented mirror at https://github.com/WaviestSun/atelier-packs/releases/tag/characters-1 and checked against its published SHA-256, 69591853d817488edaa8fd9bf8fc1d821eaeaf789f8627b3cd23b41c4ed67997. License text is in `docs/licenses/quaternius-CC0.txt`.

Only Jog_Fwd_Loop and Sprint_Loop motion was retargeted. The library mannequin is not part of Teddy's runtime asset. Bone directions, rest-pose differences and segment lengths were accounted for offline, and horizontal root translation was removed.

## Photography

18 photographs downloaded directly from the image URLs exposed by Teddy's live select-works page, with a server-side 1500px width request. `lib/photographs.ts` retains each original source URL. None were synthesized, replaced with stock imagery, or cropped to a standard aspect ratio. The image files and their original compositions remain intact.

## Fonts

Andale Mono 400: the exact custom font URL in Teddy's Squarespace page. Aktiv Grotesk Extended 700: the face declared by that site's public Typekit configuration. The local files preserve the prototype's typography. The Adobe font remains copyrighted; local prototype use does not establish a new publication or redistribution license.

## Likeness references and derived textures

The supplied four photographs and IMG_1285.MOV were used as likeness references. Video frames were inspected locally for frontal anatomy, nose/jaw profile and back-of-head curl volume. Original private reference photos and video were not added as public web assets.

Two derived texture assets were created with the built-in ImageGen tool, not a separate paid external 3D service:

- `public/textures/teddy-neutral-reference.png`: neutral frontal facial reference, derived from the supplied photographs. A fitted, feathered face albedo is embedded in the model. It is a generated approximation of likeness, not recovered scan data.
- `public/textures/teddy-curl-atlas.png`: transparent hair-card atlas guided by a locally inspected video frame.

Prompts and processing notes are in `docs/character-notes.md`. No Guillaume artwork, character mesh, rig, texture or animation was used.

## Realism v3 and chest correction

The v3 master retains the CC0 core anatomy, short02 hair underlayer, fitted male_casualsuit06 clothing and shoes01. Loose photographic hair cards were authored locally. Rejected downloaded hairstyle experiments remain only in work and are absent from the delivered master. Generated portrait, scalp, curl-card and garment atlases were produced with built-in ImageGen; no Fal job was submitted. Local projection and UV processing fit those surfaces to the approximate geometry. Original private references remain outside public assets.

Quaternius CC0 provides shuffle, crouch, talk and jump source motion. The current idle is authored locally from the relaxed static fitted pose, with subtle chest/neck/arm breathing and fixed hips/legs. Walk and jog come from the official Three.js Soldier example, and Samba from its official FBX example, retargeted to Teddy. Their source meshes are discarded. Wave derives from the supplied original GLB. Raw example animation assets remain in work; the local model contains only retargeted clips.

Primary animation sources: https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/Soldier.glb and https://github.com/mrdoob/three.js/blob/dev/examples/models/fbx/Samba%20Dancing.fbx . Mixamo project-use FAQ: https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html . This local prototype has not been published.

The finalization pipeline applies the chest shape/weight correction reproducibly, and the browser optimizer explicitly binds hair alpha textures to glTF base-color slots to avoid the previous white-hair export defect.

The later walk revision uses the existing Soldier walk as timing/reference, recenters source rotation offsets onto the fitted neutral pose, and adjusts stride, cadence, knee poles, hand relaxation, foot roll and sole contact locally. No new downloaded motion or paid generation was used. The fist reference blended partially into relaxed walking fingers comes from the existing CC0 Quaternius idle. Other clips retain their earlier provenance.

Guillaume's public website (https://www.bguillaume.info/) was revisited visually for the arm/fluidity revision: walking, relaxed arm carriage, and directional reversal. No assets or motion data were downloaded or reused. The arm hinge/wrist/finger correction is authored on Teddy's existing rig, with existing source timing retained. The runtime walk receives periodic cubic interpolation offline. Other clips' durations remain unchanged.

## Full-body walking source revision

The later soft-contact walk uses only the animation from the official Three.js Xbot.glb example: https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/Xbot.glb . The raw example remains under work/realism-v3, outside public assets. Its model, materials and skeleton are not redistributed with Teddy. Relative full-body joint motion is calibrated and retargeted to Teddy, with shorter steps, reduced swing clearance, softer contact, relaxed arm/wrist adjustments, level gaze and periodic smoothing. This replaces the previous Soldier-timing/authored walk; the jog retains its earlier Soldier source. Other clips retain their documented provenance. Existing Mixamo project-use FAQ: https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html . No Guillaume assets were used; nothing was deployed.


## Desert and skywriting background (2026-12-03)

Ported from the user-supplied `teddy-skywriting-handoff.zip`. The original landscape geometry, shaders, textures, seeded placement, depth-tested smoke, handwritten paths and 2.4s approach + 23.5s writing + 3.8s exit are retained. Embedded textures were extracted byte-for-byte into `public/skywriting`; plant vertex payloads remain in `plants.json`. The handoff did not identify upstream licenses for the embedded desert assets. This remains a local prototype.

The missing Cessna was retrieved from the provider URL embedded in the handoff: https://theflightplaybook.com/assets/models/c172.glb?v=e0f7782552 . Original GLB retained unchanged at `public/skywriting/c172.glb`. Its glTF copyright reads “C172P team and original contributors; GPL-2.0; see CREDITS.md”. Supplied aircraft attribution is retained at `public/skywriting/aircraft-credits.txt`; provider credits: https://theflightplaybook.com/credits/ . No external requests are needed at runtime; the application uses its installed Three.js importer.

The port replaces standalone global wheel/pointer/key listeners with an independent scene clock; navigation input remains owned by the portfolio. Pause, speed, direction, opacity and smoke density connect to existing background controls. Reduced motion shows a still desert and completed signature. The handoff's proposed volumetric-smoke refinement is future context, not part of this background port. Existing point-sprite smoke and camera-relative flight choreography remain.

## Photo-referenced beanie, mouth and shared torso correction (2026-12-03)

The folded beanie shell and raised wool knit are authored locally. Its form and taupe/brown colour follow the supplied waterfront/camera photographs. A small wool-only patch from the waterfront hat contributes the derived repeating albedo/normal texture. Original private photographs and face/video reference files remain outside public web assets. Hair crown/fringe surfaces are tucked under the hat, with complete hair backups hidden in the editable master.

The lip patch now derives locally from the user's supplied neutral photograph, feathered into the existing generated/CC0 skin atlas with illumination matching. Other facial texture regions are retained. The separate teeth_shape01 mesh and teeth.png enamel/gum texture are from the MakeHuman system asset pack under the explicit CC0 headers in their source files. No new media generation or paid Fal job was used for this revision.

Jog, Wave, Shuffle, Samba, Jump, Crouch and Talk retain their earlier motion sources. Their constant retarget rest-direction offsets are corrected locally against Teddy's fitted anatomical bind pose. No new external motion assets were downloaded. The latest Walk, Idle and Pose curves are preserved unchanged.

The final hat variant hides the loose curl-card object and trims front/temple alpha fragments from the short02 underlayer. Full hair sources remain in the editable master; only short ear/nape hair appears in the browser asset. The final raw-asset helper preserves all supported material extensions and normalizes any legacy 30fps time accessors to the intended 60fps cadence. Final motion validation reads the optimized runtime GLB.

## Door portal, trailhead and story (2026-12-03)

The new white door, frame, panel mouldings, hardware and double-arrow timber sign are authored locally in Three.js geometry. The sign lettering/grain uses a locally authored canvas texture. No third-party door model, generated raster asset or paid media job was used.

`public/world/desert-backdrop-2k.hdr` is an area-resampled 2048×1024 derivative of the existing 4K environment. The 4K source and prior attribution are retained. Existing terrain, vegetation, photography, aircraft and character sources are unchanged. Story chapter descriptions are new thematic exhibition copy, not asserted biographical facts; existing project names, source photography and case-study credits remain intact.


## Current playable world upgrade (2026-12-03)

This supersedes the earlier retained-skywriting presentation description. The runtime now uses Poly Haven CC0 Namaqualand Cliff 02, Rocky Trail 02, Rogland Sunset and Rogland Clear Night. Exact sources, processing, dimensions and license notes are retained in world-landscape-sources.md and world-sky-sources.md. Sunset is a local colour grade; Night contains photographed stars/Milky Way from the same location. No paid generation was used.

The existing C172 asset/license remains intact; its new banked world-space flyby is authored locally. The oversized handwritten smoke is no longer part of the playable world. FilmCamera.tsx and DirectorsChair.tsx are locally authored procedural props, documented in CINEMA-PROPS.md. The headlamp and field colourway are authored locally; no new private reference images were uploaded or published. The field colourway preserves the current garment geometry and skin weights.

Clean photograph derivatives are rebuilt from the existing original masters. Captions/gradients are absent, and only the uniform white mats on teddy-00 and teddy-18 are trimmed; their photographic content is retained. Original masters and public source JPGs are untouched. Dimensions and exact mat removals are in clean-photo-resolution.json.

## 2026-12-03 homepage/story and Tedaverse landmark

WelcomeSign.tsx is locally authored procedural cabinet, support, starburst, letter-can and marquee geometry with canvas lettering and radial lamp halos. Its visual reference is the user-supplied roadside welcome-sign screenshot at /tmp/tedaverse-reference.iNBIv5iN/tedaverse-las-vegas-reference.jpeg. The screenshot is not embedded in the website. No Las Vegas/Nevada text or source logo is used. The new About clusters reuse the already documented Poly Haven Namaqualand boulder scan (13,172 triangles; native bounds about 2.53 × 0.88 × 1.23 m), with fixed placements, restrained proportion variation, buried feet and shared collision. No new external asset was downloaded. The lookout uses the existing clean Storm on the road photograph, timber material and scanned stones. User likeness-reference photos and video remain outside this story/environment pass.

## Story-trail expansion, 2026-12-03

The 101 Gallery sources are the ordered images from Teddy’s public select-works page (first 101 portfolio images, excluding the three related-project cards). Each added file in lib/gallery-extra.json retains its original source URL. Clean 2500 px/640 px WebP derivatives are used in the world. The original 18 source JPEGs are retained. The six chapters and sequence labels are editorial labels, not claimed original photograph titles.

The 19 project frames and the local 64-second Leatherman film derive from the public Ford x Google, Leatherman, Keen and Grivel pages at teddybanker.me. Per-image caption observations were written after reviewing those images. Role/brief/credit data stays grounded in those source pages; no new shoot biography is asserted. work/story-v2 retains the source HTML, ordered URL manifests and contact sheets.

Ford Bronco 1970.stl and cessna-172.stl were supplied by the user. Originals in Downloads are unchanged. Local Blender derivatives assign PBR material regions and decimate/meshopt-compress the supplied geometry. The Cessna printing support was removed and the wing plane levelled. Sources/processing reports: work/story-v2/prepare-vehicles.py, final-cessna.py, vehicle-report.json, cessna-final-report.json; final browser compression: scripts/optimize-world-vehicles.mjs. Material regions are locally authored interpretations; they are not scanned factory materials. The Bronco is a 1970 set piece and not claimed to be the actual modern shoot vehicle.

Neon letter tubing derives from outlines of the already bundled Aktiv font; the existing Andale font was converted locally to TTF for the SDF trail type. No new font source was introduced. Fireworks are procedural Three.js particles. Desert ambience is a locally synthesized Web Audio wind/insect soundscape, not a location recording. No paid generation service was used for this pass.

The Leatherman in-world poster is a locally extracted frame from the same 1440×1080 film, so the projection retains its native 4:3 ratio. The original portrait project poster remains in the traditional case study. The supplied-source dimensions and final optimized models were checked locally; both STL files remain unmodified.

## Supplied ship and About reading stops — 2026-12-03

The user supplied `/Users/loganmacair/Downloads/design_a_300mm_long_v_0208210617_texture.stl` for the About ending. Its SHA-256 is `89614f1284f4ccf7dd4d5ed027f838e20cf2e84c2ccda426634c0f44770dbf57`. The Downloads original is unchanged. The STL contains 99,768 triangles and no UV textures or material palette. `work/ship-ending/prepare-ship.py` preserves its hull, oars, shields, dragon heads and sail, normalizes it to an 18m scene length, and assigns locally interpreted oak, bronze and flax/red sail regions. The browser derivative is `public/models/teddy-story-ship.glb`, meshopt-compressed to about 666 KiB. The editable Blender master, geometry report and inspection renders remain under `work/ship-ending/`.

The sheltered water and its ripples are authored shaders and terrain shaping, not a downloaded ocean asset. Model rocking, camera settling and water time are separate from travel state and disabled for reduced motion. Existing public Montana river, camp, cowboys, bouldering, waterfall, Ford and Grivel photographs, plus the existing Leatherman film, supply the About story media. No private likeness media or new external download is embedded in this pass. These images illustrate Teddy's existing public copy; the Viking ship is a thematic installation, not asserted biographical history.

## December 3, 2026 — shaped salon frames and supplied tank

ArtFrame/frame-geometry are locally authored extruded mouldings, liners, beads and picture lamps. Oval, arched, scalloped, octagonal and rectangular photographs use the same aperture geometry as the frame; UV cover crops preserve proportions and fill the shape. No rectangular inset remains inside curved frames. Gallery captions are authored visual observations from the existing public portfolio contact sheets; they are editorial exhibition labels, not claimed original titles, locations or quotes from Teddy. Project copy/credits remain in work-story.mjs.

The neon/enamel sign now reads Welcome to the Teddyverse. Both physical lettering layers are generated from the existing documented Aktiv font outlines by work/story-v2/neon.py. The roadside reference remains a design reference only; its bitmap is not embedded.

User supplied `/Users/loganmacair/Downloads/Tiger1EFullNoTubing.stl` (88,538 source triangles). scripts/prepare-tank.mjs produces public/models/tiger-1-supplied.glb: 1,519,476 bytes, Y-up, -Z forward, approximately 3.25 W × 2.62 H × 7.71 L metres. The original STL is untouched; its geometry is retained, welded and meshopt compressed. Olive steel and dark running-gear vertex colors are locally authored, with no downloaded textures or added insignia. Source measurements are in work/tank/inspection.json. The tank's loop, clearance, paired shallow sand-impression geometry and bounded instance pool are local code. The marks are surface relief imprints, not a persistent terrain simulation. The STL does not provide separate animated track/wheel parts, so this pass does not claim a mechanically rigged tread system.

No new paid generation, external media upload or deployment was used for this pass. Supplied Bronco/Cessna originals remain untouched.

Small repeated boulders now use public/world/boulder-small-lod.glb (36 KiB), derived from the already documented CC0 boulder by scripts/prepare-boulder-lod.mjs. This file contains simplified geometry/UVs only and borrows the existing full scan's material in the renderer. Nearby large boulders retain their detailed geometry. No new external asset was fetched.

## December 4 — moving Tiger running gear and entrance shot

The supplied static Tiger's original upper hull is now separated by scripts/prepare-tank-rig.mjs. public/models/tiger-1-running-hull.glb is a 519,368-byte derivative with 36,062 upper-hull triangles and crease-aware normals. The original STL and full supplied GLB remain unchanged. The frozen lower running gear is removed from this derivative and replaced by locally authored interleaved road wheels, sprockets/idlers, hubs, dished rims, hinge pins and 200 instanced steel tread links. Wheel angle and tread phase use actual per-side travel, including differential turning; the motion is not baked into the original STL. A small deterministic locally authored grain/scratch texture supplies PBR color, roughness and bump variation. No scanned or downloaded tank texture is claimed. See work/tank/rig-inspection.json.

The one-time entrance camera follows the existing supplied Cessna overhead, settles onto a left-to-right tank crossing, and returns to the trailhead. The independent tank then follows the existing background circuit. Shared corridor reservations clear the exhibits and scanned boulders. The tank's support plane samples its full footprint rather than only the center slope. Bounded sand marks remain shallow surface geometry, not deformable soil; this is a local visual vehicle rig, not a rigid-body suspension or track-tension simulation. No paid generation or external upload was used.


## December 4 — local music, signs, shoot decals and fireworks

The user-supplied Leo Rojas - El Condor Pasa (Videoclip).mp3 is copied unchanged into public/world/audio/el-condor-pasa.mp3. Street-sign sheeting, aluminium geometry, glow particles and synthesized firework audio are authored locally. Bronco side decals are canvas/vector drawings informed by public/world/projects/ford-x-google-0.webp: Ford oval, Google Maps wording, TAKING STREET VIEW OFF-ROAD and yellow Pegman. They are reconstructed artwork, not extracted photo textures. Existing supplied vehicle/ship geometry and Downloads originals remain untouched. No external image generation, paid assets or upload was used.


## December 4 — clean Bronco wheel assemblies

The original source GLB is decoded locally, seam vertices are welded, and two exact cylindrical wheelwell booleans remove the damaged road-wheel surfaces. The separate body derivative is public/models/ford-bronco-shoot-body.glb. Measured axle centres are z=-0.91 and z=1.295m, with road wheel centres at y=0.52m and x=±0.845m. BroncoWheels.tsx supplies four smooth lathed rubber tyres, bounded instanced tread blocks, perforated metal rim faces, recessed hubs and fasteners. Body normals are balanced and paint highlights softened. work/refine-bronco-body.py and work/compress-bronco-body.mjs reproduce the final derivative; work/bronco-body-boolean-report.json records geometry counts. The earlier centroid-removal script is an intermediate experiment, not the final body. Downloads STL and the original supplied GLB remain unchanged.

## December 4 — supplied ambient models and emoji radio

The supplied 32-tractor.zip, 33-gltf-wolf.zip and 70-a380.rar were extracted as model data under work/. Downloads originals remain unchanged. work/prepare-ambient-assets.py imports the tractor FBX and reads the A380 .blend with automatic scripts disabled. The tractor retains its atlas and separate road wheels, normalized to 5.2m length. The A380's original mirror/subdivision modifiers are evaluated before normalization to a 79.8m wingspan (75.8m length, 23.3m height), retaining supplied Swiss livery artwork. work/prepare-wolf-and-pack.mjs preserves the supplied skinned wolf's Walk/Idle clips, removes its presentation floor and unused clips, resizes fur textures and meshopt-compresses all three browser derivatives. Browser files are tractor-supplied.glb, wolf-supplied.glb and a380-supplied.glb. Tractor lamps, ground routes and aircraft navigation lights are locally authored. No external generation or asset upload was used.

User-supplied MP3s are copied unchanged into public/world/audio/. The radio exposes only station emojis, with accessible genre labels. The flute station loops one recording; guitar, rap and reggae repeat their two-track playlists, and house repeats its four-track playlist. File names in source/provenance identify the supplied media; song titles are not displayed in the radio. The newly supplied files are Hey Gypsy, Country Relaxin', the Yung Lean recording, peaceful³, the Michael Bibi recording, Odd Mob & OMNOM HYPERBEAM, the Thievery Corporation recording, and the Eli & Fur recording. Existing mute, tab-visibility handling and film ducking remain in effect. Playback begins through a user gesture.

The supplied Germán Montero MP3 is copied unchanged to public/world/audio/world.mp3 (SHA-256 verified). It loops in the 🌎 world-music station; the radio displays only the emoji, with an accessible genre label. The Downloads original remains unchanged.

The supplied THIRD WORLD recording is copied unchanged to public/world/audio/reggae-2.mp3 (SHA-256 verified) and follows the existing reggae recording in the repeating 🌴 playlist. No song title is shown in the radio.

The supplied Ewediny.mp3 is copied unchanged to public/world/audio/world-2.mp3 (SHA-256 verified). The 🌎 station repeats the existing world recording followed by this recording; visible controls remain emoji-only. The Downloads original remains unchanged.

The supplied Deadmau5 x ODESZA / GRiZ & Wooli recording is copied unchanged to public/world/audio/house-4.mp3 (SHA-256 verified), completing the four-track repeating 🪩 playlist. The radio remains emoji-only and the Downloads original is unchanged.

## December 4 — progressive startup derivatives

Original full character and scenery assets remain intact. work/startup/prepare.mjs creates teddy-world-start.glb with the same mesh, skin and exact pose/idle/walk/jog curves, using resized browser textures. Other action curves are preserved in teddy-world-actions.glb and fetched on the first action. work/startup/cowboy.mjs creates teddy-cowboy-start.glb from the existing cowboy geometry/rig and copies the exact current locomotion curves by bone name. Curve-level tests compare every input/output sample with the original, including the periodic cubic walk tangents. This changes loading and texture delivery, not the unapproved likeness or motion design.

The small scenery GLBs retain their geometry and initially use smaller embedded textures. work/startup/extract-detail.mjs extracts the original full-resolution material images unchanged; WorldMaterialDetail restores those maps progressively without loading duplicate geometry. Vegetation materials have explicit stable names via work/startup/name-vegetation.mjs. The original 4K day/sunset/night panoramas are used for the finished sky; only the selected full panorama is requested, with a small initial image while it loads. Full terrain maps upgrade independently. Reduced initial texture sizes are not the final background quality.

Homepage image derivatives are generated locally from the existing public photographs by work/startup/home-images.mjs and served with responsive srcsets. The immediate door placeholder is a locally authored SVG matching the existing two-panel white door. No new likeness imagery, external media upload or asset generation service was used.

The supplied Gunna recording is copied unchanged to public/world/audio/rap-3.mp3 (SHA-256 verified). It is the third rap recording and participates in the complete fourteen-recording radio rotation and shuffle bag. No song title is shown in the radio.

The supplied STRFKR recording is copied unchanged to public/world/audio/guitar-3.mp3 (SHA-256 verified). It is the third guitar recording and participates in the complete fifteen-recording radio rotation and shuffle bag. Visible controls show only emojis and genre/action hints.

The supplied Empire Of The Sun / Bruno Be recording is copied unchanged to public/world/audio/house-5.mp3 (SHA-256 verified), as the fifth house recording and part of the full sixteen-recording rotation/shuffle. The Downloads original remains unchanged.


## December 4 distance atlas and cowboy fit

The 351KB distance atlas is assembled locally from the existing 101 public portfolio previews; it adds no external imagery. Nearby/inspected displays retain their original higher-resolution files. Cowboy hat geometry alone was fitted lower, narrower and forward on the existing head; materials, skinning and all motion curves are preserved. Private source photo/video references and native work files are excluded from the publish checkout.
