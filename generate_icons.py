from PIL import Image, ImageDraw, ImageFilter
import math, random, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
os.makedirs(OUT, exist_ok=True)
S = 1536

def make(maskable=False):
    img = Image.new("RGBA", (S, S))
    px = img.load()
    for y in range(S):
        for x in range(S):
            dx, dy = (x / S - .45), (y / S - .35)
            t = min(1, math.sqrt(dx*dx + dy*dy) / .85)
            px[x, y] = (int(38 - 29*t), int(35 - 23*t), int(100 - 72*t), 255)
    art = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(art)
    rnd = random.Random(7)
    for _ in range(65):
        x, y = rnd.randint(80, S-80), rnd.randint(80, S-80)
        r = rnd.choice([2, 3, 4, 5])
        d.ellipse((x-r, y-r, x+r, y+r), fill=(190, 220, 255, rnd.randint(90, 210)))

    def star(cx, cy, r, color):
        pts = []
        for i in range(8):
            a = -math.pi/2 + i*math.pi/4
            rr = r if i % 2 == 0 else r*.27
            pts.append((cx+math.cos(a)*rr, cy+math.sin(a)*rr))
        d.polygon(pts, fill=color)

    # Pocket-shaped badge with a stitched lower seam.
    pocket = [(300, 365), (1236, 365), (1236, 1000), (1190, 1110),
              (768, 1370), (346, 1110), (300, 1000)]
    d.polygon(pocket, fill=(20, 27, 65, 255))
    d.line(pocket + [pocket[0]], fill=(56, 189, 248, 255), width=30, joint="curve")
    inner = [(365, 435), (1171, 435), (1171, 980), (1135, 1058),
             (768, 1285), (401, 1058), (365, 980)]
    for i in range(len(inner)):
        a, b = inner[i], inner[(i+1) % len(inner)]
        length = math.dist(a, b)
        n = max(1, int(length / 65))
        for j in range(n):
            t1, t2 = (j+.15)/n, (j+.6)/n
            p1 = (a[0]+(b[0]-a[0])*t1, a[1]+(b[1]-a[1])*t1)
            p2 = (a[0]+(b[0]-a[0])*t2, a[1]+(b[1]-a[1])*t2)
            d.line([p1, p2], fill=(65, 100, 160, 255), width=10)

    cx, cy, R = 768, 760, 300
    angle = -24

    ring = Image.new("RGBA", (S, S), (0,0,0,0))
    rd = ImageDraw.Draw(ring)
    rd.ellipse((cx-535, cy-155, cx+535, cy+155), outline=(251,191,36,255), width=65)
    rd.ellipse((cx-445, cy-90, cx+445, cy+90), outline=(255,226,145,255), width=15)

    back = ring.copy()
    bd = ImageDraw.Draw(back)
    bd.rectangle((0, cy, S, S), fill=(0,0,0,0))
    front = ring.copy()
    fd = ImageDraw.Draw(front)
    fd.rectangle((0, 0, S, cy-1), fill=(0,0,0,0))
    back = back.rotate(-angle, resample=Image.Resampling.BICUBIC, center=(cx,cy))
    front = front.rotate(-angle, resample=Image.Resampling.BICUBIC, center=(cx,cy))
    art.alpha_composite(back)

    planet = Image.new("RGBA", (S,S), (0,0,0,0))
    pp = planet.load()
    for y in range(cy-R, cy+R+1):
        for x in range(cx-R, cx+R+1):
            nx, ny = (x-cx)/R, (y-cy)/R
            q = nx*nx+ny*ny
            if q <= 1:
                nz = math.sqrt(1-q)
                light = max(0, min(1, .25 + .75*(-.45*nx-.5*ny+.74*nz)))
                band = .035*math.sin(ny*17 + nx*3)
                light = max(0,min(1,light+band))
                c0 = (12, 75, 145)
                c1 = (56, 189, 248)
                c2 = (190, 246, 255)
                if light < .65:
                    t=light/.65
                    c=[int(c0[k]+(c1[k]-c0[k])*t) for k in range(3)]
                else:
                    t=(light-.65)/.35
                    c=[int(c1[k]+(c2[k]-c1[k])*t) for k in range(3)]
                pp[x,y]=(*c,255)
    art.alpha_composite(planet)
    art.alpha_composite(front)
    d = ImageDraw.Draw(art)
    star(1130, 245, 105, (251,191,36,255))
    star(365, 235, 48, (125,211,252,255))
    star(768, 1170, 48, (251,191,36,255))

    scale = .70 if maskable else .91
    size = int(S*scale)
    art = art.resize((size,size), Image.Resampling.LANCZOS)
    img.alpha_composite(art, ((S-size)//2, (S-size)//2 - (0 if maskable else 8)))
    return img.convert("RGB")

if __name__ == "__main__":
    normal = make(False)
    for name, size in [("apple-touch-icon.png",180),("icon-192.png",192),("icon-512.png",512),("favicon-32.png",32)]:
        normal.resize((size,size),Image.Resampling.LANCZOS).save(os.path.join(OUT,name),optimize=True)
    make(True).resize((512,512),Image.Resampling.LANCZOS).save(os.path.join(OUT,"icon-maskable-512.png"),optimize=True)
