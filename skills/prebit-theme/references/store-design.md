<!-- Copied from https://admin.prebit.in/docs/store-design.md by scripts/sync-references.mjs. -->

# Designing a Prebit store

*Best practices for layout, colour, type, spacing, imagery, copy and conversion — written for the people and the AI agents (Cluffy, ChatGPT, Claude, Cursor…) who change a store's design. It says **what good looks like** and **where in Prebit to change it**. For the exact `.bit` syntax, read the other docs (`sections`, `template-syntax`, `theme-variables`).*

## The short version

1. **Look before you change.** Read the store's current palette, fonts and the page you're touching. Match what's there.
2. **Change the highest-level thing that does the job.** Design settings → colour schemes → section settings → theme CSS → section code. Code is the last resort.
3. **Change only what was asked.** "Make the hero better" does not mean "restyle the site".
4. **Never invent facts.** No fake reviews, prices, shipping times, awards, scarcity or countdowns. If you don't know, leave it out or use an obvious placeholder like `[X days]` and say it needs filling in.
5. **Work on a draft.** Edit, check it compiles, preview, then publish. Small, reversible steps.
6. **Mobile first.** Most visitors are on a phone. If it isn't good at 360px wide, it isn't good.

## 1. Know the store first

Before changing anything:

- **Read the page.** `get_theme_page` (AI app) or the visual builder shows which sections are on the page, in order, with their current values. Header and footer sections wrap *every* page.
- **Find the existing design language.** The theme's design settings (colours, radius, container width), its colour schemes, its fonts. A new section should look like it belongs.
- **Read the merchant's preferences.** A store can keep notes on its taste ("rounded buttons everywhere", "no gold accents"). They override your taste. If a request conflicts with one, follow the request and mention the conflict.
- **Understand what the shopper is trying to do on this page.** A product page exists to answer "is this right for me, and is it worth the price?". A collection page exists to find something quickly. A cart exists to check out. Design for that job.

## 2. Where design lives in Prebit

Use the highest layer that can do what's asked. Each lower layer is more powerful and more likely to break something.

| Layer | What it controls | How it's changed |
|---|---|---|
| **Design settings** (`theme/settings.schema.json` + `settings.json`) | Store-wide design values: the main and second colour, corner radius, container width, button style, display font. Emitted as CSS variables (`--primary-color`, `--radius`, `--container-width`…). | Visual builder's Theme settings, or `edit_theme_design_settings` |
| **Colour schemes** | Named sets of colours (background, text, button…) a section can be switched to — the way one section is dark and the next light. | A section's `color_scheme` setting |
| **Section settings** | A section's own text, images, links, layout options. Declared in the section's `<schema>`. | The section's settings panel, or `edit_theme_page` |
| **Theme CSS** (`theme/theme.css`) | Global styles that apply to every page. | Code |
| **Section code** (`sections/<name>.bit`) | One section's markup, styles and script. **Shared by every instance of that section on every page.** | Code |

Rules of thumb:

- If a section **already has a setting** for it (heading, colour, alignment, button link), change the setting, not the code.
- If you need a **new option** for a section, add the field to its `<schema>` and use it in the template — then the merchant can change it themselves later. Never rename or remove an existing setting `id`: merchants' saved values are keyed by it.
- Use the **CSS variables** the theme already defines (`var(--primary-color)`) instead of hard-coding `#6366f1`, so a later colour change updates everything.
- A change to a section's *code* changes every section of that type; a change to a *setting* changes one. Say which you did.

## 3. Page anatomy

Use these as the default structure unless the store already has a different, working one.

**Home page** — in this order, each earning its place:
1. **Header** with logo, a few clear links, search, cart.
2. **Hero**: one message, one primary button, one strong image. Not a slider (they hurt speed and nobody waits for slide 3).
3. **What you sell**: featured collections or best sellers, 4–8 products, consistent cards.
4. **Why us**: three short, *true* benefits (genuine free shipping threshold, genuine return window). Skip anything you can't back up.
5. **Social proof**: real reviews or press only. Nothing if there isn't any.
6. **Newsletter / footer** with policies, contact, social links.

**Product page** — the page that makes the sale:
- Gallery and key info side by side on desktop; gallery first, then title, price and buy button on mobile, with the buy button reachable without much scrolling.
- Title, **price** (crossed-out original price if on sale), variant pickers, quantity, one primary **Add to cart** button.
- Below: delivery and returns summary (from the store's real policies), description with scannable short paragraphs and lists, details/specs, FAQs, related products.
- Stock status honest: show "Only 3 left" only when it is true.

**Collection page** — title, optional short intro, sorting/filters, a grid that is **2 columns on a phone**, 3–4 on desktop, with identical card layout (image ratio, title, price). Pagination or "load more" rather than infinite scroll that hides the footer.

**Cart** — line items with image, name, variant, quantity, price; clear subtotal; one primary **Checkout** button; shipping/discount notes. Remove distractions: no big promotional banners here.

**About / policy pages** — plain, readable, one column, comfortable line length. Policies are legal text: use only terms the merchant gave you.

## 4. Colour

- **Contrast first.** Body text needs at least **4.5:1** against its background; large text (≥ 24px, or 19px bold) and UI outlines at least **3:1**. Check the text colour whenever you change a background — and the other way round.
- **Few colours.** One brand colour, one accent, neutrals (white/off-white/greys/near-black). A palette of five more colours is a worse palette.
- **The 60-30-10 habit.** About 60% neutral background, 30% secondary surface/text colours, 10% brand/accent. The accent is for the primary button and key highlights — if everything is accented, nothing is.
- **Buttons.** The primary button is the most saturated, highest-contrast thing in its section. Secondary buttons are outlined or ghost. Never make "Add to cart" and "Wishlist" look equally important.
- **Dark sections** are a colour scheme, not a hack: switch the section's `color_scheme` rather than overriding colours in CSS.
- **Don't rely on colour alone** to carry meaning (error/success needs an icon or text too). Sale prices need more than red.
- **Never put text over a busy photo** without an overlay or a solid panel. Check the worst part of the image, on mobile.
- Match the store's existing palette; don't introduce a new colour just because it's nice.

## 5. Typography

- **At most two typefaces**: one for headings (it can have personality), one for body (it should be very readable). Prebit stores have heading/body/subheading/accent font settings — use them, don't import a third font in a section.
- **A clear scale.** Headings clearly larger than body: for example 16px body, then 20 / 25 / 31 / 39 / 49px (about ×1.25). Heading sizes should *step down* visibly: h1 > h2 > h3.
- **Body at 16px or more** on mobile. Line height **1.5–1.7** for body text, **1.1–1.3** for big headings.
- **Comfortable line length**: 45–75 characters. A paragraph that spans a 1,400px screen is unreadable — cap text blocks (for example `max-width: 65ch`).
- **Weight and style carry hierarchy**: regular body, medium/semibold for labels and buttons, bold for headings. Avoid ALL CAPS for long text; use it sparingly for small labels, with a little letter-spacing.
- Keep headlines short; wrap with `text-wrap: balance` where supported.
- Fonts cost speed: don't add weights you don't use.

## 6. Spacing and rhythm

- Use **one spacing scale** (multiples of 4 or 8: 4, 8, 12, 16, 24, 32, 48, 64, 96) and reuse its steps. Random values (13px, 27px) make a page feel unfinished.
- **Sections breathe**: roughly 48–96px of vertical padding on desktop, 32–56px on mobile. More space *between* groups than *within* them.
- **Consistent gutters** in grids (16–24px). Align things to the same left edge as the rest of the page's container (`--container-width`).
- Group related things (price + variants + button) closely, and separate unrelated things. Proximity communicates structure.
- **Consistent corners**: match the store's `--radius` for buttons, cards, inputs and images. Don't mix sharp and rounded styles on one page.

## 7. Imagery and speed

Speed *is* design: slow pages convert worse.

- **Use `<Image />`, not `<img>`, for anything uploaded to the store** (product photos, collection images, `image_picker` settings). It produces a responsive `srcset` of the sizes that exist, so a phone downloads a small file. Always give it a `sizes` that matches the layout:
  - A grid that is 2 across on a phone and 4 on desktop: `sizes="(min-width: 1024px) 25vw, 50vw"`.
  - A full-width banner: `sizes="100vw"`.
- **The image at the very top** of the page (hero, first slide) is `loading="eager"`; every other image is lazy (the default).
- **Reserve the space** before the image loads: give images an `aspect-ratio` (or width/height) so the page doesn't jump (layout shift). Use the same ratio for every product card.
- **Alt text** on every meaningful image: describe what's shown ("Navy cotton shirt, front view"). Decorative images get empty alt text.
- **Consistent photography**: same background, same crop and ratio across a collection.
- Keep section JavaScript minimal. Don't add a library for something CSS can do. Never autoplay video with sound.
- A section's CSS is scoped to that section; put truly global rules in `theme/theme.css`.

## 8. Mobile first

- Design the phone layout first, then widen. Test at **360px**.
- **Tap targets at least 44×44px** with space between them. Buttons full-width on a phone is fine and often best.
- Nothing that needs **hover** to work; no tiny close buttons.
- **Sticky "Add to cart"** on long product pages keeps the main action reachable.
- Keep headlines short enough to wrap into two or three lines. Collapse long content (accordions for specs, shipping, returns).
- Test the cart and checkout path with one thumb.

## 9. Conversion without tricks

- **One primary action per section**, and one per page area. Secondary actions are quieter.
- **Answer objections where they arise**: next to the price, say when it ships and how returns work — using the store's real policies.
- **Make prices unambiguous**: the selling price is the most prominent number; if showing an original price, it must be real and crossed out. Say if prices include tax when it matters.
- **Social proof must be real.** Real review count and rating, real press. If there are none yet, show none.
- **Reduce friction**: fewer form fields, clear error messages, visible progress, no surprise costs late in checkout.
- **Never use dark patterns**: fake countdown timers, invented "only 2 left", fake "12 people are viewing", confirm-shaming, pre-ticked marketing boxes, popups that appear the instant the page loads.
- Strong copy beats clever layout: **specific, short, benefit-led** ("Soft organic cotton that gets better with every wash") over vague ("High quality products").

## 10. Accessibility (it's also good SEO and good UX)

- **One `h1` per page**, headings in order (don't jump from h1 to h4 for looks — style it with CSS instead).
- **Visible keyboard focus** on links, buttons and inputs. Never `outline: none` without a replacement.
- Every form field has a **label**; every icon-only button has an `aria-label`.
- **Don't trap or hide content** behind motion; respect `prefers-reduced-motion` (turn off parallax, autoplay and large transitions for people who ask).
- Link text says where it goes ("Read our returns policy"), not "click here".
- Sufficient contrast (see Colour) and text that can be zoomed to 200% without breaking.

## 11. Motion

Restrained and purposeful: **150–300ms** transitions for hover, open/close and feedback; ease-out. No motion that delays a shopper (no slow entrance animations on content they came for). Keep it off for reduced-motion users.

## 12. Copy and content

- **Consistent voice** across the store — match the existing tone; if there isn't one, plain, warm and specific.
- **Scannable**: short paragraphs, lists for features, bold for the one thing that matters.
- **No lorem ipsum** left behind, and no placeholder claims. Use `[X days]`-style markers for facts the merchant must supply.
- **Don't promise what you can't see**: returns, warranties, delivery times, certifications, "free shipping" — only if the store's settings and policies say so.
- Product descriptions: lead with the benefit, then specifics (material, size, care), then reassurance (returns). Put real details in lists.
- Write **SEO titles** under about 60 characters and **descriptions** under about 155, each unique and natural. Use clean, readable handles (`/products/blue-cotton-shirt`).

## 13. Things not to do

- Don't restyle what wasn't asked about, or "tidy" other sections.
- Don't remove a section when the merchant said "hide it" or "for now" — hide it (set it not visible).
- Don't add more than two typefaces, a rainbow palette, or text over busy images.
- Don't hard-code colours or sizes the theme already has tokens for.
- Don't edit shared code (a section's `.bit`, a snippet, `theme.css`) without saying it affects other places.
- Don't claim a change is live before it's published; don't publish without the merchant's explicit go-ahead.
- Don't invent reviews, numbers, stock levels, urgency or endorsements — ever.

## 14. Working safely

1. **Create a draft** (a copy of the live theme). Never edit the live store directly.
2. **Read** the page and the files involved. Read the docs for any syntax you aren't sure of.
3. **Make the smallest change** that does the job. Keep schema setting ids, snippet names and `{{…}}` tags that other code depends on.
4. **Validate**: the draft must compile; fix every error. A change that breaks the theme is rejected when saved.
5. **Preview** on the real storefront (the draft's preview link) at phone width and desktop width.
6. **Tell the merchant** what changed and where, in plain language, and what to double-check.
7. **Publish only on their say-so.** Publishing replaces the live theme; the previous live theme is kept as a draft so it can be brought back.

## 15. Before you publish: a checklist

- [ ] Body text is readable on every background (4.5:1), including the sections you didn't touch next to it.
- [ ] One clear primary action in each section; the page has one `h1`.
- [ ] Looks right at 360px and at desktop width; nothing overflows horizontally.
- [ ] Images use `<Image />` with a sensible `sizes`; the top image is eager; ratios are consistent; alt text is present.
- [ ] No invented claims, numbers or reviews; every placeholder is either filled in or flagged.
- [ ] Fonts and colours come from the theme's settings, not one-off values.
- [ ] Buttons and links are at least 44px tall on a phone and have visible focus.
- [ ] Header/footer changes are intentional — they affect every page.
- [ ] The draft compiles with no errors, and the merchant has seen the preview.
