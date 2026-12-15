#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif do ARA 685 com PIL.

Desenha a pianola: gabinete de madeira escura, placa de latão, fita
de papel creme entre dois cilindros e os furos coloridos do trace da
demo (furo vazado = passo pulado). O GIF faz a fita avançar sob a
barra de leitura, acendendo um furo por vez. Determinístico.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
ASSETS = RAIZ / "assets"

SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
SERIF_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_I = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf"

MADEIRA = (58, 42, 28)
MADEIRA_ESCURA = (36, 26, 16)
CREME = (246, 236, 210)
CREME_ESCURO = (216, 198, 154)
LATAO = (201, 162, 75)
TEXTO = (243, 229, 195)
TEXTO_SUAVE = (203, 185, 143)

TIPOS = ["abrir", "tecla", "texto", "clique", "espera",
         "comando", "definir", "macro", "condicao"]
CORES = {
    "abrir": (179, 57, 46), "tecla": (46, 95, 138), "texto": (61, 122, 68),
    "clique": (199, 123, 30), "espera": (122, 106, 83),
    "comando": (91, 58, 138), "definir": (30, 122, 122),
    "macro": (168, 50, 110), "condicao": (34, 34, 34),
}
# Trace da demo: (tipo, pulado, legenda curta)
TRACE = [
    ("definir", False, "definir saudacao"),
    ("macro", False, "chamar preparar-editor"),
    ("abrir", False, "abrir editor de código"),
    ("espera", False, "esperar 900 ms"),
    ("tecla", False, "tecla ctrl+p"),
    ("texto", False, "digitar ara685/notas-de-hoje.md"),
    ("tecla", False, "tecla enter"),
    ("condicao", False, 'se modo == "foco" → verdadeiro'),
    ("macro", False, "chamar silenciar-avisos"),
    ("clique", False, "clicar em notificações"),
    ("clique", False, "clicar em não perturbe 90 min"),
    ("tecla", False, "tecla ctrl+shift+m"),
    ("texto", False, "digitar a saudação de foco"),
    ("abrir", True, "abrir conversa (pulado)"),
    ("texto", True, "digitar saudação (pulado)"),
    ("comando", False, "comando só descrito: git status"),
]


def fonte(caminho, tamanho):
    try:
        return ImageFont.truetype(caminho, tamanho)
    except OSError:
        return ImageFont.truetype(SERIF, tamanho)


def gabinete(largura, altura):
    img = Image.new("RGB", (largura, altura), MADEIRA)
    d = ImageDraw.Draw(img)
    for x in range(0, largura, 90):  # veios da madeira
        d.line([(x, 0), (x, altura)], fill=(48, 34, 21), width=2)
    d.rectangle([0, 0, 12, altura], fill=MADEIRA_ESCURA)
    d.rectangle([largura - 12, 0, largura, altura], fill=MADEIRA_ESCURA)
    return img, d


def placa(d, largura, y=26):
    titulo = "ARA 685 · Macros Universais"
    subtitulo = "a pianola de sequências — toca a fita, nada executa"
    f_titulo, f_sub = fonte(SERIF_B, 34), fonte(SERIF_I, 17)
    caixa = d.textbbox((0, 0), titulo, font=f_titulo)
    w = max(caixa[2], d.textbbox((0, 0), subtitulo, font=f_sub)[2]) + 56
    x0 = (largura - w) // 2
    d.rounded_rectangle([x0, y, x0 + w, y + 84], radius=10,
                        fill=LATAO, outline=(138, 106, 36), width=3)
    d.text((largura // 2, y + 30), titulo, font=f_titulo,
           fill=(58, 42, 16), anchor="mm")
    d.text((largura // 2, y + 62), subtitulo, font=f_sub,
           fill=(90, 68, 26), anchor="mm")
    return y + 84


def cilindro(d, x, y, largura, altura):
    d.rounded_rectangle([x, y, x + largura, y + altura], radius=largura // 2,
                        fill=(232, 217, 174), outline=(138, 118, 72), width=2)
    for yy in range(y + 8, y + altura - 6, 9):
        d.line([(x + 3, yy), (x + largura - 3, yy)], fill=(205, 182, 127), width=2)
    for cy in (y - 4, y + altura + 4):
        cx = x + largura // 2
        d.ellipse([cx - 16, cy - 16, cx + 16, cy + 16],
                  fill=(122, 92, 34), outline=(74, 56, 20), width=2)
        d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=LATAO)


def fita(d, x0, y0, largura, altura, deslocamento=0, aceso=None):
    """Desenha a fita creme com os furos do trace; devolve centros."""
    d.rectangle([x0, y0, x0 + largura, y0 + altura], fill=CREME,
                outline=CREME_ESCURO, width=2)
    rotulo_w = 92
    area_x0 = x0 + rotulo_w
    area_w = largura - rotulo_w - 18
    passo_x = area_w / len(TRACE)
    linha_h = (altura - 36) / len(TIPOS)
    f_rotulo = fonte(SERIF_I, 15)
    # furos de tração nas bordas
    for i in range(len(TRACE)):
        cx = area_x0 + passo_x * (i + 0.5) + deslocamento
        for cy in (y0 + 9, y0 + altura - 9):
            d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(201, 180, 131))
    centros = []
    for linha, tipo in enumerate(TIPOS):
        cy = y0 + 18 + linha_h * (linha + 0.5)
        d.text((area_x0 - 10, cy), tipo, font=f_rotulo,
               fill=(122, 100, 56), anchor="rm")
        d.line([(area_x0, cy), (x0 + largura - 10, cy)],
               fill=(227, 211, 168), width=1)
    for i, (tipo, pulado, _legenda) in enumerate(TRACE):
        cx = area_x0 + passo_x * (i + 0.5) + deslocamento
        cy = y0 + 18 + linha_h * (TIPOS.index(tipo) + 0.5)
        centros.append((cx, cy))
        cor = CORES[tipo]
        if pulado:
            d.rounded_rectangle([cx - 7, cy - 10, cx + 7, cy + 10], radius=7,
                                fill=CREME, outline=cor, width=2)
            for t in range(-8, 9, 5):  # tracejado do furo vazado
                d.line([(cx - 7, cy + t), (cx + 7, cy + t)], fill=CREME, width=2)
        else:
            d.rounded_rectangle([cx - 7, cy - 10, cx + 7, cy + 10], radius=7,
                                fill=cor)
        if aceso == i:
            d.ellipse([cx - 15, cy - 18, cx + 15, cy + 18],
                      outline=(58, 42, 16), width=3)
    return centros


def print_png():
    largura, altura = 1200, 675
    img, d = gabinete(largura, altura)
    y = placa(d, largura)
    d.text((largura // 2, y + 26),
           "cada furo é um passo da simulação · furo vazado = pulado pela condição",
           font=fonte(SERIF_I, 17), fill=TEXTO_SUAVE, anchor="mm")
    janela_y, janela_h = y + 52, 330
    d.rounded_rectangle([52, janela_y - 14, largura - 52, janela_y + janela_h + 14],
                        radius=12, fill=(23, 16, 10), outline=(18, 12, 6), width=3)
    cilindro(d, 76, janela_y, 56, janela_h)
    cilindro(d, largura - 132, janela_y, 56, janela_h)
    fita(d, 142, janela_y, largura - 284, janela_h)
    # legenda dos tipos
    f_leg = fonte(SERIF, 16)
    x = 70
    ly = janela_y + janela_h + 52
    for tipo in TIPOS:
        d.rounded_rectangle([x, ly - 9, x + 11, ly + 9], radius=5, fill=CORES[tipo])
        d.text((x + 17, ly), tipo, font=f_leg, fill=TEXTO, anchor="lm")
        x += 17 + d.textbbox((0, 0), tipo, font=f_leg)[2] + 26
    d.text((largura // 2, altura - 34),
           "dry-run sempre: nenhum app abre, nenhuma tecla é pressionada · 127.0.0.1:6850",
           font=fonte(SERIF_I, 16), fill=TEXTO_SUAVE, anchor="mm")
    img.save(ASSETS / "print.png")


def demo_gif():
    largura, altura = 900, 506
    quadros = []
    for i, (_tipo, _pulado, legenda) in enumerate(TRACE):
        img, d = gabinete(largura, altura)
        y = placa(d, largura, y=18)
        janela_y, janela_h = y + 34, 262
        d.rounded_rectangle([40, janela_y - 12, largura - 40, janela_y + janela_h + 12],
                            radius=12, fill=(23, 16, 10), outline=(18, 12, 6), width=3)
        cilindro(d, 58, janela_y, 46, janela_h)
        cilindro(d, largura - 104, janela_y, 46, janela_h)
        # a fita avança: o passo atual para sob a barra de leitura
        centros = fita(d, 112, janela_y, largura - 224, janela_h, aceso=i)
        cx, _cy = centros[i]
        d.line([(cx, janela_y - 6), (cx, janela_y + janela_h + 6)],
               fill=(58, 42, 16), width=3)
        d.polygon([(cx - 8, janela_y - 14), (cx + 8, janela_y - 14),
                   (cx, janela_y - 2)], fill=(58, 42, 16))
        d.text((largura // 2, altura - 52),
               f"passo {i + 1}/{len(TRACE)} — {legenda}",
               font=fonte(SERIF, 21), fill=TEXTO, anchor="mm")
        d.text((largura // 2, altura - 22),
               "simulação (dry-run): nada é executado de verdade",
               font=fonte(SERIF_I, 15), fill=TEXTO_SUAVE, anchor="mm")
        quadros.append(img)
    quadros[0].save(ASSETS / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=620, loop=0)


if __name__ == "__main__":
    ASSETS.mkdir(exist_ok=True)
    print_png()
    demo_gif()
    print("assets gerados: print.png, demo.gif")
