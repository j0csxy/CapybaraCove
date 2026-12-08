"""
Cut assets/characters/capybara-reference.png into the atlas the app draws from.
Run from the repo root:  python scripts/build-sprites.py   (needs: pip install pillow numpy scipy)
"""
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage

SHEET = 'assets/characters/capybara-reference.png'
OUT = 'assets/characters/capybara.png'
BODY_PX = 120                      # standing height in the atlas
CELL_W, CELL_H = 192, 168
ANCHOR_X, ANCHOR_Y = 96, 160       # where the feet go inside a cell

# Boxes on the reference sheet (left, top, right, bottom).
IDLE = [(70, 66, 262, 310)]
WALK = [(332, 88, 478, 302), (480, 88, 630, 302), (631, 88, 776, 302), (777, 88, 918, 302)]
BACK = [(64, 396, 183, 570)]
NAMES = ['happy', 'sad', 'sleepy', 'surprised', 'thinking', 'working', 'carrying', 'celebrating']
EDGES = [20, 189, 346, 510, 674, 832, 996, 1170, 1344]
MOODS = [(EDGES[i], 667, EDGES[i + 1], 880) for i in range(8)]


def cut(sheet, box):
    """One figure with a transparent background and without the sheet's white floor shadow."""
    a = np.array(sheet.crop(box)).astype(int)
    hi, lo = a.max(axis=2), a.min(axis=2)
    rows = np.where((hi >= 36).any(axis=1))[0]
    floor = int(rows[-1] - (rows[-1] - rows[0]) * 0.14)
    grey = (hi >= 36) & (hi - lo <= hi * 0.22)
    grey[:floor] = False
    a[grey] = 0
    dark, _ = ndimage.label(a.max(axis=2) < 36)
    border = set(np.unique(np.concatenate([dark[0], dark[-1], dark[:, 0], dark[:, -1]]))) - {0}
    solid = ~np.isin(dark, list(border))
    parts, n = ndimage.label(solid, structure=np.ones((3, 3)))
    sizes = ndimage.sum(solid, parts, range(1, n + 1))
    solid = np.isin(parts, [i + 1 for i, s in enumerate(sizes) if s > 25])
    body = parts == int(np.argmax(sizes)) + 1
    rgba = np.dstack([a, np.where(solid, 255, 0)]).astype(np.uint8)
    ys, xs = np.where(body)
    top, bottom = ys.min(), ys.max()
    torso = (ys > top + (bottom - top) * 0.45) & (ys < top + (bottom - top) * 0.85)
    return Image.fromarray(rgba, 'RGBA'), float(xs[torso].mean()), int(bottom) + 1, int(bottom - top + 1)


def place(figure, scale):
    img, cx, bottom, _ = figure
    small = img.convert('RGBa').resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS).convert('RGBA')
    cell = Image.new('RGBA', (CELL_W, CELL_H))
    cell.paste(small, (round(ANCHOR_X - cx * scale), round(ANCHOR_Y - bottom * scale)))
    return cell


def group(sheet, boxes):
    """Figures drawn at the same size on the sheet share one scale."""
    figures = [cut(sheet, b) for b in boxes]
    scale = BODY_PX / float(np.median([f[3] for f in figures]))
    return [place(f, scale) for f in figures]


def satchel(carrying):
    """Lift the bag and strap off the carrying pose so they can ride on the walk frames."""
    mask = Image.new('L', carrying.size, 0)
    d = ImageDraw.Draw(mask)
    for outline in SATCHEL:
        d.polygon([(ANCHOR_X + p, ANCHOR_Y + q) for p, q in outline], fill=255)
    layer = Image.new('RGBA', carrying.size)
    layer.paste(carrying, (0, 0), mask)
    a = np.array(layer).astype(int)
    r, g = a[:, :, 0], a[:, :, 1]
    a[(r > 215) & (g > 120) & (g < 185), 3] = 0         # drop the orange fur caught inside the outline
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


# Outlines of the satchel, relative to the feet anchor of the carrying cell.
BAG_FIT = 0.86
SATCHEL = [
    [(-32, -63), (-28, -66), (-19, -64), (-9, -60), (-4, -54), (-3, -50), (-10, -54), (-20, -58), (-32, -60)],
    [(0, -48), (13, -52), (24, -60), (30, -68), (34, -66), (34, -60), (26, -52), (14, -44), (2, -38)],
    [(-32, -53), (-25, -57), (-11, -56), (-4, -52), (2, -51), (3, -45), (3, -36), (0, -33), (0, -24), (-4, -20), (-16, -19), (-28, -21), (-32, -26), (-33, -36)],
]


def main():
    sheet = Image.open(SHEET).convert('RGB')
    frames = {'idle': group(sheet, IDLE)[0]}
    for i, cell in enumerate(group(sheet, WALK)):
        frames[f'walk{i}'] = cell
    frames['back'] = group(sheet, BACK)[0]
    frames.update(zip(NAMES, group(sheet, MOODS)))

    bag = satchel(frames['carrying'])
    # The walking figure is a little slimmer than the carrying one, so narrow the satchel to fit.
    narrow = bag.convert('RGBa').resize((round(CELL_W * BAG_FIT), CELL_H), Image.LANCZOS).convert('RGBA')
    worn = Image.new('RGBA', (CELL_W, CELL_H))
    worn.paste(narrow, (round(ANCHOR_X * (1 - BAG_FIT)), 0))
    for i in range(4):
        frames[f'carry{i}'] = Image.alpha_composite(frames[f'walk{i}'], worn)
    # From behind only the pouch shows, peeking out past one side.
    pouch = Image.new('L', (CELL_W, CELL_H), 0)
    ImageDraw.Draw(pouch).polygon([(ANCHOR_X + p, ANCHOR_Y + q) for p, q in SATCHEL[-1]], fill=255)
    only_bag = Image.new('RGBA', (CELL_W, CELL_H))
    only_bag.paste(bag, (0, 0), pouch)
    side = Image.new('RGBA', (CELL_W, CELL_H))
    side.paste(only_bag.crop(only_bag.getbbox()), (ANCHOR_X + 18, ANCHOR_Y - 58))
    frames['carryBack'] = Image.alpha_composite(side, frames['back'])

    names = list(frames)
    cols = 6
    atlas = Image.new('RGBA', (cols * CELL_W, ((len(names) + cols - 1) // cols) * CELL_H))
    for i, n in enumerate(names):
        atlas.paste(frames[n], ((i % cols) * CELL_W, (i // cols) * CELL_H))
    atlas.save(OUT, optimize=True)

    listed = ', '.join(f"'{n}'" for n in names)
    with open('src/render/capybaraAtlas.ts', 'w', newline='\n') as f:
        f.write('// Generated by scripts/build-sprites.py. Do not edit by hand.\n')
        f.write(f'export const ATLAS = {{ cellW: {CELL_W}, cellH: {CELL_H}, anchorX: {ANCHOR_X}, anchorY: {ANCHOR_Y}, cols: {cols}, bodyPx: {BODY_PX} }} as const;\n')
        f.write(f'export const FRAMES = [{listed}] as const;\n')
        f.write('export type FrameName = (typeof FRAMES)[number];\n')


main()
import importlib.util as _u
_spec = _u.spec_from_file_location("build_accessories", __file__.replace("build-sprites.py", "build-accessories.py"))
_mod = _u.module_from_spec(_spec)
_spec.loader.exec_module(_mod)
_mod.build()
