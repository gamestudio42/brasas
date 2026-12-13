from PIL import Image, ImageDraw, ImageFont
W,H=640,360; M=(255,0,255); C=(0,229,255)
fb=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",14); f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",12)
cenas={
 "vila":("Mapa da vila (tela de navegação, vista de cima)",(120,150,90),(150,170,110),[
  ("1","hangar da Aero Brasa e pista · VOLTAR AO HANGAR",(20,40,170,120),C),
  ("2","ferro-velho / loja de peças · PEÇAS",(230,30,140,100),C),
  ("3","bar e mercearia · BAR / FIADO",(420,40,110,80),C),
  ("4","escritório da cooperativa · CONTRATOS / PAGAMENTO",(410,160,120,80),C),
  ("5","casa do piloto · CASA (comer e dormir)",(220,200,120,100),C),
  ("6","praça com igreja (decoração)",(40,220,140,110),(255,210,0))]),
 "pecas":("Ferro-velho e loja de peças (interior)",(120,90,60),(110,100,85),[
  ("A","vendedor atrás do balcão (sprite)",(260,150,48,80),M),
  ("1","balcão com caixa registradora · COMPRAR",(200,200,220,80),C),
  ("2","prateleiras com peças de avião · CATÁLOGO",(20,40,170,150),C),
  ("3","janela/porta dos fundos para o pátio de sucata · SUCATA (peças usadas baratas)",(450,40,170,150),C),
  ("4","caderninho de encomendas pendurado · ENCOMENDAS",(210,70,40,50),C),
  ("5","porta da rua · SAIR",(10,200,70,150),C)]),
 "bar":("Bar e mercearia (interior)",(130,80,50),(120,100,80),[
  ("A","dono do bar atrás do balcão (sprite)",(300,140,48,80),M),
  ("B","mesa com dois peões jogando truco (sprite)",(40,230,140,90),M),
  ("1","balcão com caderno de fiado · FIADO / COMIDA",(240,190,200,80),C),
  ("2","quadro de avisos com papéis · RECADOS / CONTRATOS",(470,40,100,90),C),
  ("3","rádio e TV velha na prateleira · NOTÍCIAS / CLIMA",(240,40,110,60),C),
  ("4","telefone público (orelhão) na parede · TELEFONE",(590,150,40,70),C),
  ("5","porta de vaivém · SAIR",(10,170,60,180),C)]),
 "coop":("Escritório da cooperativa (interior)",(150,140,110),(130,120,100),[
  ("A","atendente sentada à mesa (sprite)",(300,150,48,80),M),
  ("1","mesa com papéis e carimbo · ASSINAR CONTRATO",(230,210,200,70),C),
  ("2","mapa das fazendas na parede · ESCOLHER TALHÃO",(40,40,200,120),C),
  ("3","guichê do caixa com cofre · RECEBER PAGAMENTO",(470,120,130,120),C),
  ("4","arquivo de aço · HISTÓRICO",(20,190,70,130),C),
  ("5","porta com vidro · SAIR",(560,40,70,180),C)]),
 "casa":("Casa do piloto (interior, fim do dia)",(140,100,70),(130,105,80),[
  ("1","mesa com prato e lamparina · JANTAR",(60,190,150,90),C),
  ("2","cama simples · DORMIR (fecha o dia e salva)",(420,200,200,110),C),
  ("3","parede com polaroides presas · ÁLBUM / CARREGAR",(250,50,140,80),C),
  ("4","fogão a lenha e panelas · COZINHAR (opcional)",(20,60,120,110),C),
  ("5","janela com o céu do entardecer · PREVISÃO DE AMANHÃ",(440,40,120,90),C),
  ("6","porta · SAIR",(260,170,60,170),C)]),
}
for nome,(tit,wall,floor,z) in cenas.items():
    im=Image.new("RGB",(W,H),(30,24,20)); d=ImageDraw.Draw(im)
    if nome=="vila": d.rectangle([0,0,W,H],fill=wall); d.line([(0,180),(640,170)],fill=(176,96,58),width=10); d.line([(300,0),(310,360)],fill=(176,96,58),width=10)
    else: d.rectangle([0,0,W,190],fill=wall); d.rectangle([0,190,W,H],fill=floor)
    for k,n,(x,y,w,h),c in z:
        d.rectangle([x,y,x+w-1,y+h-1],outline=c,width=2)
        if c==M: d.rectangle([x+2,y+2,x+w-3,y+h-3],fill=c)
    im.resize((W*3,H*3),Image.NEAREST).save(f"/mnt/project-files/brasas/hud/cenas/{nome}-gabarito-1920x1080.png")
    sh=Image.new("RGB",(W*2+60,H*2+70+20*len(z)),(246,239,224)); sd=ImageDraw.Draw(sh)
    sd.text((30,8),f"{tit}: 640 × 360 px de arte (gerar a 3×: 1920 × 1080)",font=fb,fill=(30,24,20))
    sh.paste(im.resize((W*2,H*2),Image.NEAREST),(30,30))
    for k,n,(x,y,w,h),c in z: sd.text((30+x*2+4,30+y*2+4),k,font=fb,fill=(255,255,255),stroke_width=2,stroke_fill=(30,24,20))
    y=30+H*2+10
    sd.text((30,y),"magenta = vazio (sprite de personagem por cima) · ciano = objeto clicável pintado no fundo · amarelo = só decoração",font=f,fill=(30,24,20)); y+=20
    for k,n,(x,yy,w,h),c in z: sd.text((30,y),f"{k}  {n}: x {x}, y {yy}, {w} × {h}",font=f,fill=(30,24,20)); y+=20
    sh.save(f"/mnt/project-files/brasas/hud/cenas/{nome}-prancha.png")
