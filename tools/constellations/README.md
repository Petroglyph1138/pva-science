# Star data: build and verification step

Every star pattern in the Ch20 apps comes from real catalogs, never typed from memory.

Sources (free to use, credit them):
- HYG star database v4.1, astronexus/HYG-Database (CC BY-SA 4.0): positions, brightness, distances (Hipparcos/Gaia).
- Stellarium "modern" sky culture, Stellarium/stellarium skycultures/modern/index.json: standard constellation lines,
  plus the figure drawings (illustrations/*.png, Free Art License) and the three stars each drawing is pinned to.

Steps for any change to star data (required before a preview goes to Colin):
1. Build: `python3 -I build_star_data.py HYG_CSV STELLARIUM_INDEX_JSON PAGE_HTML` (rewrites the @@STARDATA block).
2. Check: `node verify_star_data.js PAGE_HTML HYG_CSV STELLARIUM_INDEX_JSON REPORT.md` must print PASSED.
   It checks every star's position (0.05°), brightness (0.15 mag), distance (15%), every line against the standard figure,
   no missing standard lines (Orion and the Big Dipper keep the lesson's simple figures, listed in the notes),
   that each figure drawing is pinned to the right three stars, and that Tab 4's ring places each constellation at its real right ascension.
3. Look: `python3 -I reference_sheet.py HYG_CSV STELLARIUM_INDEX_JSON SHOT_DIR OUT_PNG` draws each pattern and its figure drawing
   straight from the catalogs (its own code, not the page's) next to a screenshot of the page for each pattern. Compare them by eye, then send the sheet with the preview.

Get the catalogs: `git clone --depth 1 https://github.com/astronexus/hyg-database` and a sparse clone of
Stellarium/stellarium with `git sparse-checkout set skycultures/modern`.
