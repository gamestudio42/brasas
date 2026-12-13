from PIL import Image, ImageDraw, ImageFont
MAG=(255,0,255); CY=(0,229,255); BG=(30,24,20)
fb=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",14)
f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",12)
def save(name,w,h,draw_fn,notes):
    im=Image.new("RGB",(w,h),BG); d=ImageDraw.Draw(im); draw_fn(d)
    im.resize((w*4,h*4),Image.NEAREST).save(f"/tmp/pr/{name}-gabarito-{w*4}x{h*4}.png")
    # prancha anotada 2x
    S=2; sheet=Image.new("RGB",(w*S+80,h*S+60+18*len(notes)),(246,239,224)); sd=ImageDraw.Draw(sheet)
    sd.text((40,10),f"{name}: {w} × {h} px de arte (gerar a 4×: {w*4} × {h*4})",font=fb,fill=(30,24,20))
    sheet.paste(im.resize((w*S,h*S),Image.NEAREST),(40,36))
    y=36+h*S+10
    for n in notes: sd.text((40,y),n,font=f,fill=(30,24,20)); y+=18
    sheet.save(f"/tmp/pr/{name}-prancha.png")
# 1 prancheta recolhida 150x112
def p1(d):
    d.rectangle([4,8,145,111],fill=(214,196,150))            # madeira/eucatex (imagem)
    d.rectangle([10,16,139,105],fill=MAG)                      # papel: área livre do código
    d.rectangle([52,0,98,14],fill=(150,150,150))               # prendedor (imagem)
save("prancheta-recolhida",150,112,p1,[
 "bege = placa da prancheta (eucatex ou madeira) que vem da imagem",
 "cinza = prendedor de metal no topo, da imagem",
 "magenta = folha de papel: deixar papel creme liso e vazio, o código escreve e desenha por cima",
 "fundo escuro = transparente (fora da prancheta)"])
# 2 prancheta aberta 400x272 com abas à direita
def p2(d):
    d.rectangle([6,10,372,271],fill=(214,196,150))
    d.rectangle([16,24,362,262],fill=MAG)
    d.rectangle([150,0,226,20],fill=(150,150,150))
    for i in range(4):
        y=34+i*58; d.rectangle([372,y,399,y+50],fill=(176,58,40) if i%2==0 else (200,150,40))
        d.rectangle([376,y+6,395,y+44],fill=CY)
save("prancheta-aberta",400,272,p2,[
 "bege = placa da prancheta; cinza = prendedor grande no topo (imagem)",
 "magenta = folha de papel lisa e vazia (346 × 238): mapa, ordem de serviço, menu e saves entram em código",
 "vermelho/ocre = 4 abas de papel cartão presas na borda direita (imagem), 28 × 50 cada",
 "ciano = área do texto da aba: deixar liso, o código escreve O.S., MAPA, MENU, SALVAR",
 "fundo escuro = transparente"])
# 3 papel do mapa 346x238 (cabe na folha)
def p3(d):
    d.rectangle([0,0,345,237],fill=MAG)
    d.line([173,0,173,237],fill=(120,0,120)); d.line([0,119,345,119],fill=(120,0,120))
save("papel-mapa",346,238,p3,[
 "magenta = papel de mapa creme, gasto, com os vincos de dobra em cruz (linhas roxas) e cantos amassados",
 "sem nenhum desenho de mapa, rua, rio ou texto: o código desenha o mapa por cima",
 "manchas leves de café, poeira vermelha e marcas de dedo nas bordas, centro limpo"])
# 4 polaroide 64x76
def p4(d):
    d.rectangle([0,0,63,75],fill=(240,236,226))
    d.rectangle([5,5,58,58],fill=MAG)
    d.rectangle([5,61,58,72],fill=CY)
save("polaroide",64,76,p4,[
 "branco = moldura de polaroide levemente amarelada (imagem)",
 "magenta = foto (54 × 54): o código põe a miniatura do jogo",
 "ciano = faixa de baixo para a data escrita à mão pelo código: deixar lisa",
 "pode ter um pedaço de fita adesiva no topo e a borda levemente suja"])
