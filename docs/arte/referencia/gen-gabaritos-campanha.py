"""Gabaritos do que a campanha longa pede (docs/jogo/campanha-longa.md). Rode dentro de docs/arte/referencia/."""
from PIL import Image, ImageDraw
import os
C=(0,229,255); M=(255,0,255)
os.makedirs("gabaritos",exist_ok=True)
# Ícones (ingredientes, pratos, peças): 4 x 4 células de 384 no magenta; o jogo reduz cada uma a 24 px.
im=Image.new("RGB",(1536,1536),M); d=ImageDraw.Draw(im)
for r in range(4):
    for c in range(4): d.rectangle([c*384+24,r*384+24,c*384+359,r*384+359],outline=C,width=6)
im.save("gabaritos/icones-16-1536x1536.png")
# Avião no hangar: o recorte de 320 x 180 do hangar (hangar-aviao-N.png), 6x, no magenta.
im=Image.new("RGB",(320,180),M); d=ImageDraw.Draw(im)
d.rectangle([10,10,309,169],outline=C,width=1)
im.resize((1920,1080),Image.NEAREST).save("gabaritos/aviao-hangar-1920x1080.png")
# Tela de lugar nova (fogão, caderno de receitas, catálogo, sucata, encomendas, telefone): 640 x 360, 3x.
im=Image.new("RGB",(640,360),M); d=ImageDraw.Draw(im)
d.rectangle([40,20,599,339],fill=(200,170,120)); d.rectangle([40,20,599,339],outline=C,width=2)
im.resize((1920,1080),Image.NEAREST).save("gabaritos/lugar-novo-1920x1080.png")
print("ok")
