"""
Generates the SVG greenery for the BAA holiday decoration.

Everything is deterministic - the same seed always produces the same
garland - so the committed file never churns between runs.
"""
import math, random

# ── sprig: a small spray of pine needles radiating from one point ──
def sprig(idx, rng):
    """One pine sprig as an SVG <g> of needle strokes, drawn at origin
    pointing right. Rotation and placement happen at <use> time."""
    needles = []
    n = rng.randint(7, 10)
    length = rng.uniform(9, 15)
    spread = rng.uniform(58, 78)          # total fan angle, degrees
    for i in range(n):
        t = i / (n - 1)
        ang = math.radians(-spread / 2 + spread * t)
        # needles near the middle of the fan run longer
        l = length * (0.68 + 0.42 * math.sin(math.pi * t))
        x2 = math.cos(ang) * l
        y2 = math.sin(ang) * l
        needles.append(f'<line x1="0" y1="0" x2="{x2:.1f}" y2="{y2:.1f}"/>')
    return f'<g id="sp{idx}">' + "".join(needles) + "</g>"


def swag_y(x, width, scallops, top, sag):
    """Height of the garland rope at a given x - a run of sagging arcs."""
    span = width / scallops
    t = (x % span) / span
    return top + sag * math.sin(math.pi * t)


def swag_angle(x, width, scallops, top, sag, step=1.0):
    """Tangent angle of the rope at x, so sprigs sit along the curve."""
    y1 = swag_y(x - step, width, scallops, top, sag)
    y2 = swag_y(x + step, width, scallops, top, sag)
    return math.degrees(math.atan2(y2 - y1, 2 * step))


def garland(width=1200, height=104, scallops=3, top=10, sag=34, seed=7):
    rng = random.Random(seed)
    defs = "".join(sprig(i, rng) for i in range(8))
    out = [f'<defs>{defs}</defs>']

    # Three passes, back to front: a dark bulk layer, the main body,
    # then a lighter layer catching the light.
    layers = [
        ("holiday-pine-back",  3.0, 1.30, 7),
        ("holiday-pine-mid",   2.4, 1.05, 0),
        ("holiday-pine-front", 1.7, 0.80, -4),
    ]
    for cls, _w, scale, dy in layers:
        uses = []
        x = -6.0
        while x < width + 6:
            y = swag_y(x, width, scallops, top, sag) + dy
            base = swag_angle(x, width, scallops, top, sag)
            # Alternate sprigs above and below the rope for fullness.
            for side in (-1, 1):
                a = base + side * rng.uniform(42, 86)
                s = scale * rng.uniform(0.82, 1.18)
                sp = rng.randint(0, 7)
                uses.append(
                    f'<use href="#sp{sp}" transform="translate({x:.1f},{y:.1f}) '
                    f'rotate({a:.1f}) scale({s:.2f})"/>'
                )
            x += rng.uniform(9, 14)
        out.append(f'<g class="{cls}">' + "".join(uses) + "</g>")

    # Ornaments, berry clusters and pinecones, hung from the rope.
    rng2 = random.Random(seed + 1)
    span = width / scallops
    hangers = []
    # Biggest ornaments at the low point of each scallop.
    anchors = [(span * (i + 0.5), "big") for i in range(scallops)]
    # Smaller ones scattered along the rest of the run.
    for i in range(scallops):
        for frac in (0.18, 0.3, 0.7, 0.82):
            anchors.append((span * (i + frac), "small"))
    # A few decorative extras.
    extras = [(span * (i + f), k) for i in range(scallops)
              for f, k in ((0.38, "berry"), (0.62, "cone"))]

    for x, kind in anchors:
        y = swag_y(x, width, scallops, top, sag)
        if kind == "big":
            r, thread = 7.5, rng2.uniform(14, 20)
        else:
            r, thread = rng2.uniform(4.2, 5.8), rng2.uniform(7, 15)
        cy = y + thread + r
        tone = rng2.choice(["a", "b", "c"])
        hangers.append(
            f'<line class="holiday-thread" x1="{x:.1f}" y1="{y:.1f}" x2="{x:.1f}" y2="{cy - r:.1f}"/>'
            f'<circle class="holiday-bauble t{tone}" cx="{x:.1f}" cy="{cy:.1f}" r="{r:.1f}"/>'
            f'<circle class="holiday-gleam" cx="{x - r * 0.33:.1f}" cy="{cy - r * 0.36:.1f}" r="{r * 0.2:.1f}"/>'
        )

    for x, kind in extras:
        y = swag_y(x, width, scallops, top, sag)
        if kind == "berry":
            for dx, dy2, rr in ((-4.2, 3.0, 2.9), (4.0, 2.2, 2.6), (0.2, 6.8, 3.1)):
                hangers.append(
                    f'<circle class="holiday-berry" cx="{x + dx:.1f}" cy="{y + dy2 + 4:.1f}" r="{rr}"/>'
                )
        else:
            cy = y + 11
            hangers.append(
                f'<line class="holiday-thread" x1="{x:.1f}" y1="{y:.1f}" x2="{x:.1f}" y2="{cy - 6:.1f}"/>'
                f'<ellipse class="holiday-cone" cx="{x:.1f}" cy="{cy:.1f}" rx="4.6" ry="7"/>'
                f'<path class="holiday-cone-scale" d="M{x - 4.2:.1f},{cy - 2.6:.1f} Q{x:.1f},{cy + 0.6:.1f} {x + 4.2:.1f},{cy - 2.6:.1f}'
                f' M{x - 3.6:.1f},{cy + 1.4:.1f} Q{x:.1f},{cy + 4.4:.1f} {x + 3.6:.1f},{cy + 1.4:.1f}"/>'
            )

    out.append('<g class="holiday-hangers">' + "".join(hangers) + "</g>")
    return (f'<svg class="holiday-greenery" viewBox="0 0 {width} {height}" '
            f'preserveAspectRatio="xMidYMax slice" focusable="false">'
            + "".join(out) + "</svg>")


def corner(width=190, height=190, seed=21):
    """A dense cluster of greenery for a corner of the hero."""
    rng = random.Random(seed)
    defs = "".join(sprig(i, rng) for i in range(6))
    out = [f'<defs>{defs}</defs>']
    layers = [("holiday-pine-back", 1.5), ("holiday-pine-mid", 1.2), ("holiday-pine-front", 0.95)]
    for cls, scale in layers:
        uses = []
        for _ in range(78):
            # Cluster tightly into the corner, thinning as it runs out.
            d = rng.random() ** 1.45
            ang = math.radians(rng.uniform(0, 92))
            x = math.cos(ang) * d * width
            y = math.sin(ang) * d * height
            a = math.degrees(ang) + rng.uniform(-52, 52)
            s = scale * rng.uniform(0.75, 1.25)
            uses.append(f'<use href="#sp{rng.randint(0, 5)}" '
                        f'transform="translate({x:.1f},{y:.1f}) rotate({a:.1f}) scale({s:.2f})"/>')
        out.append(f'<g class="{cls}">' + "".join(uses) + "</g>")

    rng2 = random.Random(seed + 3)
    bits = []
    for _ in range(8):
        d = 0.18 + rng2.random() * 0.55
        ang = math.radians(rng2.uniform(8, 84))
        x, y = math.cos(ang) * d * width, math.sin(ang) * d * height
        r = rng2.uniform(5, 9)
        tone = rng2.choice(["a", "b", "c"])
        bits.append(f'<circle class="holiday-bauble t{tone}" cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>'
                    f'<circle class="holiday-gleam" cx="{x - r * 0.33:.1f}" cy="{y - r * 0.36:.1f}" r="{r * 0.2:.1f}"/>')
    for _ in range(6):
        d = 0.16 + rng2.random() * 0.6
        ang = math.radians(rng2.uniform(5, 88))
        x, y = math.cos(ang) * d * width, math.sin(ang) * d * height
        for dx, dy, rr in ((-4, 2, 2.8), (4, 1.4, 2.5), (0, 5.6, 3.0)):
            bits.append(f'<circle class="holiday-berry" cx="{x + dx:.1f}" cy="{y + dy:.1f}" r="{rr}"/>')
    out.append("".join(bits))

    return (f'<svg class="holiday-corner" viewBox="0 0 {width} {height}" '
            f'preserveAspectRatio="xMinYMin meet" focusable="false">'
            + "".join(out) + "</svg>")


if __name__ == "__main__":
    import sys
    which = sys.argv[1]
    if which == "garland":
        print(garland())
    elif which == "corner-left":
        print(corner(seed=21))
    elif which == "corner-right":
        print(corner(seed=48))


def fragment():
    """The whole rich-Christmas asset: garland plus two hero corners.
    Fetched and injected only while Christmas is running, so nothing
    here is carried by the site for the other eleven months."""
    return (
        "<!-- Generated by gen_garland.py - do not hand-edit. -->\n"
        '<div id="g">' + garland() + "</div>\n"
        '<div id="cl">' + corner(seed=21) + "</div>\n"
        '<div id="cr">' + corner(seed=48) + "</div>\n"
    )
