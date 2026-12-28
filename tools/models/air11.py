"""Build the About page's 11-inch Air. Run python3 tools/models/air11.py then tools/pages/build.py.
Millimetres, y up, +z toward the user. Envelope and display from
https://support.apple.com/en-ca/112439 . Other dimensions are visual estimates.
No source mesh or external textures required.
"""
import io
import math
from PIL import Image, ImageDraw, ImageFont
from build import Bag, Writer, OUT

w = Writer({"title": "11-inch Air, mid 2011 (A1370) · illustrative reconstruction"})
w.j["asset"]["generator"] = "yusofjalal.com tools/models/air11.py"
groups = {}
materials = {}


def material(name, shade, metal=0, rough=.45, texture=None):
    surface = dict(baseColorFactor=[shade, shade, shade, 1], metallicFactor=metal, roughnessFactor=rough)
    if texture:
        surface["baseColorTexture"] = {"index": 0}
    materials[name] = len(w.j["materials"])
    w.j["materials"].append(dict(name=name, pbrMetallicRoughness=surface))


material("Aluminium", .66, .89, .34)
material("TrackpadGlass", .56, .7, .46)
material("KeyCap", .012, .05, .52)
material("Rubber", .006)
material("Bright", .8, .72, .26)
material("Bezel", .57, .58, .49)
material("Lens", .021, .4, .14)
material("ScreenMat", .04)
material("Ink", 1, texture=True)


def bag(part, mat):
    key = part, mat
    if key not in groups:
        groups[key] = Bag([0] if mat in ("ScreenMat", "Ink") else [])
    return groups[key]


def point(b, pos, norm, uv=None):
    b.p.extend(a/1000 for a in pos)
    length = math.hypot(*norm)
    b.n.extend(a/length for a in norm)
    if uv is not None:
        b.uv[0].extend(uv)


def deck(z):
    return 11.5 - .035*(z+96)


def shell(part, mat, x, z, width, depth, radius, profile, steps=6, slope=0):
    # Each ring gives the inset, elevation, and normal elevation angle.
    b = bag(part, mat)
    count = 4*(steps+1)
    for k, (inset, y, angle) in enumerate(profile):
        base = len(b.p)//3
        tilt = math.radians(angle)
        for q, (sx, sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
            for i in range(steps+1):
                a = (q+i/steps)*math.pi/2
                dx, dz = math.cos(a), math.sin(a)
                u = x + sx*(width/2-radius) + dx*(radius-inset)
                v = z + sz*(depth/2-radius) + dz*(radius-inset)
                h = y(v) if callable(y) else y
                point(b, (u,h,v), (dx*math.cos(tilt),math.sin(tilt),dz*math.cos(tilt)+slope*math.sin(tilt)))
        if k:
            for i in range(count):
                a, c = base+i, base+(i+1)%count
                b.i.extend((a-count,a,c,c,c-count,a-count))
        if k in (0,len(profile)-1):
            for i in range(1,count-1):
                tri = (base,base+i,base+i+1)
                b.i.extend(tri if k == 0 and len(profile)>1 else reversed(tri))


def tile(part, mat, x, z, width, depth, radius, y, steps=4):
    shell(part, mat,x,z,width,depth,radius,[(0,y,90)],steps)


def panel(part, mat, x, z, width, depth, y, uv=(0,0,1,1)):
    b = bag(part,mat)
    j = len(b.p)//3
    for u,v in ((0,0),(0,1),(1,1),(1,0)):
        zz = z+(v-.5)*depth
        point(b,(x+(u-.5)*width,y(zz) if callable(y) else y,zz),(0,1,0),(uv[2*u],uv[2*v+1]))
    b.i.extend((j,j+1,j+2,j,j+2,j+3))


# Curved underside tucked up towards the front edge. Low black feet and hinge.
B,L = 'Base','Lid'
def underside(z):
    return 1.05 + 1.75*max(0,(z+28)/124)**2


shell(B,'Aluminium',0,0,300,192,12,[
    (10,underside,-90),(7,lambda z:underside(z)+.19,-77),
    (3,lambda z:underside(z)+(deck(z)-underside(z))*.24,-55),
    (.8,lambda z:underside(z)+(deck(z)-underside(z))*.53,-28),
    (0,lambda z:deck(z)-.52,0),(.12,lambda z:deck(z)-.18,42),(.45,deck,90)],10,.035)
for x in (-131,131):
    for z in (-78,77):
        shell(B,'Rubber',x,z,12,12,6,[(1,0,-90),(0,.8,-10),(0,underside(z)+.45,45)])
shell(B,'Rubber',0,-91,211,9,4,[(1,5,-90),(0,9,0),(.5,12.4,90)])
tile(B,'Rubber',0,94.9,47,2,1,lambda z:deck(z)+.07)
tile(B,'Rubber',0,58,106,63,4,lambda z:deck(z)+.08)
tile(B,'TrackpadGlass',0,58,104.7,61.7,3.6,lambda z:deck(z)+.14)
# Port inserts on the left and right cheeks: power, USB, audio and Thunderbolt.
for side, z, length, height in [(-1,-76,14,4),(-1,-53,13,4.3),(-1,-35,3.8,3.8),(1,-76,8,4),(1,-57,13,4.3)]:
    for mat, pad in [('Bright',.44),('Rubber',0)]:
        b=bag(B,mat)
        start=len(b.p)//3
        for j in range(4):
            u,v=((1,1),(1,-1),(-1,-1),(-1,1))[j]
            point(b,(side*(149.82-pad*.35),7.7+u*(height/2+pad),z+v*(length/2+pad)),(side,0,0))
        ids=[start+i for i in [0,1,2,0,2,3]]
        b.i.extend(ids if side<0 else reversed(ids))

# Individually bevelled keys, shallow function row and half-height arrows.
atlas=Image.new('RGBA',(2048,1024))
draw=ImageDraw.Draw(atlas)
def legend(text,x,z,width,height,top,size,bezel=False):
    sx, sy = 1024+round(x*6), 900 if bezel else 551+round(z*6)
    a, b = round(width*3), round(height*3)
    draw.text((sx,sy),text,font=ImageFont.load_default(size=size),anchor='mm',fill='#292d34' if bezel else 'white',stroke_width=1)
    panel(L if bezel else B,'Ink',x,z,2*a/6,2*b/6,top,((sx-a)/2048,(sy-b)/1024,(sx+a)/2048,(sy+b)/1024))


def key(x,z,width,height,text):
    tile(B,'Rubber',x,z,width+1.2,height+1.2,2.1,lambda v:deck(v)+.07,2)
    shell(B,'KeyCap',x,z,width,height,1.8,[(0,deck,0),(.2,lambda v:deck(v)+.7,16),
          (.62,lambda v:deck(v)+1.02,90)],2,.035)
    if text:
        legend(text,x,z,width-1.6,height-1.6,lambda v:deck(v)+1.10,15 if len(text)>1 else 24)


rows = [
    ['esc']+['F'+str(i) for i in range(1,13)]+['power'],
    list("`1234567890-=")+['delete'],
    ['tab']+list('QWERTYUIOP[]')+['\\'],
    ['caps']+list("ASDFGHJKL;'")+['return'],
    ['shift']+list('ZXCVBNM,./')+['shift'],
    ['fn','ctrl','alt','cmd','','cmd','alt','<','arrows','>']]
widths=[[1]*14,[1]*13+[1.5],[1.5]+[1]*13,[1.78]+[1]*11+[1.72],
        [2.22]+[1]*10+[2.28],[1,1,1,1.25,5.0,1.25,1,1,1,1]]
for row,(names,units) in enumerate(zip(rows,widths)):
    left=-138
    z=[-78,-63,-44,-25,-6,13][row]
    for name,unit in zip(names,units):
        pitch=276*unit/sum(units)
        x=left+pitch/2
        if name=='arrows':
            for dz,sign in [(-4.45,'^'),(4.45,'v')]:
                key(x,z+dz,pitch-3,6.9,sign)
        else:
            key(x,z,pitch-3,9 if row==0 else 16,name)
        left+=pitch

# The hinge is the origin of the lid. Silver surround, inset black gasket and webcam.
shell(L,'Aluminium',0,-94,300,188,12,[(8,-2.3,-90),(4,-2.05,-75),(1,-1.22,-49),
      (0,.3,0),(.15,1.6,28),(.65,2,90)],10)
tile(L,'Rubber',0,-94,298,186,11,2.06,10)
tile(L,'Bezel',0,-94,296,184,10,2.12,10)
tile(L,'Rubber',0,-95,259,146.5,1.5,2.20)
panel(L,'ScreenMat',0,-95,257,144.5,2.28)
tile(L,'Rubber',0,-177,3.7,3.7,1.85,2.24,8)
tile(L,'Lens',0,-177,2,2,1,2.30)
tile(L,'Bright',-.4,-177.4,.53,.53,.265,2.36)
legend('MacBook Air',0,-11,40,7,2.32,22,bezel=True)
buf=io.BytesIO()
atlas.save(buf,format='PNG',optimize=True)
w.j['images']=[dict(bufferView=w.view(buf.getvalue()),mimeType='image/png')]
w.j['textures']=[dict(source=0)]
w.j['materials'][materials['Ink']].update(alphaMode='BLEND')
base,lid=[],[]
for (part,mat),data in groups.items():
    (base if part==B else lid).append(w.mesh(part+'.'+mat,data,materials[mat]))
a=math.radians(56)
base.append(len(w.j['nodes']))
w.j['nodes'].append(dict(name='LidRoot',translation=[0,.011,-.092],rotation=[math.sin(a),0,0,math.cos(a)],children=lid))
w.j['scenes'][0]['nodes']=base
w.save(OUT/'air11.glb')
