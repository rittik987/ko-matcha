# KŌ — Asset Generation Guide (ChatGPT)

Brand: **KŌ — Ceremonial Matcha**, a fictional brand from Uji, Kyoto.
One product: a 30g matcha tin in two grades.

| Grade | Tin colour | Accent |
|---|---|---|
| **Ceremonial** | Matte deep matcha green `#4F5D2F` | Thin persimmon band `#D9622B` |
| **Reserve** | Matte charcoal black `#1A1A17` | Thin brushed-gold band |

---

## How to do it (step by step)

1. Open **one new ChatGPT chat** and keep every image for this project in that chat, so ChatGPT remembers the tin.
2. Paste **Prompt 0 (style bible)** first. It only sets the rules; there's no image yet.
3. Generate **Prompt 1 (master tin)**. Regenerate until it's perfect: clean shape, label text spelled correctly, no extra objects.
   **This image is the reference for everything else.** Download it.
4. For each later prompt that shows the tin, **attach the master tin image** to the message as well. Don't rely on chat memory alone.
5. Check the background:
   - Cutouts (`C-` files) **must have a transparent background**. If ChatGPT gives you white or grey, reply:
     `Same image, but remove the background completely — transparent PNG with alpha, no shadow, no floor.`
   - Scenes (`S-` files) have a full background. Don't ask for transparency on those.
6. Download as PNG and **rename it exactly as shown** (e.g. `C01-tin-ceremonial-front.png`).
7. Save into this project:
   - Cutouts → `assets/raw/cutouts/`
   - Scenes → `assets/raw/scenes/`
8. When you're done (or have even 4–5 images), tell Claude. Claude will optimize them, check consistency and build the pages.

**Rules**
- If any text on the tin is misspelled, regenerate. Only the words `KŌ`, `CEREMONIAL`, `RESERVE`, `30g` should appear.
- If a scene comes out too "AI-looking" (plastic, over-sharp, too saturated), reply: `More natural, film photography, softer contrast, less saturated.`
- Sizes: cutouts **portrait 1024×1536**, scenes **landscape 1536×1024**.

---

## Prompt 0: Style bible (paste first)

```
I'm creating product photography for a fictional luxury matcha brand called "KŌ — Ceremonial Matcha" (from Uji, Kyoto). Keep these rules for every image in this chat:

PRODUCT: a cylindrical matte metal tea tin, about 8cm wide and 10cm tall, with a slip-on lid. Soft-touch matte finish, subtle micro-texture, softly rounded edges. Ceremonial grade = deep matcha green (#4F5D2F) with one thin persimmon-orange (#D9622B) band near the bottom of the lid. Reserve grade = matte charcoal black (#1A1A17) with one thin brushed-gold band.
LABEL: minimal, debossed/printed in warm off-white: large serif wordmark "KŌ" (with macron over the O), and below it in tiny spaced uppercase sans-serif "CEREMONIAL" (or "RESERVE") and "30g". No other text, no barcodes, no logos.
PALETTE: rice-paper cream #F4EFE6, matcha green #4F5D2F, persimmon #D9622B, ink #1A1A17. Natural materials: washi paper, raw linen, pale stone, light oak, handmade ceramics, bamboo.
PHOTO STYLE: high-end editorial product photography, soft diffused morning window light from the left, gentle realistic shadows, shallow depth of field, calm and minimal, subtle film grain, muted natural colours, Japanese wabi-sabi minimalism. Never glossy, never neon, never cartoonish, no clutter, no people's faces.

Reply "ready" and wait for my image requests.
```

---

## CUTOUTS (transparent background) → `assets/raw/cutouts/`

### C01-tin-ceremonial-front.png — ⭐ MASTER REFERENCE
```
Generate image: the Ceremonial grade KŌ tin, straight front view at eye level, lid closed, perfectly centred, label facing camera and fully legible. Soft studio light from the left. Isolated product only, TRANSPARENT BACKGROUND (PNG with alpha), no floor, no shadow, no reflection. Portrait 1024x1536, product fills ~70% of the height.
```

### C02-tin-reserve-front.png  (attach C01)
```
Generate image: the exact same tin as the attached reference — same shape, size, proportions, lighting and camera angle — but the Reserve grade: matte charcoal black body, thin brushed-gold band, label reads "KŌ / RESERVE / 30g" in warm off-white. TRANSPARENT BACKGROUND, no shadow. Portrait 1024x1536.
```

### C03-tin-ceremonial-open.png  (attach C01)
```
Generate image: the exact same Ceremonial KŌ tin as the attached reference, shown from a 3/4 high angle (about 35° above), lid removed and leaning against the right side of the tin, revealing bright vivid green fine matcha powder filling the tin with a soft heaped surface. TRANSPARENT BACKGROUND, no floor, no shadow. Portrait 1024x1536.
```

### C04-tin-ceremonial-angle.png  (attach C01)
```
Generate image: the exact same Ceremonial KŌ tin as the attached reference, lid closed, rotated so we see it from a 3/4 angle (label turned about 30° to the right), slightly above eye level. Same lighting. TRANSPARENT BACKGROUND, no shadow. Portrait 1024x1536.
```

### C05-chawan-bowl.png
```
Generate image: a handmade Japanese chawan matcha bowl in pale speckled cream stoneware with an irregular wabi-sabi rim and a raw clay foot, filled with freshly whisked ceremonial matcha with a fine, glossy, bright green micro-foam. Seen from a 3/4 high angle. TRANSPARENT BACKGROUND, no shadow. Portrait 1024x1536.
```

### C06-chasen-whisk.png
```
Generate image: a traditional bamboo matcha whisk (chasen), natural pale bamboo, standing upright, fine curled tines with a faint trace of green matcha on the tips. Straight side view. TRANSPARENT BACKGROUND, no shadow. Portrait 1024x1536.
```

### C07-chashaku-scoop.png
```
Generate image: a slender curved bamboo matcha scoop (chashaku) lying diagonally, holding a small neat mound of bright green matcha powder on its tip. Seen from directly above. TRANSPARENT BACKGROUND, no shadow. Portrait 1024x1536.
```

### C08-matcha-powder-burst.png
```
Generate image: a soft, elegant cloud-burst of fine bright green matcha powder suspended in mid-air, frozen in motion, with delicate wisps and tiny floating particles, like high-speed photography. Only the powder. TRANSPARENT BACKGROUND. Portrait 1024x1536.
```

### C09-tea-leaves.png
```
Generate image: three fresh tencha tea leaves with tiny stems, deep natural green with soft matte surface and visible veins, floating at slightly different angles as a loose group. TRANSPARENT BACKGROUND, no shadow. Portrait 1024x1536.
```

---

## SCENES (full background) → `assets/raw/scenes/`

### S01-hero.png  (attach C01) — homepage hero
```
Generate image: the exact Ceremonial KŌ tin from the attached reference standing on a pale honed limestone plinth, placed on the right third of the frame. Next to it, slightly behind, a cream chawan bowl of whisked matcha and a bamboo whisk lying down. Background: plain warm rice-paper cream wall (#F4EFE6) with soft shadows of bamboo leaves cast by morning sun from the left. Large calm empty space on the left half for headline text. Landscape 1536x1024.
```

### S02-uji-fields.png — origin section
```
Generate image: rolling terraced green tea fields in Uji, Kyoto at dawn, rows of rounded tea bushes partially covered with traditional black shade cloth (kabuse), soft mist in the valley, gentle warm sunrise light, muted natural greens, calm and cinematic, editorial landscape photography, subtle film grain. No people, no text. Landscape 1536x1024.
```

### S03-ritual-hands.png — "the ritual" section
```
Generate image: close-up of two hands (no face visible) whisking matcha in a cream ceramic chawan with a bamboo whisk in a quick zig-zag motion, a little motion blur on the whisk, fine green foam forming. Hands wear a simple undyed linen sleeve. Light oak table, soft window light from the left, shallow depth of field. Landscape 1536x1024.
```

### S04-flatlay.png  (attach C01 and C02) — product / grades section
```
Generate image: overhead flat-lay on raw off-white linen: the Ceremonial tin and the Reserve tin from the attached references standing side by side (seen from above at a slight angle so both labels are readable), a bamboo scoop with a mound of matcha, a small scatter of matcha powder, two fresh tea leaves. Very minimal, lots of negative space, soft natural light. Landscape 1536x1024.
```

### S05-iced-latte.png — recipes / journal
```
Generate image: a tall clear glass of iced matcha latte with distinct layers — white oat milk at the bottom and bright green matcha poured on top swirling down — with clear ice cubes, on a pale stone surface. The Ceremonial KŌ tin from the attached reference softly out of focus in the background. Warm afternoon light, rice-paper cream wall. Landscape 1536x1024.
```

### S06-packaging-box.png  (attach C01) — "gift / unboxing" section
```
Generate image: an open premium gift box in textured cream washi-paper board with a matcha-green interior, the Ceremonial KŌ tin from the attached reference nested inside in a fitted cut-out, a folded thin card next to it, a sprig of fresh tea leaves. Shot from a 3/4 high angle on light oak, soft morning light. Landscape 1536x1024.
```

---

## Checklist

- [ ] C01 master tin ⭐ (do this first and get it perfect)
- [ ] C02 reserve tin
- [ ] C03 open tin
- [ ] C04 angled tin
- [ ] C05 chawan
- [ ] C06 chasen
- [ ] C07 chashaku
- [ ] C08 powder burst
- [ ] C09 leaves
- [ ] S01 hero
- [ ] S02 Uji fields
- [ ] S03 ritual hands
- [ ] S04 flat-lay
- [ ] S05 iced latte
- [ ] S06 gift box

**Minimum to start building:** C01, C02, C03, C05, C08, S01, S02.
