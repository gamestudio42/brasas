from PIL import Image, ImageDraw, ImageFont
W,H=640,360
im=Image.new("RGB",(W,H),(30,24,20)); d=ImageDraw.Draw(im)
d.rectangle([0,0,W,210],fill=(110,74,38)); d.rectangle([0,210,W,H],fill=(120,110,90))
d.rectangle([470,40,630,230],fill=(150,190,215)); d.rectangle([470,180,630,230],fill=(176,96,58))
z=[("A","avião (sprite separado, 4 estágios)",(150,140,320,180),(255,0,255)),
   ("B","mecânico (sprite separado)",(96,236,32,64),(255,0,255)),
   ("1","bancada de ferramentas · CONSERTOS",(16,150,120,70),(0,229,255)),
   ("2","quadro de avisos e telefone · CONTRATOS / O.S.",(24,50,90,80),(0,229,255)),
   ("3","prateleira com rádio AM e garrafa térmica · RÁDIO",(330,72,90,54),(0,229,255)),
   ("4","tambores de calda e bomba · ENCHER",(500,250,120,90),(0,229,255)),
   ("5","portão aberto para a pista · VOAR",(470,40,160,190),(0,229,255)),
   ("6","caderneta pendurada · SALVAR",(130,60,40,50),(0,229,255))]
for k,n,(x,y,w,h),c in z:
    d.rectangle([x,y,x+w-1,y+h-1],outline=c,width=2)
    if c==(255,0,255): d.rectangle([x+2,y+2,x+w-3,y+h-3],fill=c)
im.resize((W*3,H*3),Image.NEAREST).save("/tmp/hg/hangar-gabarito-1920x1080.png")
sh=Image.new("RGB",(W*2+60,H*2+60+20*len(z)),(246,239,224)); sd=ImageDraw.Draw(sh)
fb=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",14); f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",12)
sd.text((30,8),"Interior do hangar: 640 × 360 px de arte (gerar a 3×: 1920 × 1080)",font=fb,fill=(30,24,20))
sh.paste(im.resize((W*2,H*2),Image.NEAREST),(30,30))
for k,n,(x,y,w,h),c in z: sd.text((30+x*2+4,30+y*2+4),k,font=fb,fill=(255,255,255),stroke_width=2,stroke_fill=(30,24,20))
y=30+H*2+10
sd.text((30,y),"magenta = vazio no fundo (o código põe o sprite por cima, com sombra no chão) · ciano = objeto clicável pintado no fundo",font=f,fill=(30,24,20)); y+=20
for k,n,(x,yy,w,h),c in z: sd.text((30,y),f"{k}  {n}: x {x}, y {yy}, {w} × {h}",font=f,fill=(30,24,20)); y+=20
sh.save("/tmp/hg/hangar-prancha.png")
