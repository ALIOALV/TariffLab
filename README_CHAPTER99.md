# Quick Search Chapter 99 coverage

This is a research screen, not a payable-duty or release determination. Base HTS
revisions are synced separately. Check the current HTS notes and CBP guidance
against the actual entry date, origin, product and supporting documentation.

- Note 39 semiconductor screening covers the three subheadings in CBP CSMS
  67400472 from January 15, 2026, independent of origin. The user selects a
  sourced treatment; no outcome is inferred from an HTS or product name alone.
- The Note 52(b) index comes from the 9903.05.86 section of the CBP HTS list
  attached to CSMS 69326983 (July 23, 2026). An eight-digit listing covers its
  descendants; a ten-digit listing requires that statistical number. The
  separate Note 52 origin and effective-date gates still apply. Where a
  semiconductor charge is selected and Note 52 is in scope, Quick Search
  leaves the modeled subtotal unresolved and points to Note 52(f)(7).
- Timber, medium/heavy vehicles and parts, metals, polysilicon and pharmaceutical
  flags are review-only. The sources are linked on each card. The vehicle
  lookup uses the original CBP attachment to CSMS 66665333. Metals use the April 2026 proclamation’s Annex I-A, I-B and III as research scope, not current rates. The Chapter 30
  pharmaceutical flag is a broad research prompt, not a Note 40 scope match.
- Rule coverage is deliberately partial. Existing modeled treatments, the
  separate USITC Chapter 99 lookup, and the country-specific source register
  remain available. Neither a missing flag nor a 0% rate is a general
  exemption. Quick Search choices do not transfer to the full simulator.

Regression: serve the repo locally and run `node tests/chapter99-quick.cjs`
and `node tests/hts-revisions.cjs` with Playwright and Chromium.
