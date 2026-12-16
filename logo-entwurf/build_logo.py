#!/usr/bin/env python3
"""Erzeugt die endgültigen Logo-Dateien (Variante M1: Speed × Zweizeilig).

Alle Buchstaben sind selbst gezeichnete Formen (keine Schriftdatei nötig),
dadurch sieht das Logo auf jedem Gerät gleich aus.

Aufruf:  python3 logo-entwurf/build_logo.py   → schreibt nach assets/logo/
"""
import math
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "logo")

H = 36          # Versalhöhe
SLANT = 11      # Kursivwinkel in Grad (passt zum Sport-K)

# ---------- Buchstaben (aufrecht, Ursprung oben links, Strichstärke 8) ----------
# Jeder Buchstabe: (Breite, Pfad). Löcher über fill-rule="evenodd".
GLYPHS = {
    "K": (29, "M0 0H8V14L19 0H29L15.5 17L29 36H19L10 23L8 25.5V36H0Z"),
    "L": (24, "M0 0H8V28.5H24V36H0Z"),
    "E": (24, "M0 0H24V7.5H8V14.5H21V21.5H8V28.5H24V36H0Z"),
    "I": (8,  "M0 0H8V36H0Z"),
    "N": (30, "M0 0H8L22 22V0H30V36H22L8 14V36H0Z"),
    "D": (31, "M0 0H14C25 0 31 7 31 18C31 29 25 36 14 36H0Z"
              "M8 7.5V28.5H14C20 28.5 23 24 23 18C23 12 20 7.5 14 7.5Z"),
    "T": (26, "M0 0H26V7.5H17V36H9V7.5H0Z"),
    "A": (30, "M0 36L11 0H19L30 36H21.5L19.6 29H10.4L8.5 36Z"
              "M12.4 22H17.6L15 12.5Z"),
    "G": (31, "M31 9C28 3 22 0 16 0C6 0 0 8 0 18C0 28 6 36 16 36C24 36 31 31 31 22V15.5H16V22.5H23"
              "C22 26.5 19.5 28.5 16 28.5C11 28.5 8 24 8 18C8 12 11 7.5 16 7.5C19.5 7.5 22 9 24 12Z"),
}


def word(text, x, top, gap):
    """Liefert (SVG-Elemente, rechte Kante) für ein kursives Wort."""
    parts, cx = [], x
    for ch in text:
        w, d = GLYPHS[ch]
        parts.append(f'<path transform="translate({cx:g} {top:g}) skewX(-{SLANT})" d="{d}"/>')
        cx += w + gap
    return parts, cx - gap


# ---------- Sport-K (Bildzeichen, Feld 0–130) ----------
K_POLYS = [
    "22,112 40,112 58,18 40,18",
    "48,56 92,18 116,18 44,78",
    "56,68 70,54 100,112 80,112",
]

GOLD_STOPS = """<stop offset="0" stop-color="#8a6a2e"/><stop offset=".42" stop-color="#ead6a0"/><stop offset=".58" stop-color="#c6a567"/><stop offset="1" stop-color="#94743a"/>"""


def defs(main_is_gold=False, speed_col="#d9bf86"):
    return f"""<defs>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">{GOLD_STOPS}</linearGradient>
  <linearGradient id="goldText" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8843f"/><stop offset=".45" stop-color="#ead6a0"/><stop offset=".65" stop-color="#c6a567"/><stop offset="1" stop-color="#9c7a3c"/></linearGradient>
  <linearGradient id="speed" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="78" y2="0"><stop offset="0" stop-color="{speed_col}" stop-opacity="0"/><stop offset="1" stop-color="{speed_col}"/></linearGradient>
  <linearGradient id="goldMark" gradientUnits="userSpaceOnUse" x1="20" y1="18" x2="116" y2="112"><stop offset="0" stop-color="#a8843f"/><stop offset=".45" stop-color="#ead6a0"/><stop offset=".65" stop-color="#c6a567"/><stop offset="1" stop-color="#9c7a3c"/></linearGradient>
  <linearGradient id="stripe" gradientUnits="userSpaceOnUse" x1="0" y1="26" x2="130" y2="106">{GOLD_STOPS}</linearGradient>
</defs>"""


def _clip(subject, clipper):
    """Sutherland-Hodgman: schneidet ein Polygon mit einem konvexen Polygon."""
    def inside(p, a, b):
        return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0

    def cut(p, q, a, b):
        x1, y1, x2, y2, x3, y3, x4, y4 = *p, *q, *a, *b
        den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
        t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den
        return (x1 + t * (x2 - x1), y1 + t * (y2 - y1))

    out = subject
    for i in range(len(clipper)):
        a, b = clipper[i], clipper[(i + 1) % len(clipper)]
        inp, out = out, []
        for j in range(len(inp)):
            p, q = inp[j - 1], inp[j]
            if inside(q, a, b):
                if not inside(p, a, b):
                    out.append(cut(p, q, a, b))
                out.append(q)
            elif inside(p, a, b):
                out.append(cut(p, q, a, b))
        if not out:
            break
    return out


def _pts(s):
    return [tuple(map(float, p.split(","))) for p in s.split()]


def _fmt(poly):
    return " ".join(f"{x:.2f},{y:.2f}".replace(".00", "") for x, y in poly)


# Glanzstreifen (Eckpunkte in der Reihenfolge, die die Clip-Funktion erwartet)
STRIPES = [
    ([(0, 96), (130, 26), (130, 36), (0, 106)], 'fill="url(#stripe)"'),
    ([(0, 110), (130, 40), (130, 43), (0, 113)], 'fill="#c6a567"'),
]


def kmark(main, dx=0, dy=0, scale=1):
    """Das Sport-K als reine Flächen (ohne Clip-Masken → rendert überall scharf)."""
    t = f' transform="translate({dx:g} {dy:g}) scale({scale:g})"' if (dx or dy or scale != 1) else ""
    polys = [_pts(p) for p in K_POLYS]
    body = "".join(f'<polygon points="{_fmt(p)}"/>' for p in polys)
    stripes = ""
    for band, paint in STRIPES:
        for p in polys:
            piece = _clip(p, band)
            if len(piece) >= 3:
                stripes += f'<polygon points="{_fmt(piece)}" {paint}/>'
    return f'<g{t}><g fill="{main}">{body}</g>{stripes}</g>'


def logo(main, accent, filled=False, speed_col="#d9bf86", title="Car Detailing Klein"):
    klein, r1 = word("KLEIN", 182, 24, 7)
    detail, r2 = word("DETAILING", 172, 76, 4.5)
    right = math.ceil(max(r1, r2)) + 4
    if filled:
        det = f'<g fill="{accent}" fill-rule="evenodd">{"".join(detail)}</g>'
    else:
        det = (f'<g fill="none" stroke="{accent}" stroke-width="2" stroke-linejoin="miter" '
               f'fill-rule="evenodd">{"".join(detail)}</g>')
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 14 {right} 102" role="img" aria-label="{title}">
<title>{title}</title>
{defs(speed_col=speed_col)}
<path d="M0 44H78M22 64H74M8 86H68" stroke="url(#speed)" stroke-width="3.5" stroke-linecap="round"/>
{kmark("url(#goldMark)" if main.startswith("url(") else main, dx=50)}
<g fill="{main}" fill-rule="evenodd">{"".join(klein)}</g>
{det}
</svg>
"""


def icon(bg="#151311", main="#f4efe6", size=512, radius=112, fill=0.78):
    s = size / 130 * fill
    off = (size - 130 * s) / 2
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" role="img" aria-label="Car Detailing Klein">
{defs()}
<rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>
{kmark(main, dx=off + 4 * s, dy=off, scale=s)}
</svg>
"""


def share_image():
    """Vorschaubild 1200×630 für WhatsApp/Facebook: Logo auf dunklem Grund."""
    inner = logo("#f4efe6", "#c6a567", filled=True)
    w = int(inner.split('viewBox="0 14 ')[1].split()[0])
    lw = 820
    lh = lw * 102 / w
    inner = inner.replace('<svg xmlns="http://www.w3.org/2000/svg" ',
                          f'<svg x="{(1200 - lw) / 2:g}" y="{(630 - lh) / 2 - 30:g}" width="{lw}" height="{lh:g}" ', 1)
    inner = inner.replace("<title>Car Detailing Klein</title>\n", "")
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
<defs><radialGradient id="bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#2a2622"/><stop offset="1" stop-color="#0d0c0b"/></radialGradient></defs>
<rect width="1200" height="630" fill="url(#bg)"/>
{inner}
<rect x="540" y="470" width="120" height="2" fill="#c6a567"/>
<text x="600" y="520" text-anchor="middle" font-family="Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="30" font-weight="500" letter-spacing="6" fill="#f4efe6">FAHRZEUGAUFBEREITUNG IN WEIDEN</text>
</svg>
"""


FILES = {
    # Hauptlogo für helle Hintergründe (Konturschrift)
    "logo-hell.svg": logo("#1c1a17", "#8a6a2e", speed_col="#b8954f"),
    # für dunkle Hintergründe
    "logo-dunkel.svg": logo("#f4efe6", "#c6a567"),
    # Schwarz-Gold: alles in Metallic-Gold
    "logo-gold.svg": logo("url(#goldText)", "#c6a567"),
    # Kleine Größen (Website-Kopf, Rechnung): DETAILING ausgefüllt
    "logo-klein-hell.svg": logo("#1c1a17", "#8a6a2e", filled=True, speed_col="#b8954f"),
    "logo-klein-dunkel.svg": logo("#f4efe6", "#c6a567", filled=True),
    # Bildzeichen / App-Icon / Favicon
    "icon.svg": icon(),
    # Profilbild (Instagram, Facebook, WhatsApp, Google): quadratisch, Platz für runden Ausschnitt
    "profilbild.svg": icon(radius=0, fill=0.56),
    # Vorschaubild beim Teilen der Website (wird als JPG exportiert)
    "teilen-1200x630.svg": share_image(),
}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, svg in FILES.items():
        with open(os.path.join(OUT, name), "w") as f:
            f.write(svg)
        print("geschrieben:", os.path.normpath(os.path.join(OUT, name)))
