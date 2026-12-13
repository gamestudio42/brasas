from PIL import Image, ImageDraw, ImageFont
MAG=(255,0,255); CY=(0,229,255); BG=(30,24,20)
W,H=200,150
im=Image.new("RGB",(W,H),BG); d=ImageDraw.Draw(im)
fb=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",14)
f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",12)
items=[]
def R(x,y,w,h,col,name):
    d.rectangle([x,y,x+w-1,y+h-1],fill=col); items.append((name,x,y,w,h))
# linha 1: botão largo 56x18 em 3 estados (normal, hover, pressionado)
for i,(st,c) in enumerate([("normal",(214,196,150)),("hover",(232,214,168)),("pressed",(180,160,118))]):
    R(4+i*64,4,56,18,c,f"botao-largo-{st}")
    d.rectangle([4+i*64+6,4+5,4+i*64+49,4+12],fill=CY)
# linha 2: botão quadrado 18x18 em 3 estados
for i,st in enumerate(["normal","hover","pressed"]):
    R(4+i*24,30,18,18,(214,196,150),f"botao-quadrado-{st}"); d.rectangle([4+i*24+4,34,4+i*24+13,43],fill=CY)
# interruptor liga/desliga 24x12
R(80,32,24,12,(143,140,128),"chave-desligada"); R(112,32,24,12,(143,140,128),"chave-ligada")
d.rectangle([82,34,92,41],fill=(92,90,82)); d.rectangle([124,34,134,41],fill=(120,176,60))
# régua deslizante: trilho 96x6 e botão 8x12
R(4,58,96,6,(92,90,82),"trilho"); R(110,55,8,12,(176,58,40),"botao-do-trilho")
# carimbo/etiqueta de seleção (marca em volta da polaroide escolhida) 136x160 contorno
d.rectangle([4,74,4+67,74+75],outline=(176,58,40),width=2); items.append(("marca-de-selecao (contorno, escala 1x = 68x76; no jogo 2x)",4,74,68,76))
# clipe de papel 10x24
R(84,76,10,24,(143,140,128),"clipe-de-papel")
# fita adesiva 28x10
R(104,78,28,10,(232,224,200),"fita-adesiva")
# carimbo redondo vazio 28x28
d.ellipse([140,74,167,101],outline=(176,58,40),width=2); items.append(("carimbo-vazio",140,74,28,28))
im.resize((W*4,H*4),Image.NEAREST).save("/tmp/bt/botoes-gabarito-800x600.png")
S=3; sh=Image.new("RGB",(W*S+60,H*S+80+18*len(items)),(246,239,224)); sd=ImageDraw.Draw(sh)
sd.text((30,10),"Folha de botões da prancheta: 200 × 150 px de arte (gerar a 4×: 800 × 600)",font=fb,fill=BG)
sh.paste(im.resize((W*S,H*S),Image.NEAREST),(30,36)); y=36+H*S+10
sd.text((30,y),"ciano = área do texto ou ícone, deixar lisa; o código escreve SALVAR, CARREGAR etc.",font=f,fill=BG); y+=20
for n,x,yy,w,h in items: sd.text((30,y),f"{n}: x {x}, y {yy}, {w} × {h}",font=f,fill=BG); y+=18
sh.save("/tmp/bt/botoes-prancha.png")
