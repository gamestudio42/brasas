from PIL import Image, ImageDraw, ImageFont
import math, random
W,H=480,270
im=Image.new("RGB",(W,H)); d=ImageDraw.Draw(im); d.fontmode="1"
F=lambda s,b=True: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if b else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", s)
f7,f8,f10,f12=F(7),F(8),F(10),F(12)
# paleta curta
INK=(30,24,20); PAPER=(240,226,190); PAPER2=(214,196,150); RED=(176,58,40); YEL=(255,210,63)
OLIVE=(78,84,54); OLIVE2=(104,110,70); DARK=(40,42,32); CREAM=(232,224,200); GREEN=(120,176,60); GREEN2=(92,146,44)
SKY1=(92,140,196); SKY2=(150,184,212); SKY3=(206,218,214); EARTH=(176,96,58); SOY=(132,180,62); SOY2=(110,160,48); WATER=(80,140,190)
# --- cena de fundo (faixas, estilo pixelado) ---
hz=128
bands=[SKY1,(110,154,202),(128,168,208),SKY2,(178,200,214),SKY3]
for i,c in enumerate(bands):
    y0=int(i*hz/len(bands)); d.rectangle([0,y0,W,int((i+1)*hz/len(bands))],fill=c)
# serra e chapada
d.polygon([(0,hz),(40,hz-10),(90,hz-6),(140,hz-14),(200,hz-8),(260,hz-16),(330,hz-9),(400,hz-15),(480,hz-7),(480,hz),(0,hz)],fill=(140,150,150))
d.rectangle([0,hz,W,H],fill=(186,170,110))
# lavoura em perspectiva (faixas)
for k in range(0,40):
    y=hz+int((k/40)**1.7*(H-hz)); y2=hz+int(((k+1)/40)**1.7*(H-hz))
    d.rectangle([0,y,W,y2],fill=SOY if k%2 else SOY2)
# talhão: bordas
d.polygon([(0,hz+4),(150,hz+3),(0,hz+30)],fill=(170,150,100))
d.polygon([(480,hz+2),(330,hz+3),(480,hz+40)],fill=(150,135,92))
# mata no horizonte
for x in range(0,W,6):
    h=random.Random(x).randint(2,5); d.rectangle([x,hz-h,x+5,hz],fill=(62,88,44))
# faixa pulverizada (névoa) atrás/abaixo
d.polygon([(205,190),(275,190),(300,270),(180,270)],fill=(196,214,170))
for i in range(80):
    r=random.Random(i); x=r.randint(185,295); y=r.randint(185,268); d.point((x,y),fill=(220,232,206))
# avião visto de trás
cx,cy=240,170
d.rectangle([cx-62,cy-2,cx+62,cy+2],fill=YEL); d.rectangle([cx-62,cy+3,cx+62,cy+3],fill=(180,140,30))
d.rectangle([cx-8,cy-10,cx+8,cy+8],fill=CREAM); d.rectangle([cx-5,cy-9,cx+5,cy-4],fill=(70,90,110))
d.rectangle([cx-20,cy-14,cx+20,cy-12],fill=YEL); d.rectangle([cx-1,cy-26,cx+1,cy-12],fill=CREAM)
d.rectangle([cx-56,cy+4,cx+56,cy+4],fill=DARK)  # barra
for x in range(cx-56,cx+57,8): d.point((x,cy+5),fill=DARK)
# fumaça saindo
for i in range(140):
    r=random.Random(1000+i); x=cx+r.randint(-60,60); y=cy+6+r.randint(0,18); d.point((x,y),fill=(232,238,222))
# mira e cruz do nariz (ficam em HTML nítido)
d.ellipse([cx-7,cy-50,cx+7,cy-36],outline=YEL); d.point((cx,cy-43),fill=YEL)
d.line([cx-4,cy-30,cx+4,cy-30],fill=(255,255,255)); d.line([cx,cy-34,cx,cy-26],fill=(255,255,255))

def panel(x0,y0,x1,y1,fill,edge=INK,hi=None):
    d.rectangle([x0,y0,x1,y1],fill=fill,outline=edge)
    if hi: d.line([x0+1,y0+1,x1-1,y0+1],fill=hi); d.line([x0+1,y0+1,x0+1,y1-1],fill=hi)
def txt(x,y,s,f=f8,c=INK,anchor="la"): d.text((x,y),s,font=f,fill=c,anchor=anchor)

# --- ORDEM DE SERVIÇO (canto sup. esquerdo) ---
x0,y0=6,6; x1,y1=150,110
d.rectangle([x0+2,y0+2,x1+2,y1+2],fill=(0,0,0))
panel(x0,y0,x1,y1,PAPER,hi=(252,244,220))
d.rectangle([x0+56,y0-3,x0+88,y0+3],fill=(150,150,150),outline=INK)  # prendedor da prancheta
txt(x0+5,y0+6,"ORDEM DE SERVIÇO 01",f8)
txt(x0+5,y0+16,"FAZ. KAMINSKI · T1",f8,RED)
txt(x0+5,y0+26,"soja · calda · 15 m",f7,(90,70,50))
# carimbo
d.ellipse([x1-34,y0+14,x1-6,y0+42],outline=RED); txt(x1-20,y0+24,"COOP",f7,RED,"mm"); txt(x1-20,y0+32,"86",f7,RED,"mm")
# croqui do talhão com passadas
cx0,cy0,cx1,cy1=x0+5,y0+44,x0+70,y0+97
d.rectangle([cx0,cy0,cx1,cy1],fill=(250,240,210),outline=INK)
for i,on in enumerate([1,1,1,2,1,0,0,0]):
    xx=cx0+2+i*8
    if on: d.rectangle([xx,cy0+2,xx+6,cy1-2],fill=GREEN if on==1 else (200,150,40))
d.rectangle([cx0+2+5*8,cy0+2,cx0+2+5*8+6,cy1-2],outline=RED)  # próxima faixa
txt(cx0+2+5*8+3,cy1+1,"",f7)
d.line([cx0+2+5*8+3,cy0-3,cx0+2+5*8+3,cy0+1],fill=RED)  # bandeirinha
d.polygon([(cx0+2+5*8+3,cy0-6),(cx0+2+5*8+9,cy0-4),(cx0+2+5*8+3,cy0-2)],fill=RED)
# barras
bx=x0+76
txt(bx,y0+46,"COBERTURA",f7)
d.rectangle([bx,y0+55,bx+64,y0+61],fill=(250,240,210),outline=INK); d.rectangle([bx+1,y0+56,bx+1+int(62*0.58),y0+60],fill=GREEN)
d.line([bx+1+int(62*0.9),y0+53,bx+1+int(62*0.9),y0+63],fill=RED)
txt(bx+64,y0+46,"58%",f7,INK,"ra")
txt(bx,y0+66,"SOBREPOSIÇÃO",f7); txt(bx+64,y0+74,"6%",f7,(200,150,40),"ra")
d.rectangle([bx,y0+75,bx+30,y0+79],fill=(250,240,210),outline=INK); d.rectangle([bx+1,y0+76,bx+4,y0+78],fill=(200,150,40))
txt(bx,y0+84,"DERIVA FORA",f7); txt(bx+64,y0+92,"1%",f7,RED,"ra")
d.rectangle([bx,y0+93,bx+30,y0+97],fill=(250,240,210),outline=INK); d.rectangle([bx+1,y0+94,bx+2,y0+96],fill=RED)

# --- VENTO / BIRUTA (canto sup. direito) ---
vx0,vy0,vx1,vy1=W-88,6,W-6,54
d.rectangle([vx0+2,vy0+2,vx1+2,vy1+2],fill=(0,0,0)); panel(vx0,vy0,vx1,vy1,PAPER,hi=(252,244,220))
d.line([vx0+8,vy0+8,vx0+8,vy1-5],fill=INK)
for i,c in enumerate([RED,CREAM,RED,CREAM]):
    d.polygon([(vx0+9+i*7,vy0+8+i),(vx0+16+i*7,vy0+9+i),(vx0+16+i*7,vy0+15-i),(vx0+9+i*7,vy0+16-i)],fill=c,outline=INK)
txt(vx0+44,vy0+8,"VENTO",f7); txt(vx0+44,vy0+18,"NE 9",f8,RED); txt(vx0+44,vy0+28,"km/h",f7)
txt(vx0+6,vy1-10,"bom p/ voar",f7,GREEN2)
# bússola em fita (topo centro)
tx0,tx1=180,300
d.rectangle([tx0,4,tx1,16],fill=DARK,outline=INK)
for i,lab in enumerate(["O","NO","N","NE","L"]):
    xx=tx0+12+i*24; txt(xx,10,lab,f7,CREAM,"mm")
    d.line([xx+12,13,xx+12,15],fill=CREAM)
d.polygon([(240,17),(236,22),(244,22)],fill=YEL)
txt(240,26,"012°",f7,(255,255,255),"mm")

# --- PAINEL DO IPANEMA (base) ---
py=H-62
d.rectangle([0,py,W,H],fill=OLIVE,outline=INK); d.line([0,py+1,W,py+1],fill=OLIVE2)
for x in [4,W-6]:
    for y in [py+4,H-6]: d.rectangle([x,y,x+2,y+2],fill=(150,150,140))
def dial(cx,cy,r,frac,label,val,warn=None,start=-220,end=40):
    d.ellipse([cx-r-2,cy-r-2,cx+r+2,cy+r+2],fill=INK)
    d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(20,22,18),outline=(150,150,140))
    for k in range(9):
        a=math.radians(start+(end-start)*k/8); x=cx+math.cos(a)*(r-2); y=cy+math.sin(a)*(r-2)
        d.point((round(x),round(y)),fill=CREAM)
    if warn:
        for k in range(20):
            a=math.radians(start+(end-start)*(warn[0]+(warn[1]-warn[0])*k/19)); d.point((round(cx+math.cos(a)*(r-4)),round(cy+math.sin(a)*(r-4))),fill=warn[2])
    a=math.radians(start+(end-start)*frac); d.line([cx,cy,cx+math.cos(a)*(r-5),cy+math.sin(a)*(r-5)],fill=YEL,width=1)
    d.point((cx,cy),fill=CREAM)
    txt(cx,cy+7,val,f7,CREAM,"mm"); txt(cx,cy+r+6,label,f7,CREAM,"mm")
dial(36,py+26,19,0.55,"VELOC.","196",warn=(0.0,0.18,RED))
dial(86,py+26,19,0.25,"ALTÍM.","24 m",warn=(0.0,0.06,RED))
# horizonte artificial
hx,hy,hr=136,py+26,19
d.ellipse([hx-hr-2,hy-hr-2,hx+hr+2,hy+hr+2],fill=INK)
mask=Image.new("L",(W,H),0); ImageDraw.Draw(mask).ellipse([hx-hr,hy-hr,hx+hr,hy+hr],fill=255)
ai=Image.new("RGB",(W,H),(96,150,204)); ad=ImageDraw.Draw(ai)
ang=math.radians(-12); 
ad.polygon([(hx-40*math.cos(ang),hy+3-40*math.sin(ang)),(hx+40*math.cos(ang),hy+3+40*math.sin(ang)),(hx+40,hy+60),(hx-40,hy+60)],fill=EARTH)
im.paste(ai,(0,0),mask); d=ImageDraw.Draw(im); d.fontmode="1"
d.line([hx-10,hy,hx-3,hy],fill=YEL); d.line([hx+3,hy,hx+10,hy],fill=YEL); d.point((hx,hy),fill=YEL)
txt(hx,hy+hr+6,"ATITUDE",f7,CREAM,"mm")
# combustível e hopper (barras verticais)
def vbar(x,label,frac,col,val):
    d.rectangle([x,py+8,x+12,py+44],fill=(20,22,18),outline=INK)
    h=int(34*frac); d.rectangle([x+2,py+43-h,x+10,py+43],fill=col)
    for k in range(5): d.point((x+1,py+10+k*8),fill=CREAM)
    txt(x+6,py+50,label,f7,CREAM,"mm"); txt(x+6,py+4,val,f7,CREAM,"mm")
vbar(176,"COMB.",0.7,(220,170,60),"70")
vbar(206,"CALDA",0.42,(140,200,120),"230")
# alavanca de pulverização
lx=246
d.rectangle([lx,py+10,lx+30,py+44],fill=DARK,outline=INK)
d.rectangle([lx+13,py+14,lx+17,py+40],fill=(20,22,18))
d.rectangle([lx+9,py+14,lx+21,py+19],fill=RED,outline=INK)  # manete em cima = aplicando
d.ellipse([lx+24,py+12,lx+28,py+16],fill=(120,255,90))
txt(lx+15,py+50,"BARRA",f7,CREAM,"mm"); txt(lx+15,py+4,"ESPAÇO",f7,CREAM,"mm")
# rádio AM da Dona Rosália
rx0=292
d.rectangle([rx0,py+8,W-8,py+52],fill=(46,40,30),outline=INK)
d.rectangle([rx0+4,py+12,W-12,py+24],fill=(150,180,90),outline=INK)
txt(rx0+7,py+14,"RÁDIO AM 820",f7,INK)
txt(rx0+6,py+29,"Dona Rosália: vento",f7,CREAM)
txt(rx0+6,py+38,"firma depois das 10h.",f7,CREAM)
for k in range(10): d.point((W-20-k*3,py+47),fill=(120,110,90))
# dica do debug
txt(4,py-9,"H: debug",f7,(255,255,255))
im.save("/tmp/hud/hud-small.png")
big=im.resize((W*4,H*4),Image.NEAREST); big.save("/tmp/hud/hud-proposta.png")
