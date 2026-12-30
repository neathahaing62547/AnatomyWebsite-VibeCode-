# Third-Party Licenses & Asset Inventory

This document records third-party assets copied into and served by this application, keeping distinct licenses strictly separated. **No application source code under BUSL-1.1 from the `Anatria-3D` repository (`src/`, `engine/`, `src-tauri/`, `tools/`) is copied into or used by this dashboard.** All Vue 3 and Three.js dashboard modules in `frontend/src/anatomy/` and `frontend/src/components/anatomy/` are original implementations.

Verbatim upstream license and attribution files for the anatomical assets are preserved unchanged at:
- `frontend/public/anatria/LICENSE`
- `frontend/public/anatria/NOTICE`

---

## 1. Male Anatomical Atlas — CC BY-SA 4.0 (Share-Alike)

- **License:** [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/)
- **Commercial distribution:** Permitted under CC BY-SA 4.0, **provided** attribution is preserved, modifications are documented, and any redistributed adaptations of these male atlas files remain under CC BY-SA 4.0.
- **Original sources & attribution chain:**
  1. **BodyParts3D** — © The Database Center for Life Science (DBCLS), licensed under CC BY 4.0 (since 2025-02-27; earlier releases CC BY-SA 2.1 Japan). [https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)
  2. **Z-Anatomy** — Z-Anatomy EI, derived from BodyParts3D. Creators: Kousaku Okubo, Gauthier Kervyn, Colline Brassard, Christophe Céleste. Licensed under CC BY-SA 4.0. [https://www.z-anatomy.com/](https://www.z-anatomy.com/)
     - Additional upstream reference models credited by Z-Anatomy (not separately distributed here): *"Brainder"* and *"White matter"* (University of Washington); *"Cranial Nerves and Foramina"* (University of Dundee, CAHID — CC BY 4.0); *"Anatomy of the Inner Ear"* (University of Dundee School of Medicine — CC BY-NC-SA 4.0); *"Kidney"* (Lissie Cowley — CC BY-NC 4.0).
  3. **Anatria-3D asset packaging** — Headless Blender conversion to glTF binary (`.glb`), Draco mesh compression (position quantisation 14-bit, normal 10-bit), embedded materials dropped, stable `organ_id` identifiers and `manifest.json` hierarchy generated (copied unmodified from `Anatria-3D/public/anatomy/`).
- **Modifications by this project:** Copied byte-for-byte into `frontend/public/anatria/`. No mesh or manifest modifications are made on disk; viewer-side runtime shading, selection, visibility, transparency, and non-destructive exploded transforms are applied in memory by Three.js.
- **Keep separate:** These files are **never** merged with the CC BY 4.0 female atlas files or manifest.

| Local Asset (`frontend/public/anatria/`) | Size (bytes) | Manifested Organs | GLB Mesh Nodes |
|---|---:|---:|---:|
| `manifest.json` | 1,336,177 | 3,478 | — |
| `articular_male.glb` | 1,541,408 | 353 | 413 |
| `cardiovascular_male.glb` | 7,217,588 | 640 | 676 |
| `digestive_male.glb` | 929,984 | 42 | 75 |
| `endocrine_male.glb` | 39,824 | 6 | 6 |
| `lymphatic_male.glb` | 509,592 | 142 | 163 |
| `muscular_male.glb` | 11,972,116 | 1,110 | 1,388 |
| `nervous_male.glb` | 8,535,424 | 525 | 860 |
| `regional_male.glb` | 765,860 | 256 | 256 |
| `renal_male.glb` | 59,040 | 8 | 8 |
| `reproductive_male.glb` | 63,600 | 14 | 14 |
| `respiratory_male.glb` | 585,232 | 34 | 35 |
| `skeletal_male.glb` | 2,823,900 | 335 | 335 |
| `visceral_male.glb` | 1,700,280 | 13 | 120 |

*Note on share-alike scope:* Share-alike applies to the male meshes and derived label manifest files (`manifest.json`, `*_male.glb`), not to separate original application code that aggregates and loads them.

---

## 2. Female Trunk Anatomical Atlas — CC BY 4.0 (Attribution Only)

- **License:** [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)
- **Commercial distribution:** Permitted under CC BY 4.0 with attribution and indication of changes. **No share-alike obligation applies** to these files.
- **Original sources & creators:**
  1. **Visible Human Female** — U.S. National Library of Medicine (NLM), National Institutes of Health (NIH). [https://www.nlm.nih.gov/research/visible/visible_human.html](https://www.nlm.nih.gov/research/visible/visible_human.html)
  2. **Human Reference Atlas (HRA) 3D Reference Organ Library** — HuBMAP Consortium / NIH (`ref-organ/united-female v1.5`, Börner K. et al.). [https://humanatlas.io/](https://humanatlas.io/) · [https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/](https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/)
  3. **Anatria-3D asset packaging** — Selection of 264 structures, flattened glTF transforms, source materials/UVs dropped, Draco compression (position 14-bit, normal 10-bit), stable `organ_id` identifiers and `manifest_female.json` generated (copied unmodified from `Anatria-3D/public/anatomy/`).
- **Modifications by this project:** Copied byte-for-byte into `frontend/public/anatria/`. No mesh or manifest modifications are made on disk; viewer-side runtime shading, selection, visibility, transparency, and non-destructive exploded transforms are applied in memory by Three.js.
- **Anatomical scope & separation:** Trunk only (vertebral column C1–coccyx, pelvic girdle, kidneys/ureters/bladder, abdominal/pelvic GI tract, uterus/ovaries/tubes/vagina, abdominal/pelvic vessels, spleen, and breast). **Never** merged with the CC BY-SA 4.0 male atlas files or manifest.

| Local Asset (`frontend/public/anatria/`) | Size (bytes) | Manifested Organs | GLB Mesh Nodes |
|---|---:|---:|---:|
| `manifest_female.json` | 89,748 | 264 | — |
| `cardiovascular_female.glb` | 448,900 | 60 | 60 |
| `digestive_female.glb` | 476,856 | 50 | 50 |
| `integumentary_female.glb` | 2,183,908 | 16 | 16 |
| `lymphatic_female.glb` | 42,572 | 5 | 5 |
| `renal_female.glb` | 617,164 | 58 | 58 |
| `reproductive_female.glb` | 428,960 | 36 | 36 |
| `skeletal_female.glb` | 1,356,072 | 39 | 39 |

---

## 3. Offline Draco glTF Decoder — Apache-2.0 (Google Draco via Three.js)

- **Source:** Copied locally from `frontend/node_modules/three/examples/jsm/libs/draco/gltf/` (`three@0.187.0`, Three.js MIT; Google Draco decoder Apache-2.0).
- **Upstream projects:** [Google Draco](https://github.com/google/draco) (Apache-2.0) · [Three.js](https://github.com/mrdoob/three.js) (MIT).
- **Modifications:** None — copied verbatim so GLB decompression works fully offline without CDN requests.

| Local Asset (`frontend/public/draco/gltf/`) | Size (bytes) |
|---|---:|
| `draco_decoder.js` | 512,465 |
| `draco_decoder.wasm` | 192,420 |
| `draco_wasm_wrapper.js` | 58,456 |

---

## 4. Existing Application Assets (Unchanged)

For completeness, the following pre-existing assets remain in the repository for non-dashboard pages (`/`, `/anatomy-library`) and are documented in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md):
- **Open Anatomy 3D** (`frontend/public/models/anatomy/anatomy-male.glb`, `anatomy-female.glb`) — CC BY 4.0.
- **OpenStax *Anatomy & Physiology 2e* paraphrased summaries** (`frontend/src/components/anatomyDetailData.js`) — CC BY-NC-SA 4.0 (note the NonCommercial clause for any commercial redistribution of those non-dashboard summaries).
- **Legacy `frontend/public/landing/models/*`:** Five Z-Anatomy-derived files (CC BY-SA 4.0) and seven supplied files without embedded license metadata (`brain-cross-section.glb`, `heart-cross-section.glb`, `uterus.glb`, `liver.glb`, `heart-lungs.glb`, `human-muscle-figure.glb`, `half-skin-half-muscle-figure.glb`), which remain **unverified** and are **not used** by the Anatria-3D dashboard.

---

## 5. Excluded Material — BUSL-1.1

The cloned `Anatria-3D` repository remains untouched in `Anatria-3D/` as an external reference. Its application source code (`Anatria-3D/LICENSE`, Business Source License 1.1, Licensor: Nurdzhan Kerimov / Digital Rose, Change Date: 2030-11-26 to Apache-2.0) is **not** copied into `frontend/` or `backend/`, and is **not** bundled into production builds.
