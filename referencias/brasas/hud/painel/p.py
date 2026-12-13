from PIL import Image, ImageDraw, ImageFont
W,H=634,76
INK="#1e1814"; OL="#4e5436"; OLD="#363b25"; OLL="#6c7449"; CREAM="#f0e2be"; MAG="#ff00ff"; CY="#00e5ff"
# elementos: (nome, tipo, geom, papel)  tipo c=círculo (cx,cy,r), r=retângulo (x,y,w,h)
E=[
 ("A1 Velocímetro","c",(40,39,29),"buraco"),
 ("A2 Horizonte","c",(106,39,29),"buraco"),
 ("A3 Altímetro","c",(172,39,29),"buraco"),
 ("B1 Manche","r",(209,10,32,50),"buraco"),
 ("B1c Coifa do manche","r",(214,60,23,10),"imagem"),
 ("C1 Tubo COMB.","r",(253,22,12,40),"buraco"),
 ("C2 Tubo CALDA","r",(286,22,12,40),"buraco"),
 ("D1 Trilho da manete","r",(330,16,16,44),"buraco"),
 ("D2 Leitura da manete","r",(312,63,38,10),"buraco"),
 ("E1 Fenda da barra","r",(365,20,9,38),"buraco"),
 ("E2 Lâmpada da barra","c",(378,67,4),"buraco"),
 ("F1 Interruptor luzes","r",(432,14,16,13),"buraco"),
 ("F2 Botão mapa","c",(440,38,5),"buraco"),
 ("F3 Lâmpada elástico","c",(420,65,4),"buraco"),
 ("G1 Visor do rádio","r",(453,21,172,30),"buraco"),
 ("G2 Dial do rádio","r",(454,54,78,8),"buraco"),
 ("G3 Botão TROCA","r",(542,54,36,13),"buraco"),
 ("G4 Botão MUDO","r",(588,54,36,13),"buraco"),
]
# zonas de texto (o código escreve por cima; a imagem deixa liso)
T=[("VELOC./ALTÍM. e números","r",(9,8,195,63)),("rótulos COMB./CALDA","r",(243,10,65,12)),("POT. MÁX MÍN","r",(310,10,20,52)),
   ("rótulos e etiquetas","r",(390,10,60,62)),("título do rádio","r",(453,10,80,10)),("etiquetas T e N","r",(530,54,12,13))]
def base(holes_col=MAG, ring=True):
    im=Image.new("RGB",(W,H),OL); d=ImageDraw.Draw(im)
    d.line([0,0,W,0],fill=INK); d.line([0,1,W,1],fill=OLL); d.rectangle([0,74,W,75],fill=OLD)
    for nm,t,g,role in E:
        if t=="c":
            cx,cy,r=g
            if ring and r>10: d.ellipse([cx-r-2,cy-r-2,cx+r+2,cy+r+2],fill="#5c5a52")
            d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=holes_col if role=="buraco" else "#3a332d")
        else:
            x,y,w,h=g; d.rectangle([x,y,x+w-1,y+h-1],fill=holes_col if role=="buraco" else "#3a332d")
    return im
# 1) gabarito 1x para o gerador (magenta = deixar vazio)
g=base(); g.save("/tmp/painel/gabarito-634x76.png")
g.resize((W*4,H*4),Image.NEAREST).save("/tmp/painel/gabarito-2536x304.png")
# 2) prancha anotada
S=2; PW=W*S+80; PH=H*S+760
pr=Image.new("RGB",(PW,PH),"#f6efe0"); d=ImageDraw.Draw(pr)
fB=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",18)
f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",12)
fb=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",12)
fs=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",10)
d.text((40,14),"Prancha técnica · painel do Ipanema (fundo gerado + partes móveis em código)",font=fB,fill=INK)
d.text((40,40),"Bloco de arte: 634 × 76 px lógicos · escala inteira na tela (3× em 1920, 2× em 1366) · abaixo em 2×",font=f,fill=INK)
ox,oy=40,70
pr.paste(base().resize((W*S,H*S),Image.NEAREST),(ox,oy))
# zonas de texto em ciano tracejado
for nm,t,gm in T:
    x,y,w,h=gm
    for k in range(0,w*S,6): d.line([ox+x*S+k,oy+y*S,ox+x*S+min(k+3,w*S),oy+y*S],fill=CY)
    for k in range(0,w*S,6): d.line([ox+x*S+k,oy+(y+h)*S,ox+x*S+min(k+3,w*S),oy+(y+h)*S],fill=CY)
# rótulos dos elementos
for nm,t,gm,role in E:
    code=nm.split()[0]
    if t=="c": x,y=gm[0]-gm[2],gm[1]-gm[2]
    else: x,y=gm[0],gm[1]
    d.text((ox+x*S+2,oy+y*S+2),code,font=fb,fill="#ffffff",stroke_width=2,stroke_fill=INK)
# régua
for k in range(0,W+1,50):
    d.line([ox+k*S,oy-6,ox+k*S,oy-1],fill=INK); d.text((ox+k*S-8,oy-18),str(k),font=fs,fill=INK)
for k in range(0,H+1,25):
    d.line([ox-6,oy+k*S,ox-1,oy+k*S],fill=INK); d.text((ox-28,oy+k*S-6),str(k),font=fs,fill=INK)
y=oy+H*S+24
d.rectangle([40,y,56,y+12],fill=MAG); d.text((62,y),"magenta = buraco: deixar liso e escuro, o código desenha por cima",font=f,fill=INK)
d.rectangle([520,y,536,y+12],outline=CY); d.text((542,y),"ciano tracejado = zona de texto: deixar liso, sem letras",font=f,fill=INK)
y+=22; d.rectangle([40,y,56,y+12],fill="#5c5a52"); d.text((62,y),"aro metálico dos mostradores: pode vir da imagem (2 px em volta do buraco)",font=f,fill=INK)
y+=30
# tabela de medidas em duas colunas
d.text((40,y),"Espaços (px lógicos, a partir do canto superior esquerdo do bloco)",font=fb,fill=INK); y+=20
col=[E[:9],E[9:]]
for ci,lst in enumerate(col):
    yy=y
    for nm,t,gm,role in lst:
        s=(f"círculo centro ({gm[0]},{gm[1]}) raio {gm[2]}" if t=="c" else f"x {gm[0]}, y {gm[1]}, {gm[2]} × {gm[3]}")
        d.text((40+ci*650,yy),f"{nm}",font=fb,fill=INK); d.text((40+ci*650+190,yy),s+("  (na imagem)" if role=="imagem" else ""),font=f,fill=INK); yy+=18
y=yy+max(0,(len(col[0])-len(col[1])))*18+16
# paleta
d.text((40,y),"Paleta (use só estas cores; o fundo gerado é reduzido a ela)",font=fb,fill=INK); y+=20
pal=[("#4e5436","oliva"),("#363b25","oliva escuro"),("#6c7449","oliva claro"),("#1e1814","tinta"),("#f0e2be","creme"),("#b03a28","vermelho"),("#ffd23f","amarelo"),("#78b03c","verde"),
     ("#8f8c80","metal"),("#5c5a52","metal escuro"),("#b4b1a4","brilho"),("#3a332d","coifa"),("#2c2622","punho"),("#14100d","etiqueta")]
for i,(c,n) in enumerate(pal):
    xx=40+(i%7)*185; yy=y+(i//7)*26
    d.rectangle([xx,yy,xx+20,yy+18],fill=c,outline=INK); d.text((xx+26,yy+3),f"{c} {n}",font=f,fill=INK)
y+=64
# código vs imagem
d.text((40,y),"Vem da imagem gerada (estático)",font=fb,fill=INK); d.text((690,y),"Fica em código (móvel ou texto)",font=fb,fill=INK); y+=20
img=["chapa do painel: metal pintado oliva, gasto, com riscos","rebites e parafusos na borda","aros metálicos dos 3 mostradores","molduras e chanfros em volta de cada buraco","coifa de couro do manche (B1c)","placa de metal atrás do rádio, grelha do alto-falante","sujeira, poeira vermelha do Cerrado, lascas de tinta","ladrilho de 32 × 76 que se repete nas pontas da tela"]
cod=["ponteiros, escalas e números dos mostradores","horizonte (céu e terra girando)","manche, manete, alavanca da barra, interruptor","líquido dos tubos COMB. e CALDA","lâmpadas acesas ou apagadas","visor do rádio, falas e dial","todos os rótulos e etiquetas de tecla","mãozinha e áreas de clique"]
for i in range(max(len(img),len(cod))):
    if i<len(img): d.text((40,y),"• "+img[i],font=f,fill=INK)
    if i<len(cod): d.text((690,y),"• "+cod[i],font=f,fill=INK)
    y+=17
pr=pr.crop((0,0,PW,y+20)); pr.save("/tmp/painel/prancha-painel.png"); print(pr.size)
