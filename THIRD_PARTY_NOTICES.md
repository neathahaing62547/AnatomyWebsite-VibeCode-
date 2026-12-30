# Third-party model notices

## Open Anatomy 3D body models

`frontend/public/models/anatomy/anatomy-male.glb`,
`frontend/public/models/anatomy/anatomy-female.glb`, and the adapted structure
catalogue in `frontend/src/components/openAnatomyCatalog.json` are adapted
from Open Anatomy 3D and licensed under [Creative Commons Attribution 4.0
International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
Changes include local hosting, integration into this Vue dashboard, and
viewer-side material, selection, visibility, and exploded-view behavior.

Required credit:

> Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0);
> female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0);
> female body: MakeHuman (CC0). Modified by open-anatomy-3d
> (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.

The models are for education and visualisation and are not suitable for
diagnosis or clinical decisions.

## Anatomy reference summaries

The structure-specific educational summaries in
`frontend/src/components/anatomyDetailData.js` are original concise paraphrases
with individual links to relevant sections of OpenStax, *Anatomy & Physiology
2e* (Rice University). The referenced OpenStax work is licensed under
[Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International
(CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/). OpenStax
requires attribution and the same license for adaptations of its content.

Attribution: OpenStax, *Anatomy & Physiology 2e*, Rice University,
[book and source sections](https://openstax.org/details/books/anatomy-and-physiology-2e).

The anatomy GLB models in `frontend/public/landing/models/` include embedded attribution:

> Derived from Z-Anatomy (CC BY-SA 4.0, z-anatomy.com) and BodyParts3D, (c) The Database Center for Life Science (CC BY-SA 2.1 Japan). Converted, renamed, merged, simplified and compressed by Marrow. Licensed CC BY-SA 4.0.

The files were supplied by the project owner. Preserve this attribution and the CC BY-SA 4.0 terms when redistributing the models or adaptations. Review the upstream source notices before publishing.

## Additional supplied models

The following files do not contain embedded asset copyright or license metadata:

- `brain-cross-section.glb`
- `heart-cross-section.glb`
- `uterus.glb`
- `liver.glb`
- `heart-lungs.glb`
- `human-muscle-figure.glb`
- `half-skin-half-muscle-figure.glb`

Their licensing and redistribution terms remain unverified. Obtain and document permission before publishing or redistributing these seven assets. The Z-Anatomy-derived assets are separate and carry the notice above.

## Anatria-3D dashboard assets

For the complete per-file inventory, creators, licenses, and modifications of the CC BY-SA 4.0 male atlas (`frontend/public/anatria/*_male.glb`, `manifest.json`), the CC BY 4.0 female trunk atlas (`frontend/public/anatria/*_female.glb`, `manifest_female.json`), and the offline Draco decoder (`frontend/public/draco/gltf/`), see [`THIRD-PARTY-LICENSES.md`](THIRD-PARTY-LICENSES.md) and the preserved verbatim files in `frontend/public/anatria/LICENSE` and `frontend/public/anatria/NOTICE`.

