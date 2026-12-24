# Independent reviews before a final goes to Colin

Colin's rule (2026-12-24): before any app final reaches him, three independent
reviewers check it. Each one is a fresh agent that did not build the app, is not
shown the builder's notes or conclusions, and may not edit the repo. Their
findings are fixed first; then Colin gets the app plus a short outcome report
(what each reviewer found, what was fixed, what was left for his call).

Order of work for any new or changed app page:

1. Build in `preview-*.html` (never edit live `index.html` first).
2. Star or constellation data: run `tools/constellations` (verify must PASS).
3. Run the three reviewers below, in parallel, on the preview.
4. Fix what they find. Anything that would reverse a decision Colin has already
   made is NOT changed; it goes in the report as a question for him.
5. Re-test (desktop 1366x768 and phone 390 px wide; no page errors).
6. Send Colin the preview link and the outcome report.
7. After his OK: copy into `index.html`, bump the `?v=` on changed modules,
   delete the preview.

## Reviewer 1: learning (ages 11 to 14, USA grades 6 to 8)

Lens: ease of interaction for comprehension. For every tab: does a 12-year-old
know what to do first? Does each control visibly cause something that teaches
the idea? Is the text at a grade 6 to 8 reading level, with every term defined
before it is used? One clear idea per tab? Are the control and the thing it
changes on screen together on a Chromebook? Is feedback immediate and kind? Is
math worked step by step with the Dorito method?

## Reviewer 2: visual design (best use of 3D and 2D)

Lens: is 3D earning its place (depth, turning or parallax shows something a flat
picture cannot), or would a clean 2D diagram teach better? Is anything flat that
would clearly gain from 3D? Execution: framing, lighting, depth cues, labels
(size, contrast, overlaps, cut-offs, labels that lose their target after a
drag), consistent colors and color meanings, glitches at the ends of every
slider and in every step.

## Reviewer 3: science accuracy

Lens: every fact, number, unit, label and caption, and everything the pictures
and motion imply (directions, order, scale, colors). Flag misconceptions,
contradictions between tabs or lessons, and math that does not compute.
Simplifying for grade 6 to 8 is fine unless it is wrong or must be un-taught
later. Every correction needs a source.

Always (Colin, 2026-12-24): the science reviewer must check every claim against
web sources (NASA, ESA, university and observatory pages first), by opening the
page, and put the source link beside each finding and each confirmation. Memory
alone does not count. Anything it could not find a source for is listed as
"could not verify".

Also always: any change made after a review (including the owner's own change
requests) goes through the three reviewers again before the lesson is closed.

## Rules every reviewer is given

- Read-only: no edits, commits or pushes.
- Look at the rendered page (headless Chrome at 1366x768), not only the code;
  move every slider to both ends and press every button.
- Report only what was actually observed, most important first, each with
  lesson and tab, severity (High / Medium / Low) and one concrete fix.
- Colin's standing decisions are not up for reversal: nothing autoplays; Dorito
  method for worked math; Ch20 L4 Tabs 2 and 3 stay flat; Ch20 L3 Tabs 2 and 3
  are fixed diagrams (no drag); graphs and practice stay flat.

First run: 2026-12-24 on Ch20 L1 to L5 (56 findings; see the outcome report).
