"""
Cut the accessories out of assets/characters/capybara-accessories-reference.png and line them up
with every frame of the capybara atlas, so a role accessory stays on while the agent walks.

Called by build-sprites.py (run that one). Output:
  assets/characters/accessories.png     one atlas per accessory, stacked, same cell layout as capybara.png
  src/render/accessoryAtlas.ts          the accessory names and their order
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SHEET = 'assets/characters/capybara-accessories-reference.png'
OUT = 'assets/characters/accessories.png'
CELL_W, CELL_H, COLS = 192, 168, 6

# Where each figure sits on the reference sheet (left, top, right, bottom).
FIGURE = {
    'tie': (797, 275, 917, 445), 'bandana': (635, 276, 758, 444), 'flower': (1112, 273, 1237, 446),
    'cap': (206, 740, 326, 891), 'chef': (1014, 726, 1134, 890),
}
# Hand-traced outlines in sheet pixels.
OUTLINE = {
    'tie': [(814, 352), (825, 355), (840, 359), (855, 362), (870, 363), (883, 361), (892, 357), (894, 359), (895, 363), (890, 373),
            (900, 378), (902, 405), (898, 414), (867, 418), (844, 417), (842, 380), (828, 369), (816, 357)],
    'bandana': [(653, 346), (663, 349), (680, 354), (697, 357), (713, 360), (730, 357), (737, 353), (737, 361), (734, 367), (720, 385),
                (714, 392), (710, 390), (697, 383), (680, 374), (663, 365), (655, 357), (653, 351)],
    'chef': [(1018, 747), (1025, 739), (1036, 735), (1041, 730), (1050, 727), (1060, 728), (1069, 734), (1073, 740), (1071, 747),
             (1066, 754), (1055, 763), (1051, 765), (1040, 764), (1032, 762), (1022, 758), (1018, 751)],
}
FLOWER_AT, FLOWER_R = (1156, 312), 17

# Per accessory fine tuning: size multiplier and shift in atlas pixels.
FIT = {'tie': (1.0, 0, 0), 'bandana': (1.0, 0, 0), 'flower': (1.3, 1, 1), 'cap': (1.05, 1, 2), 'chef': (1.15, 17, 11), 'glasses': (1.0, 0, 0)}
ORDER = ['tie', 'flower', 'cap', 'chef', 'bandana', 'glasses']
BACK_FRAMES = ('back', 'carryBack')
IDLE_MUZZLE_AREA = None


def load_names():
    text = open('src/render/capybaraAtlas.ts').read()
    return text.split('FRAMES = [')[1].split(']')[0].replace("'", '').split(', ')


def figure(sheet, box):
    x0, y0, x1, y1 = box
    pad = 6
    a = sheet[y0 - pad:y1 + pad, x0 - pad:x1 + pad].copy()
    lab, _ = ndimage.label(a.max(axis=2) < 36)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    solid = ~np.isin(lab, list(border))
    parts, k = ndimage.label(solid, structure=np.ones((3, 3)))
    sizes = ndimage.sum(solid, parts, range(1, k + 1))
    solid = ndimage.binary_fill_holes(parts == int(np.argmax(sizes)) + 1)
    return a, solid, (x0 - pad, y0 - pad)


def muzzle(rgb, solid):
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    m = solid & (abs(r - 176) < 30) & (abs(g - 113) < 26) & (abs(b - 84) < 26)
    lab, n = ndimage.label(m)
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    k = int(np.argmax(sizes)) + 1
    ys, xs = np.where(lab == k)
    return float(xs.mean()), float(ys.mean()), int(sizes.max())


def polygon_mask(shape, pts, origin):
    img = Image.new('L', (shape[1], shape[0]), 0)
    ImageDraw.Draw(img).polygon([(x - origin[0], y - origin[1]) for x, y in pts], fill=255)
    return np.array(img) > 0


def fur(rgb):
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    return (r > 200) & (r - g > 55) & (g > 105) & (b < 140)


def trace(name, rgb, solid, origin):
    """Alpha mask for one accessory, in the figure's own coordinates."""
    mx = rgb.max(axis=2)
    outline = mx < 125
    if name in OUTLINE:
        p = polygon_mask(solid.shape, OUTLINE[name], origin) & solid
        if name != 'chef':
            return p & ~fur(rgb)
        # The hat is cream with pink shading; only the strip that touches the head can contain fur.
        rows = np.arange(solid.shape[0])[:, None] + origin[1]
        return p & ~(fur(rgb) & (rows >= 757))
    if name == 'flower':
        cy, cx = FLOWER_AT[1] - origin[1], FLOWER_AT[0] - origin[0]
        yy, xx = np.mgrid[:solid.shape[0], :solid.shape[1]]
        disc = (yy - cy) ** 2 + (xx - cx) ** 2 <= FLOWER_R ** 2
        key = disc & ((rgb.min(axis=2) > 195) | ((rgb[:, :, 0] > 225) & (rgb[:, :, 1] > 170) & (rgb[:, :, 2] < 140)))
        blob = ndimage.binary_fill_holes(ndimage.binary_closing(key, iterations=3))
        return disc & (blob | (ndimage.binary_dilation(blob, iterations=3) & outline))
    if name == 'cap':
        yy = np.arange(solid.shape[0])[:, None] * np.ones((1, solid.shape[1]))
        mz = muzzle(rgb, solid)
        key = (rgb[:, :, 2] > rgb[:, :, 0] + 22) & solid & (yy < mz[1] - 4)
        key = ndimage.binary_fill_holes(ndimage.binary_closing(key, iterations=2))
        return (ndimage.binary_dilation(key, iterations=2) & solid & (key | outline)) | key
    raise KeyError(name)


def supersample(draw_fn, scale=4):
    big = Image.new('RGBA', (CELL_W * scale, CELL_H * scale))
    draw_fn(ImageDraw.Draw(big), scale)
    return big.resize((CELL_W, CELL_H), Image.LANCZOS)


INK = (74, 44, 28, 255)


def glasses_layer(mz, eye):
    """Round frames drawn to suit a three-quarter face: one lens on the eye, one at the front of the muzzle."""
    def fn(d, k):
        ex, ey = mz[0] + eye[0], mz[1] + eye[1]
        w = int(2.4 * k)
        for cx, cy, r in ((ex, ey, 11.5), (ex + 25, ey + 1.5, 10.5)):
            d.ellipse([(cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k], outline=INK, width=w)
        d.line([((ex + 11.5) * k, (ey + 0.5) * k), ((ex + 14.5) * k, (ey + 1) * k)], fill=INK, width=w)
        d.line([((ex - 11.5) * k, (ey - 1) * k), ((ex - 25) * k, (ey - 4) * k)], fill=INK, width=w)
    return supersample(fn)


def cap_dome(cx, top):
    """The cap seen from behind: a dome and a button, no brim."""
    def fn(d, k):
        d.ellipse([(cx - 21) * k, (top + 1) * k, (cx + 21) * k, (top + 27) * k], fill=(52, 70, 128, 255), outline=INK, width=int(2.4 * k))
        d.ellipse([(cx - 3) * k, (top - 1) * k, (cx + 3) * k, (top + 5) * k], fill=(88, 112, 176, 255), outline=INK, width=int(1.6 * k))
    return supersample(fn)


def eye_offset(frame_rgba, mz):
    a = np.array(frame_rgba).astype(int)
    dark = (a[:, :, 3] > 200) & (a.max(axis=2) < 70)
    lab, n = ndimage.label(dark)
    best = None
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if 25 < len(xs) < 220 and abs(xs.mean() - mz[0]) < 70 and abs(ys.mean() - mz[1]) < 45:
            fill = len(xs) / ((xs.ptp() + 1) * (ys.ptp() + 1))
            if fill > 0.6 and (best is None or len(xs) > best[2]):
                best = (xs.mean(), ys.mean(), len(xs))
    return (best[0] - mz[0], best[1] - mz[1]) if best else (-26.0, -12.0)


def build():
    sheet = np.array(Image.open(SHEET).convert('RGB')).astype(int)
    atlas = Image.open('assets/characters/capybara.png').convert('RGBA')
    names = load_names()
    rows = (len(names) + COLS - 1) // COLS

    def cell(n):
        i = names.index(n)
        return atlas.crop(((i % COLS) * CELL_W, (i // COLS) * CELL_H, (i % COLS + 1) * CELL_W, (i // COLS + 1) * CELL_H))

    def cell_muzzle(img):
        a = np.array(img).astype(int)
        return muzzle(a[:, :, :3], a[:, :, 3] > 200)

    muzzles = {n: cell_muzzle(cell(n)) for n in names if n not in BACK_FRAMES}
    idle = muzzles['idle']
    eye = eye_offset(cell('idle'), idle)

    layers = {}
    for name, box in FIGURE.items():
        rgb, solid, origin = figure(sheet, box)
        mz = muzzle(rgb, solid)
        alpha = trace(name, rgb, solid, origin)
        rgba = Image.fromarray(np.dstack([rgb, np.where(alpha, 255, 0)]).astype(np.uint8), 'RGBA')
        mult, dx, dy = FIT[name]
        layers[name] = (rgba, mz, (idle[2] / mz[2]) ** 0.5 * mult, dx, dy)

    out = Image.new('RGBA', (COLS * CELL_W, rows * CELL_H * len(ORDER)))
    for slot, name in enumerate(ORDER):
        for i, frame in enumerate(names):
            tile = Image.new('RGBA', (CELL_W, CELL_H))
            base = cell(frame)
            if frame in BACK_FRAMES:
                ys, xs = np.where(np.array(base)[:, :, 3] > 200)
                top, cx = int(ys.min()), float(xs.mean())
                if name == 'chef':
                    rgba, mz, sc, _, _ = layers['chef']
                    small = rgba.convert('RGBa').resize((round(rgba.width * sc), round(rgba.height * sc)), Image.LANCZOS).convert('RGBA')
                    bb = small.getbbox()
                    tile.alpha_composite(small.crop(bb), (round(cx - (bb[2] - bb[0]) / 2), round(top + 12 - (bb[3] - bb[1]))))
                elif name == 'cap':
                    tile = cap_dome(cx, top)
            elif name == 'glasses':
                tile = glasses_layer(muzzles[frame], eye)
            else:
                rgba, mz, sc, dx, dy = layers[name]
                small = rgba.convert('RGBa').resize((round(rgba.width * sc), round(rgba.height * sc)), Image.LANCZOS).convert('RGBA')
                m = muzzles[frame]
                px_, py_ = round(m[0] - mz[0] * sc + dx), round(m[1] - mz[1] * sc + dy)
                canvas = Image.new('RGBA', (CELL_W + 400, CELL_H + 400))
                canvas.alpha_composite(small, (px_ + 200, py_ + 200))
                tile = canvas.crop((200, 200, 200 + CELL_W, 200 + CELL_H))
            out.paste(tile, ((i % COLS) * CELL_W, slot * rows * CELL_H + (i // COLS) * CELL_H))
    out.save(OUT, optimize=True)
    with open('src/render/accessoryAtlas.ts', 'w', newline='\n') as f:
        f.write('// Generated by scripts/build-accessories.py. Do not edit by hand.\n')
        f.write(f"export const ACCESSORIES = [{', '.join(repr(n) for n in ORDER)}] as const;\n")
        f.write('export type Accessory = (typeof ACCESSORIES)[number];\n')
        f.write(f'export const ACCESSORY_ROWS = {rows};\n')


if __name__ == '__main__':
    build()
