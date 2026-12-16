"""Gabaritos das telas de evento (GERAR-EVENTOS.md). Rode dentro de docs/arte/referencia/."""
from PIL import Image, ImageDraw
import os
C=(0,229,255); M=(255,0,255)
os.makedirs("gabaritos",exist_ok=True)
def up(im,n): im.resize((im.width*3,im.height*3),Image.NEAREST).save("gabaritos/"+n)
# Tela de evento: só a faixa ciano de cima (vira a moldura com o título). A primeira versão
# marcava em cinza o que a moldura esconde, e o GPT pintou o cinza como moldura: agora isso vai
# só no texto do prompt.
im=Image.new("RGB",(640,360),(120,110,90)); d=ImageDraw.Draw(im)
d.rectangle([0,0,639,79],fill=(150,190,215)); d.rectangle([2,2,637,77],outline=C,width=2)
up(im,"gabarito-evento-1920x1080.png")
# Folha do aviso: papel na área ciano, fundo magenta (vira transparente; o jogo põe madeira atrás).
im=Image.new("RGB",(640,360),M); d=ImageDraw.Draw(im)
d.rectangle([80,20,559,339],fill=(240,226,190)); d.rectangle([100,40,539,329],outline=C,width=2)
up(im,"folha-aviso-gabarito-1920x1080.png")
print("ok")
