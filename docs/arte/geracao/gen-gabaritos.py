from PIL import Image, ImageDraw
import os
M=(255,0,255); C=(0,229,255); P=(200,170,120)
os.makedirs("gabaritos",exist_ok=True)
def up(im,n): im.resize((im.width*3,im.height*3),Image.NEAREST).save("gabaritos/"+n)
# fotonovela
im=Image.new("RGB",(640,360),(120,110,90)); d=ImageDraw.Draw(im)
d.rectangle([0,0,639,79],fill=(150,190,215)); d.rectangle([2,2,637,77],outline=C,width=2); up(im,"gabarito-fotonovela-1920x1080.png")
# retratos
for name,rows in [("gabarito-8-expressoes-1536x768.png",2),("gabarito-4-expressoes-1536x384.png",1)]:
    im=Image.new("RGB",(1536,384*rows),M); d=ImageDraw.Draw(im)
    for r in range(rows):
        for c in range(4): d.rectangle([c*384+6,r*384+6,c*384+377,r*384+377],outline=C,width=6)
    im.save("gabaritos/"+name)
# cartas
for n,(x,y,w,h) in [("gabarito-carta-1920x1080.png",(150,40,340,280)),("gabarito-carta-envelope-1920x1080.png",(110,50,300,270)),("gabarito-foto-1920x1080.png",(190,50,260,240))]:
    im=Image.new("RGB",(640,360),(110,74,38)); d=ImageDraw.Draw(im)
    d.rectangle([x,y,x+w-1,y+h-1],fill=(240,226,190)); d.rectangle([x,y,x+w-1,y+h-1],outline=C,width=2); up(im,n)
# telas
T={"quadro-contratos":((60,30,520,300),[(90,70,140,170),(250,70,140,170),(410,70,140,170),(110,260,120,50)]),
"bancada-consertos":((40,20,560,320),[(80,60,300,220),(390,60,90,220),(420,286,140,36),(500,60,80,80)]),
"caderneta-contas":((40,20,560,320),[(80,50,230,180),(330,50,230,250),(90,250,100,36),(200,250,100,36)]),
"balcao-pecas":((40,30,560,300),[(70,60,110,90),(200,60,110,90),(330,60,110,90),(70,170,110,90),(200,170,110,90),(330,170,110,90),(460,60,120,200),(460,270,120,40)]),
"contrato-coop":((150,15,340,330),[(170,30,300,40),(170,80,300,170),(190,265,170,30),(380,255,80,70)]),
"recibo":((170,60,300,240),[(190,80,160,170),(360,120,100,130)]),
"fiado":((170,20,300,320),[(195,50,250,240),(260,298,120,34)]),
"calendario":((180,20,280,320),[(195,35,250,110),(195,155,250,150)])}
for k,((px,py,pw,ph),z) in T.items():
    im=Image.new("RGB",(640,360),M); d=ImageDraw.Draw(im); d.rectangle([px,py,px+pw-1,py+ph-1],fill=P)
    for (x,y,w,h) in z: d.rectangle([x,y,x+w-1,y+h-1],outline=C,width=2)
    up(im,k+"-gabarito-1920x1080.png")
print("ok", len(os.listdir("gabaritos")))
