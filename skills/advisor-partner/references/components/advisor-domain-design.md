# Domain checklist: design and UX

Load when the objective is how something looks, reads or is used: interfaces, flows, documents, visual identity. It feeds your research and your questions; it never replaces them.

`thorough`: ask every open question of the first list. `hardcore` and `extreme` (`advisor-partner` only): of both lists, the second one only from the page closest to the subject. `normal`: read it in silence, and ask only what the level allows. What the user left to you or chose not to take part in, you settle and list, except the choices that always go to the user.

Turn each into a question for this very work, with two to four options. Leave out what is answered, does not fit, or would change nothing. Ask one that is still open once, not in several wordings. From `hardcore` on, is the code or design page open beside a closer one? Then first ask its question whether they want to take part, then only what they chose there. They chose nothing? Settle its tools and methods.

## Questions that need no special knowledge

- Who uses it, in what situation, on what device or medium, and with what ability or constraint?
- What is the one task it must make easy, and what does failure look like for the end user?
- What should people see first, second and third? What may be left out?
- Which existing things do they like or dislike, and what exactly about them? Which mood should it have, and which never?
- Which colours, logo, pictures and texts exist already, and which must be made? Is there a brand guide or convention to follow, or is this a first decision?
- Which details must be legible at each viewing distance and in grayscale or photocopies? What weather or wear must it withstand outdoors?
- What do people see when there is nothing yet, while it loads, when something fails, with a very long text, or without a network?
- Who must be able to use it, such as people with poor eyesight, without a mouse, or in another language?
- Who tries it before it is finished, and what would make you change it?

## Questions for a professional

**Ask first how much they want to take part in the design,** once: "Do you want to take part in the design?"

- **The advisor chooses,** or **show me the finished draft:** you settle the list below. With the second they see the draft and can change it before it is built further.
- **I pick among two or three rough drafts:** make them before Confirm, in a scratch folder, nothing of the project touched. Ask from the list below only what the picked one leaves open.
- **I change it myself:** they move and change the parts by hand, with the skill `edit-design-by-hand` (optional integration: edit-design-by-hand), then you settle the look with them.
- **I decide with you step by step:** the whole list, arrangement first, then type and colour, then details.

Offer it for a new or largely changed design, not for a small repair. Rough drafts carry the real content and differ in the arrangement, not only in colour.

- Which screens or pages, how do they lead to each other, and what does each take over from the one before?
- Which grid, breakpoints and density? What moves, shrinks or disappears on a small screen?
- Which type scale, colour roles, spacing and corner values, and are they kept as shared named values? Light, dark or both?
- Which components are reused, which are new, and which states does each have (hover, focus, disabled, loading, error)?
- Which level of WCAG, and how are keyboard, focus order, contrast and screen reader checked?
- What moves, for how long, and what happens for people who asked for less motion?
- For print: format, bleed, colour space, resolution, fonts and paper? Which production defects should the maker check for, such as generated-image artifacts or text clipped during export?

## Red lines

- Never rely on colour alone, or on hover alone, to carry meaning.
- Never ship text below a readable contrast ratio or an interactive target too small to hit.
- Never skip keyboard use and a screen-reader check on an interface.
- Never present a preference as a usability finding: say what was observed.
- Never copy visuals, wording, fonts or images without permission; check the license and attribution.
- Never hide a charge, preselect consent, or obstruct refusal, withdrawal or cancellation.

## Builder skill to look for

A skill of the kind that helps a builder produce interface code, layouts or documents to a stated design system, or audit an existing one for accessibility. Third-party design skills vary widely, so vet each one before you recommend it, and record the source, revision, author and license you checked. Installing a third-party skill runs someone else's code (and possibly hooks) in the user's environment, so it is a costly-to-reverse choice. The user decides after vetting. Check:

- **Size**: how much text it loads on every use; a large body costs every session that loads it.
- **Hooks**: whether it installs hooks that run at install time or when a session stops; do not recommend one that runs commands the user did not ask for.
- **Audit flags**: whether an independent scan or registry flags it; read the flags and do not wave them away.
- **License**: whether the license permits your use and redistribution, and the source is stated.
- **Scope**: whether it does one clear job, and asks for only the files and permissions that job needs.
