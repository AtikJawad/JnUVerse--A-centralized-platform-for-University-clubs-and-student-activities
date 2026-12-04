"""Draw 12 flat student avatars (6 male, 6 female) as SVG — JnUVerse showcase Phase 6, screen 12."""
import os, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
os.makedirs(OUT, exist_ok=True)

SKIN = {"light": ("#F3CFB3", "#E2B596"), "medium": ("#D9A57E", "#C48B63"), "tan": ("#C08A5E", "#A87248"), "deep": ("#8D5A3B", "#764A2F")}
INK = "#2B2B3A"

def face(skin, ears=True, cheeks=True):
    s, shade = SKIN[skin]
    out = [f'<rect x="68" y="92" width="24" height="22" rx="9" fill="{shade}"/>']
    if ears:
        out += [f'<ellipse cx="48" cy="74" rx="7" ry="8" fill="{s}"/>', f'<ellipse cx="112" cy="74" rx="7" ry="8" fill="{s}"/>',
                f'<ellipse cx="48.5" cy="74.5" rx="3.2" ry="4" fill="{shade}"/>', f'<ellipse cx="111.5" cy="74.5" rx="3.2" ry="4" fill="{shade}"/>']
    # a bigger, rounder cartoon head with a soft shadow on one side
    out += [f'<ellipse cx="80" cy="70" rx="32" ry="34" fill="{s}"/>',
            f'<path d="M98 42 C116 54 116 92 94 102 C106 88 108 60 98 42 Z" fill="{shade}" opacity="0.35"/>']
    return "".join(out)

def eye(cx, cy, iris, lashes):
    out = [f'<ellipse cx="{cx}" cy="{cy}" rx="7" ry="8" fill="#fff"/>',
           f'<circle cx="{cx + 0.6}" cy="{cy + 1}" r="5" fill="{iris}"/>',
           f'<circle cx="{cx + 0.8}" cy="{cy + 1.3}" r="2.6" fill="{INK}"/>',
           f'<circle cx="{cx + 2.4}" cy="{cy - 1.2}" r="1.7" fill="#fff"/>',
           f'<circle cx="{cx - 1.4}" cy="{cy + 3}" r="0.9" fill="#fff"/>',
           ]
    if lashes:
        # a lash line hugging the top of the eye (not a second eyebrow)
        out.append(f'<path d="M{cx - 7} {cy - 3} Q{cx} {cy - 9} {cx + 7} {cy - 3}" stroke="{INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>')
        side = 1 if cx > 80 else -1
        out.append(f'<path d="M{cx + side * 7} {cy - 2.5} l{side * 3.2} -2.6" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>')
    return "".join(out)

def features(glasses=False, brows=INK, smile="#9C3D3D", cheeks=True, lashes=False, iris="#6B4226", skin="medium"):
    shade = SKIN[skin][1]
    out = [
        f'<path d="M60 58 Q67 53 75 57" stroke="{brows}" stroke-width="3.2" fill="none" stroke-linecap="round"/>',
        f'<path d="M85 57 Q93 53 100 58" stroke="{brows}" stroke-width="3.2" fill="none" stroke-linecap="round"/>',
        eye(68, 70, iris, lashes), eye(92, 70, iris, lashes),
        f'<path d="M77.5 80 Q80 83.5 82.5 80" stroke="{shade}" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
        # happy open smile with teeth and tongue
        '<path d="M69 87 Q80 101 91 87 Z" fill="#7A2633"/>',
        '<path d="M71 87.5 L89 87.5 Q88 90.5 80 90.8 Q72 90.5 71 87.5 Z" fill="#fff"/>',
        '<path d="M74 95 Q80 91.5 86 95 Q80 98.5 74 95 Z" fill="#F07B86"/>',
    ]
    if cheeks:
        out += ['<ellipse cx="58" cy="83" rx="6" ry="4" fill="#FF7E8A" opacity="0.38"/>',
                '<ellipse cx="102" cy="83" rx="6" ry="4" fill="#FF7E8A" opacity="0.38"/>']
    if glasses:
        out += [
            f'<circle cx="68" cy="71" r="10.5" fill="#fff" fill-opacity="0.12" stroke="{INK}" stroke-width="2.6"/>',
            f'<circle cx="92" cy="71" r="10.5" fill="#fff" fill-opacity="0.12" stroke="{INK}" stroke-width="2.6"/>',
            f'<path d="M78.5 70 Q80 68 81.5 70" stroke="{INK}" stroke-width="2.4" fill="none"/>',
        ]
    return "".join(out)

def body(shirt, collar=None, strap="#3A3550"):
    out = [f'<path d="M18 162 C18 124 46 108 80 108 C114 108 142 124 142 162 Z" fill="{shirt}"/>']
    if collar:
        out.append(f'<path d="M66 108 L80 124 L94 108 Z" fill="{collar}"/>')
    # backpack strap: they are students
    out.append(f'<path d="M106 112 C112 128 114 145 114 162 L124 162 C124 142 121 124 114 110 Z" fill="{strap}" opacity="0.9"/>')
    return "".join(out)

def shine(path):
    """A soft highlight on hair."""
    return f'<path d="{path}" stroke="#ffffff" stroke-opacity="0.28" stroke-width="3" fill="none" stroke-linecap="round"/>'

# ---- hair (male)
def hair_short(c):
    return f'<path d="M47 70 C45 40 62 29 81 29 C101 29 116 41 113 70 C110 57 103 50 92 48 C84 52 70 53 58 51 C52 55 48 62 47 70 Z" fill="{c}"/>'
def hair_sidepart(c):
    return (f'<path d="M47 72 C44 40 62 28 82 28 C102 28 117 42 113 72 C111 60 107 53 101 49 C90 47 76 49 66 57 C62 50 57 47 51 52 C49 58 48 64 47 72 Z" fill="{c}"/>'
            '')
def hair_curly(c):
    dots = [(52,58,9),(58,46,10),(68,38,10),(80,35,11),(92,38,10),(102,46,10),(108,58,9),(62,52,8),(80,46,8),(98,52,8)]
    return "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y, r in dots)
def hair_quiff(c):
    return f'<path d="M47 70 C45 44 56 30 70 26 C78 18 96 18 104 28 C112 34 116 48 113 70 C110 58 104 51 94 49 C84 51 70 52 58 51 C52 55 48 62 47 70 Z" fill="{c}"/>'
def hair_buzz(c):
    return f'<path d="M48 66 C48 42 63 33 80 33 C97 33 112 42 112 66 C108 56 98 50 80 50 C62 50 52 56 48 66 Z" fill="{c}" opacity="0.85"/>'
def beard(c):
    return (f'<path d="M51 76 C52 100 66 108 80 108 C94 108 108 100 109 76 C104 92 95 98 80 98 C65 98 56 92 51 76 Z" fill="{c}"/>'
            f'<path d="M70 92 Q80 88 90 92 Q80 96 70 92 Z" fill="{c}"/>')

# ---- hair (female)
def long_back(c, bottom=118):
    return f'<path d="M43 74 C40 36 60 24 80 24 C100 24 120 36 117 74 C118 92 120 106 122 {bottom} C110 116 102 112 96 108 L64 108 C58 112 50 116 38 {bottom} C40 106 42 92 43 74 Z" fill="{c}"/>'
def fringe(c):
    return f'<path d="M48 66 C49 42 63 33 80 33 C97 33 111 42 112 66 C106 52 96 46 84 45 C76 50 64 54 54 55 C51 58 49 62 48 66 Z" fill="{c}"/>'
def bob_back(c):
    return f'<path d="M44 74 C41 38 60 26 80 26 C100 26 119 38 116 74 C116 86 117 94 118 100 L104 100 L104 80 L56 80 L56 100 L42 100 C43 94 44 86 44 74 Z" fill="{c}"/>'
def bun(c):
    return f'<circle cx="80" cy="25" r="13" fill="{c}"/>' + fringe(c)
def ponytail(c):
    return f'<path d="M108 54 C126 58 130 82 122 104 C118 92 114 80 108 70 Z" fill="{c}"/>'
def hijab_back(c):
    return f'<path d="M38 76 C36 38 57 22 80 22 C103 22 124 38 122 76 C122 96 116 108 106 116 L54 116 C44 108 38 96 38 76 Z" fill="{c}"/>'
def hijab_front(c, trim):
    return (f'<path d="M48 70 C48 44 62 34 80 34 C98 34 112 44 112 70 C108 52 96 44 80 44 C64 44 52 52 48 70 Z" fill="{c}"/>'
            f'<path d="M50 60 C58 42 102 42 110 60" stroke="{trim}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.35"/>')
def hijab_drape(c):
    return f'<path d="M30 162 C30 128 48 110 66 104 L80 118 L94 104 C112 110 130 128 130 162 Z" fill="{c}"/>'

def avatar(key, bg, parts_back, parts_face, parts_front):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="Student avatar">'
            f'<defs><clipPath id="c-{key}"><circle cx="80" cy="80" r="80"/></clipPath></defs>'
            f'<circle cx="80" cy="80" r="80" fill="{bg}"/>'
            f'<g clip-path="url(#c-{key})"><g transform="translate(80 86) scale(1.2) translate(-80 -78)">{parts_back}{parts_face}{parts_front}</g></g></svg>')

A = {}
HL_SHORT = shine("M60 40 Q72 33 86 34")
HL_LONG = shine("M58 40 Q70 32 84 32")
# male
A["m1"] = avatar("m1", "#E3E6FF", body("#2B34B9", "#ffffff"), face("medium") + features(skin="medium"), hair_short("#1F1A17") + HL_SHORT)
A["m2"] = avatar("m2", "#DDF3E6", body("#0F8A5F", "#ffffff"), face("tan") + features(glasses=True, skin="tan"), hair_sidepart("#16120F") + HL_SHORT)
A["m3"] = avatar("m3", "#FFE7D1", body("#E07A1F", "#ffffff"), face("deep") + features(skin="deep", iris="#4A2C1C"), hair_curly("#1A1410"))
A["m4"] = avatar("m4", "#EDE3FF", body("#6D3FD1"), face("medium") + features(skin="medium"), hair_short("#231C18") + HL_SHORT + beard("#2A211C"))
A["m5"] = avatar("m5", "#D7F1F4", body("#0E7C86", "#ffffff"), face("light") + features(skin="light", iris="#3F6E8C"), hair_quiff("#3A2A20") + shine("M74 26 Q88 20 100 28"))
A["m6"] = avatar("m6", "#FFE0E3", body("#C9374A"), face("tan") + features(glasses=True, skin="tan"), hair_buzz("#1C1714"))
# female
A["f1"] = avatar("f1", "#E3E6FF", hijab_back("#2B3A8F") + body("#7F8BE0", strap="#1E2A6B") + hijab_drape("#2B3A8F"), face("medium", ears=False) + features(skin="medium", lashes=True), hijab_front("#2B3A8F", "#8C97F0"))
A["f2"] = avatar("f2", "#FFE3EF", long_back("#1B1512") + body("#D9468A", "#ffffff"), face("tan") + features(skin="tan", lashes=True), fringe("#1B1512") + HL_LONG)
A["f3"] = avatar("f3", "#F6E3E3", hijab_back("#8A2D3B") + body("#F0B9C0", strap="#5E1C27") + hijab_drape("#8A2D3B"), face("light", ears=False) + features(glasses=True, skin="light", lashes=True), hijab_front("#8A2D3B", "#E39BA6"))
A["f4"] = avatar("f4", "#FFF2CC", body("#E8A317", "#ffffff"), face("deep") + features(skin="deep", lashes=True, iris="#4A2C1C"), bun("#16110E") + HL_LONG)
A["f5"] = avatar("f5", "#D7F1F4", bob_back("#3B2618") + body("#14868F"), face("light") + features(glasses=True, skin="light", lashes=True, iris="#3F6E8C"), fringe("#3B2618") + HL_LONG)
A["f6"] = avatar("f6", "#EDE3FF", ponytail("#20160F") + body("#8A6BE8", "#ffffff"), face("medium") + features(skin="medium", lashes=True), fringe("#20160F") + HL_LONG)

for k, svg in A.items():
    with open(os.path.join(OUT, f"{k}.svg"), "w") as f:
        f.write(svg)
print("wrote", len(A), "avatars to", OUT)
