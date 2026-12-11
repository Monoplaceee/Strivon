# Third-party 3D assets: sources and licences

| Asset | Where | Source | Licence |
| --- | --- | --- | --- |
| `public/app/models/anatomy/anatomy-male.glb` | male body: skin, skeleton, muscles, organs, vessels, nerves | Open Anatomy 3D by MervinR07, https://github.com/MervinR07/open-anatomy-3d (commit c050aa7b1bc56ceed668199b01ea017341928d7b), file `packages/open-anatomy-3d/models/anatomy-male.glb` | CC BY 4.0 (commercial use allowed, credit required) |
| `public/app/models/anatomy/catalog.json` | catalog of 147 structures | same repository | CC BY 4.0 |
| `public/app/vendor/three/GLTFLoader.js`, `BufferGeometryUtils.js`, `meshopt_decoder.module.js` | glTF loading and mesh decompression | three.js r160 (examples/jsm) and meshoptimizer | MIT |

SHA-256 of anatomy-male.glb: 25248bef02f0ca43eedbd25231f8b6f9681865a57016f9d5e352d407407336c7

## Chain of licences for the male model
- The repository code is MIT. The models and catalog are CC BY 4.0 (`LICENSE-MODELS.md`, copied next to the model).
- The male anatomy comes from BodyParts3D 4.0, (c) The Database Center for Life Science, CC BY 4.0 (https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/).
- Note from the upstream ATTRIBUTION.md: the header lines inside the original 2013 BodyParts3D OBJ files still say "CC BY-SA 2.1 Japan", while the dataset README (2025-02-27) states CC BY 4.0. The model author applied CC BY 4.0. Before launch, someone with legal responsibility should confirm this with the DBCLS terms page. If the older ShareAlike terms applied, the model would have to be shared under the same terms.
- The female model (not used) uses HuBMAP organs (CC BY 4.0) and a MakeHuman body (CC0).

## Required credit (shown on the Anatomy Lab page; must appear in any release that shows the model)
> Anatomy: BodyParts3D (c) The Database Center for Life Science (CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0); female body: MakeHuman (CC0). Modified by open-anatomy-3d (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.

## Changes STRIVON makes (CC BY 4.0 asks us to say so)
The GLB file is used unchanged. At run time STRIVON: gives each body system its own material colour, draws a dark covering colour over the hip region of the skin with a shader (the mesh is not edited), shows the eye meshes in Body and Highlight modes, and hides or shows meshes by layer.

## Not for medical use
The models are for education and visualisation. They are not for diagnosis.
