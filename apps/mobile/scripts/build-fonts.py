"""
Adds Cyrillic and the Uzbek letters ʻ ʼ to the two display families of design v3.

Bricolage Grotesque and Instrument Serif ship Latin only, so Russian headings fell back to a system serif.
Cyrillic comes from Onest / Playfair Display Italic (all four families are SIL OFL 1.1), scaled to match.

  pip install fonttools uharfbuzz
  python scripts/build-fonts.py <dir with unpacked @expo-google-fonts/{onest,playfair-display}>/ assets/fonts
"""
import sys, glob, os
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.otlLib import builder as ot


donors, out = sys.argv[1:3]
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'node_modules', '@expo-google-fonts')
CYR = [c for c in range(0x400, 0x460)] + [0x2116, 0x20BD]
ALIAS = {0x2BB: 0x2018, 0x2BC: 0x2019}  # Uzbek oʻ gʻ and the tutuq belgisi


def one(path):
    return glob.glob(path + '/*.ttf')[0]


def kerning(path, cps):
    face = hb.Face(hb.Blob.from_file_path(path)); font = hb.Font(face)
    def adv(text, on):
        b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
        hb.shape(font, b, {'kern': on, 'liga': False})
        return b.glyph_positions[0].x_advance
    res = {}
    for a in cps:
        for c in cps:
            t = chr(a) + chr(c); k = adv(t, True) - adv(t, False)
            if k: res[a, c] = k
    return res


def build(base, donor, name, xs=1.0):
    f, d = TTFont(one(f'{here}/{base}')), TTFont(one(f'{donors}/{donor}'))
    fc, dc, dg = f.getBestCmap(), d.getBestCmap(), d.getGlyphSet()
    sy = f['OS/2'].sxHeight / d['OS/2'].sxHeight      # same x-height as the Latin
    sx = sy * xs
    order, glyf, hmtx, new = f.getGlyphOrder()[:], f['glyf'], f['hmtx'], {}
    for cp in CYR:
        if cp in fc or cp not in dc: continue
        gn = 'uni%04X' % cp
        if gn in glyf.glyphs: gn += '.cy'
        pen = TTGlyphPen(None)
        rec = DecomposingRecordingPen(dg); dg[dc[cp]].draw(rec)
        rec.replay(TransformPen(pen, (sx, 0, 0, sy, 0, 0)))
        g = pen.glyph(dropImpliedOnCurves=False)
        order.append(gn); glyf.glyphs[gn] = g; g.recalcBounds(glyf)
        hmtx[gn] = (round(dg[dc[cp]].width * sx), getattr(g, 'xMin', 0) or 0)
        new[cp] = gn
    f.setGlyphOrder(order); glyf.glyphOrder = order
    f['maxp'].numGlyphs = len(order)
    for t in f['cmap'].tables:
        if t.isUnicode():
            t.cmap.update(new)
            t.cmap.update({k: fc[v] for k, v in ALIAS.items() if k not in fc})
    pairs = {}
    for (a, c), v in kerning(one(f'{donors}/{donor}'), [c for c in new if c < 0x460]).items():
        r = round(v * sx)
        if r: pairs[new[a], new[c]] = (ot.buildValue({'XAdvance': r}), None)
    gpos = f['GPOS'].table
    sub = ot.buildPairPosGlyphs(pairs, f.getReverseGlyphMap())
    gpos.LookupList.Lookup.append(ot.buildLookup(sub)); gpos.LookupList.LookupCount += 1
    n = 0
    for fr in gpos.FeatureList.FeatureRecord:
        if fr.FeatureTag == 'kern':
            fr.Feature.LookupListIndex.append(gpos.LookupList.LookupCount - 1); fr.Feature.LookupCount += 1; n += 1
    assert n, 'no kern feature'
    f['OS/2'].recalcUnicodeRanges(f)
    fam, style = name.split('-')
    for r in f['name'].names:
        v = {1: fam, 2: style, 3: name, 4: f'{fam} {style}', 6: name, 16: fam, 17: style}.get(r.nameID)
        if v: r.string = v
    f.save(f'{out}/{name}.ttf')
    m = [hex(c) for c in list(range(0x410, 0x450)) + [0x401, 0x451, 0x2BB, 0x2BC] if c not in TTFont(f'{out}/{name}.ttf').getBestCmap()]
    print(name, 'added', len(new), 'kern pairs', len(pairs), 'missing', m, os.path.getsize(f'{out}/{name}.ttf') // 1024, 'KB')


for w in ['500Medium', '600SemiBold', '700Bold', '800ExtraBold']:
    build(f'bricolage-grotesque/{w}', f'onest/package/{w}', f'BirKunDisplay-{w[:3]}')
build('instrument-serif/400Regular_Italic', 'playfair-display/package/400Regular_Italic', 'BirKunAccent-Italic', .87)
build('instrument-serif/400Regular', 'playfair-display/package/400Regular', 'BirKunAccent-Regular', .87)

# JetBrains Mono already has Cyrillic; it only lacks the Uzbek letter ʻ.
for w in ['400Regular', '500Medium']:
    f = TTFont(one(f'{here}/jetbrains-mono/{w}'))
    fc = dict(f.getBestCmap())
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap.update({k: fc[v] for k, v in ALIAS.items() if k not in fc})
    n = f'BirKunMono-{w[:3]}'
    for r in f['name'].names:
        v = {1: 'BirKunMono', 2: w[:3], 3: n, 4: f'BirKunMono {w[:3]}', 6: n, 16: 'BirKunMono', 17: w[:3]}.get(r.nameID)
        if v: r.string = v
    f.save(f'{out}/{n}.ttf')
    print(n, 0x2BB in f.getBestCmap())
