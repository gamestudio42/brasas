from PIL import Image, ImageDraw
MAG=(255,0,255); CY=(0,229,255); FR=(110,110,100)
def out(im,name,s=3): im.resize((im.width*s,im.height*s),Image.NEAREST).save(f"/tmp/ck/{name}")
# 1 canopi 704x396: moldura nas bordas, miolo transparente (magenta), margem de 32px
im=Image.new("RGB",(704,396),FR); d=ImageDraw.Draw(im)
d.polygon([(70,40),(634,40),(684,300),(20,300)],fill=MAG)           # vidro frontal (transparente)
d.rectangle([348,40,356,300],fill=FR)                                # montante central
d.rectangle([0,300,704,396],fill=(60,56,48))                         # topo do painel/glareshield (some atrás do painel)
d.rectangle([32,18,671,377],outline=CY,width=2)                      # área da tela 640x360 sem paralaxe
out(im,"cabine-canopi-gabarito-2112x1188.png")
# 2 laterais 640x360 (esquerda; a direita é espelho)
im=Image.new("RGB",(640,360),FR); d=ImageDraw.Draw(im)
d.polygon([(40,40),(560,30),(600,230),(30,240)],fill=MAG)            # janela: a asa 3D aparece aqui
d.rectangle([0,250,640,360],fill=(90,70,50))                         # porta / parede interna
out(im,"cabine-lateral-gabarito-1920x1080.png")
# 3 mão no bastão 96x128
im=Image.new("RGB",(96,128),(30,24,20)); d=ImageDraw.Draw(im)
d.rectangle([40,20,56,128],fill=(80,70,60)); d.rectangle([26,8,70,48],fill=MAG)
out(im,"cabine-mao-gabarito-288x384.png")
