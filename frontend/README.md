# Vue 3 + Vite

This template should help get you started developing with Vue 3 in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Learn more about IDE Support for Vue in the [Vue Docs Scaling up Guide](https://vuejs.org/guide/scaling-up/tooling.html#ide-support).

## Contact form

Copy `.env.example` to `.env.local` and set `VITE_CONTACT_EMAIL` to the address that should receive contact messages. The form opens the visitor's default email app with the message filled in; it does not send automatically.

## Anatomy image library

The Images page reads `src/data/anatomyImageAssets.json` and serves its files locally from `public/images/anatomy/` and `public/assets/anatomy/`. Each image entry includes its source page, creator attribution, and license; the image viewer displays those details.

The image detail popup uses the project's local male and female GLB models. Every structure in `components/openAnatomyCatalog.json` has one image mapping in `src/data/anatomyStructureImageMap.json`; clicking a structure in the 3D view switches to its mapped local photo and focuses that structure. Structure-specific photos are used when available, with labeled system-overview references for the remaining structures. Joint selection uses the existing anchors from the local structure catalog. The thoracic cage reference maps to the ribs, sternum, and available spine/pelvis nodes; costal cartilages and intervertebral discs shown in that image do not have separate selectable meshes in the local GLB.

The Wikimedia collector writes review data and downloaded files under `public/data/anatomy/` and `public/assets/anatomy/`. After collecting images, merge them into the Images page catalog with:

```powershell
python -m pip install requests pillow
python scripts/collect_anatomy.py --contact you@example.com --target 8
node scripts/merge-collected-anatomy-images.mjs
```

The collector target is per system. Use a contact address or URL in `--contact` for Wikimedia's User-Agent requirement.

Regenerate the 3D structure-to-image mapping after changing the model structure catalog or selected image references with:

```powershell
npm run map:anatomy-structures
```
