# Mapa do MVP: 4x4 km, norte para cima. 1 px = 4 m. x=leste (km), n=norte (km)
S=250  # px por km
O=2.0
def P(x,n): return ((x+O)*S+40, (O-n)*S+40)
def pts(lst): return " ".join(f"{P(x,n)[0]:.0f},{P(x,n)[1]:.0f}" for x,n in lst)
def rect(x0,n0,x1,n1,fill,stroke="none",sw=0,extra=""):
    a=P(x0,n1); b=P(x1,n0)
    return f'<rect x="{a[0]:.0f}" y="{a[1]:.0f}" width="{b[0]-a[0]:.0f}" height="{b[1]-a[1]:.0f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'
def poly(lst,fill,stroke="none",sw=0,extra=""):
    return f'<polygon points="{pts(lst)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'
def line(lst,stroke,sw,extra=""):
    return f'<polyline points="{pts(lst)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def text(x,n,t,size=15,fill="#1e1a16",anchor="middle",weight="700",halo="#f6efe0"):
    a=P(x,n)
    return f'<text x="{a[0]:.0f}" y="{a[1]:.0f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="DejaVu Sans, Arial" paint-order="stroke" stroke="{halo}" stroke-width="4">{t}</text>'
def badge(x,n,num,col="#c0392b"):
    a=P(x,n)
    return f'<circle cx="{a[0]:.0f}" cy="{a[1]:.0f}" r="15" fill="{col}" stroke="#fff" stroke-width="3"/><text x="{a[0]:.0f}" y="{a[1]+6:.0f}" font-size="17" font-weight="800" fill="#fff" text-anchor="middle" font-family="DejaVu Sans, Arial">{num}</text>'

g=[]
W=1000+80+380; H=1000+80
g.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">')
g.append('<defs><pattern id="cer" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#b9b27a"/><circle cx="5" cy="5" r="2.2" fill="#6f7a3d"/><circle cx="13" cy="14" r="1.6" fill="#7d8546"/></pattern>'
 '<pattern id="mata" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#4f6b33"/><circle cx="4" cy="4" r="3.4" fill="#3d5627"/><circle cx="10" cy="10" r="3" fill="#5d7a3a"/></pattern>'
 '<pattern id="soja" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#8fbf3f"/><rect width="8" height="3" fill="#7aad2e"/></pattern>'
 '<pattern id="sojaV" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#8fbf3f"/><rect width="3" height="8" fill="#7aad2e"/></pattern>'
 '<pattern id="arroz" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#7fb7a8"/><rect width="14" height="2" fill="#a7c96a"/><rect y="7" width="14" height="2" fill="#a7c96a"/></pattern>'
 '<pattern id="pasto" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#c9c06a"/><circle cx="8" cy="8" r="1.2" fill="#a59c4a"/></pattern>'
 '<pattern id="morro" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="none"/><path d="M0 10 L10 0" stroke="#8b6b4a" stroke-width="1" opacity=".35"/></pattern>'
 '</defs>')
g.append(f'<rect width="{W}" height="{H}" fill="#f6efe0"/>')
# fundo: vale de terra/campo
g.append(rect(-2,-2,2,2,"#cdb98a"))
# cerrado nativo base em áreas abertas
g.append(rect(-2,-2,2,2,"url(#cer)",extra='opacity=".55"'))
# chapada (norte)
esc=[(-2,1.18),(-1.5,1.12),(-1.05,1.22),(-0.9,1.15),(-0.7,1.08),(-0.2,1.2),(0.3,1.1),(0.8,1.22),(1.3,1.15),(2,1.25),(2,2),(-2,2)]
g.append(poly(esc,"#d9c48e"))
g.append(line(esc[:10],"#8b4a2b",7,'stroke-dasharray="2 5"'))
g.append(line(esc[:10],"#a8562f",3))
# morros SE e SO
for cx,cn,r in [(1.45,-1.55,0.38),(1.0,-1.8,0.25),(1.8,-1.0,0.22),(-1.75,-1.65,0.3),(-1.8,0.6,0.22)]:
    a=P(cx,cn); g.append(f'<ellipse cx="{a[0]:.0f}" cy="{a[1]:.0f}" rx="{r*S:.0f}" ry="{r*S*0.75:.0f}" fill="#bfa173" stroke="#8b6b4a" stroke-width="2" opacity=".9"/><ellipse cx="{a[0]:.0f}" cy="{a[1]:.0f}" rx="{r*S*0.55:.0f}" ry="{r*S*0.4:.0f}" fill="none" stroke="#8b6b4a" stroke-width="1.5" opacity=".6"/>')
# pasto / retiro (fazenda 3) sobre os morros SE
g.append(poly([(0.75,-1.2),(1.95,-1.15),(1.95,-1.95),(0.7,-1.95),(0.6,-1.5)],"url(#pasto)","#6b5a2e",2.5))
# rio
river=[(-0.9,2.0),(-0.95,1.6),(-0.88,1.18),(-1.0,0.85),(-1.18,0.5),(-1.1,0.1),(-1.28,-0.35),(-1.22,-0.8),(-1.32,-1.05),(-1.48,-1.45),(-1.5,-2.0)]
# mata ciliar
g.append(line(river,"url(#mata)",62))
g.append(line(river,"#3f7fb0",14))
g.append(line(river,"#6fb0d8",6))
# cachoeira na escarpa
a=P(-0.89,1.16); g.append(f'<rect x="{a[0]-9:.0f}" y="{a[1]-8:.0f}" width="18" height="16" fill="#e8f4fb" stroke="#3f7fb0" stroke-width="2"/>')
# capões
for c in [[(0.15,0.25),(0.55,0.3),(0.6,0.6),(0.25,0.65),(0.1,0.45)],[(1.3,0.3),(1.7,0.4),(1.65,0.75),(1.35,0.7)],[(-1.95,-0.6),(-1.6,-0.5),(-1.55,-0.1),(-1.95,0.0)]]:
    g.append(poly(c,"url(#mata)"))
# várzea do arroz (fazenda 4) leste do rio, com faixa de proteção
g.append(poly([(-0.95,0.05),(-0.45,0.05),(-0.45,0.75),(-0.85,0.8),(-0.95,0.5)],"url(#arroz)","#2f6b62",2.5))
for k in range(1,4):
    n=0.05+k*0.18; g.append(line([(-0.95,n),(-0.45,n)],"#5b8a3a",2))
# Kaminski (fazenda 1-2)
g.append(rect(0.0,-0.9,0.6,-0.55,"url(#soja)","#4d6b1d",2.5))   # T1
g.append(rect(0.0,-0.5,0.6,-0.15,"url(#soja)","#4d6b1d",2.5))   # T2
g.append(poly([(0.66,-0.9),(1.25,-0.9),(1.25,-0.15),(0.85,-0.15),(0.66,-0.35)],"url(#sojaV)","#4d6b1d",2.5))  # T3 curvas
for k in range(5):
    n=-0.85+k*0.15; g.append(line([(0.68,n),(0.9,n+0.05),(1.05,n-0.02),(1.24,n+0.04)],"#5f8a24",2,'opacity=".9"'))
# Chapadão (fazenda 5): faixas longas
for i,(n0,n1) in enumerate([(1.38,1.55),(1.6,1.77),(1.82,1.97)]):
    g.append(rect(-0.55,n0,1.75,n1,"url(#soja)","#4d6b1d",2.5))
# estrada de terra
road=[(-2.0,-1.0),(-1.32,-1.02),(-0.7,-1.0),(-0.1,-1.0),(0.6,-1.02),(1.3,-1.05),(2.0,-1.0)]
road2=[(-0.4,-1.0),(-0.3,-0.4),(-0.2,0.1),(0.0,0.7),(0.25,1.0),(0.45,1.15),(0.4,1.3),(0.0,1.32),(-0.6,1.3)]
road3=[(-0.25,0.0),(-0.45,0.35)]
for r in (road,road2,road3):
    g.append(line(r,"#8b3a1e",9)); g.append(line(r,"#c86a3a",5))
# ponte
a=P(-1.3,-1.03); g.append(f'<rect x="{a[0]-14:.0f}" y="{a[1]-7:.0f}" width="28" height="14" fill="#6b4a2b" stroke="#2b1d10" stroke-width="2"/>')
# linha de transmissão (obstáculo)
pl=[(-0.6,-0.95),(0.65,-0.97),(1.35,-1.0),(2.0,-0.95)]
g.append(line(pl,"#222",2,'stroke-dasharray="10 6"'))
for x,n in pl:
    a=P(x,n); g.append(f'<rect x="{a[0]-4:.0f}" y="{a[1]-4:.0f}" width="8" height="8" fill="#222"/>')
# cidade
g.append(poly([(-1.2,-1.25),(-0.45,-1.25),(-0.45,-0.75),(-1.15,-0.72)],"#e0cfa8","#8b6b4a",2))
for x in [-1.1,-0.95,-0.8,-0.65]:
    for n in [-1.2,-1.08,-0.9,-0.8]:
        if (x,n)!=(-0.8,-0.9) and (x,n)!=(-0.95,-0.9):
            a=P(x,n); g.append(f'<rect x="{a[0]:.0f}" y="{a[1]:.0f}" width="22" height="16" fill="#b5553a" stroke="#5a2a1a" stroke-width="1.5"/>')
a=P(-0.88,-0.92); g.append(f'<rect x="{a[0]:.0f}" y="{a[1]:.0f}" width="34" height="30" fill="#9fbf6a" stroke="#4d6b1d" stroke-width="1.5"/>')  # praça
a=P(-0.82,-0.94); g.append(f'<rect x="{a[0]:.0f}" y="{a[1]:.0f}" width="12" height="20" fill="#fff" stroke="#333" stroke-width="1.5"/>')  # igreja
# cooperativa + silos (obstáculo)
for k in range(3):
    a=P(-0.55+k*0.035,-0.82); g.append(f'<circle cx="{a[0]:.0f}" cy="{a[1]:.0f}" r="7" fill="#c9ccd0" stroke="#444" stroke-width="2"/>')
# antena da rádio AM (obstáculo)
a=P(-1.05,-0.78); g.append(f'<path d="M{a[0]:.0f} {a[1]-14:.0f} L{a[0]-7:.0f} {a[1]+8:.0f} L{a[0]+7:.0f} {a[1]+8:.0f} Z" fill="none" stroke="#c0392b" stroke-width="2.5"/>')
# Aero Brasa: pista + hangar
g.append(rect(-0.45,-1.43,0.2,-1.37,"#a8562f","#5a2a1a",2))
g.append(line([(-0.42,-1.4),(0.17,-1.4)],"#f0e0c0",1.5,'stroke-dasharray="8 8"'))
g.append(rect(-0.55,-1.47,-0.47,-1.38,"#d6c39a","#3a2a1a",2))
# pista de apoio no Chapadão
g.append(rect(-0.95,1.62,-0.6,1.67,"#a8562f","#5a2a1a",2))
# sedes
for x,n in [(1.0,-1.07),(-0.75,0.55),(1.2,-1.3),(1.85,1.45)]:
    a=P(x,n); g.append(f'<rect x="{a[0]-7:.0f}" y="{a[1]-6:.0f}" width="14" height="12" fill="#f1e3c4" stroke="#5a2a1a" stroke-width="2"/>')
# moldura área jogável
a=P(-2,2); b=P(2,-2)
g.append(f'<rect x="{a[0]}" y="{a[1]}" width="{b[0]-a[0]}" height="{b[1]-a[1]}" fill="none" stroke="#2b1d10" stroke-width="3"/>')
# serra no horizonte (fora)
g.append(f'<text x="{(a[0]+b[0])/2:.0f}" y="{b[1]+28:.0f}" font-size="14" fill="#6b4a2b" text-anchor="middle" font-family="DejaVu Sans, Arial" font-weight="700">▲▲ serra no horizonte (sul e leste, fora da área de voo) ▲▲</text>')
# rótulos
g+= [text(0.6,1.03,"ESCARPA DA CHAPADA (~105 m)",13,"#7a3a1e"),
          text(0.6,1.5,"FAZ. CHAPADÃO · soja em faixas de 2,3 km",14),
     text(-0.78,1.73,"pista de apoio",12,"#5a2a1a","middle","600"),
     text(-0.6,1.2,"cachoeira",12,"#1f4f74","start","600"),
     text(-0.83,-1.32,"SANTA BRASA DO CHAPADÃO",13),
     text(-0.12,-1.52,"AERO BRASA · campo de pouso",12,"#5a2a1a"),
     text(0.3,-0.72,"T1",16),text(0.3,-0.33,"T2",16),text(0.98,-0.55,"T3 curvas de nível",13),
     text(0.62,-0.06,"FAZ. KAMINSKI · soja",14),
     text(-0.7,0.9,"VÁRZEA BEIRA-RIO · arroz",13),
     text(1.35,-1.62,"RETIRO SÃO BENTO · pasto nos morros",12),
     text(0.62,-1.13,"linha de força",11,"#222","middle","600"),
     text(-0.5,-0.7,"silos",11,"#333","middle","600"),
     text(-1.1,-0.65,"rádio AM",11,"#c0392b","middle","600"),
     text(0.35,0.47,"capão",11,"#e8f0dc","middle","600",'#2b3d1a'),
     text(-1.55,0.15,"rio + mata ciliar",12,"#1f4f74","middle","600"),
     text(1.2,0.6,"cerrado nativo, veredas",12,"#4a4a20","middle","600")]
for num,(x,n) in enumerate([(0.3,-0.82),(0.3,-0.43),(1.15,-1.82),(-0.7,0.25),(1.5,1.68)],1):
    g.append(badge(x,n,num))
g.append(badge(0.85,-0.3,2))
# rosa dos ventos
a=P(1.82,1.82); g.append(f'<g transform="translate({a[0]:.0f},{a[1]:.0f})"><circle r="26" fill="#f6efe0" stroke="#2b1d10" stroke-width="2"/><path d="M0 -22 L7 4 L0 0 L-7 4 Z" fill="#c0392b"/><text y="-28" font-size="15" font-weight="800" text-anchor="middle" font-family="DejaVu Sans">N</text></g>')
# escala
a=P(-1.9,-1.9); g.append(f'<rect x="{a[0]:.0f}" y="{a[1]-6:.0f}" width="{0.5*S:.0f}" height="6" fill="#2b1d10"/><text x="{a[0]:.0f}" y="{a[1]-12:.0f}" font-size="12" font-family="DejaVu Sans" font-weight="700">500 m</text>')
# legenda
lx=1000+80+10; y=50
def L(s,size=15,weight="700",col="#1e1a16",dy=24):
    global y; g.append(f'<text x="{lx}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{col}" font-family="DejaVu Sans, Arial">{s}</text>'); y+=dy
L("Mapa do MVP · proposta",20,"800",dy=26)
L("Área de voo 4 × 4 km, norte para cima",13,"500",dy=34)
L("Fases (contratos)",16,"800",dy=26)
for s in ["1  Kaminski T1: soja plana, perto da pista",
          "2  Kaminski T2 e T3: curvas de nível, linha de força",
          "3  Retiro São Bento: pasto nos morros",
          "4  Várzea Beira-Rio: arroz junto do rio",
          "    (faixa de proteção do rio e deriva)",
          "5  Chapadão: faixas longas no alto da",
          "    chapada, sobe a escarpa, pista de apoio"]:
    L(s,13,"500",dy=21)
y+=14
L("Obstáculos",16,"800",dy=24)
for s in ["linha de força, silos da cooperativa,","antena da rádio AM, capões e","árvores isoladas nas cabeceiras"]:
    L(s,13,"500",dy=20)
y+=14
L("Legenda",16,"800",dy=10)
items=[("url(#soja)","soja"),("url(#arroz)","arroz irrigado"),("url(#pasto)","pasto"),("url(#mata)","mata e capão"),("url(#cer)","cerrado nativo"),("#d9c48e","alto da chapada"),("#bfa173","morros"),("#a8562f","pista de terra"),("#c86a3a","estrada de terra"),("#6fb0d8","rio")]
for f,s in items:
    y+=8; g.append(f'<rect x="{lx}" y="{y}" width="26" height="16" fill="{f}" stroke="#2b1d10" stroke-width="1"/><text x="{lx+36}" y="{y+13}" font-size="13" font-family="DejaVu Sans" font-weight="500">{s}</text>'); y+=18
g.append('</svg>')
open('/tmp/mapa/mapa.svg','w').write("\n".join(g))
print(W,H)
