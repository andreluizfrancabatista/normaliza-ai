#!/usr/bin/env python3
"""
Gera as imagens provisórias (placeholders) de todos os sprites listados em SPRITES.md.

Cada placeholder tem o NOME e o TAMANHO exatos da arte final: basta substituir
o arquivo (mesmo nome, mesmo tamanho) para a arte aparecer no jogo.

Por segurança, arquivos que já existem NÃO são sobrescritos (para não apagar a
sua arte). Use --forcar para recriar tudo.

Uso:
  pip install pillow
  python3 tools/gerar-placeholders.py            # cria só os que faltam
  python3 tools/gerar-placeholders.py --forcar   # recria todos
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
FORCAR = '--forcar' in sys.argv

# cores por história (fundo, contorno)
COR = {
    'detetive': ((92, 70, 48), (232, 176, 75)),
    'engenheiro': ((28, 58, 92), (79, 214, 200)),
    'neutro': ((60, 54, 78), (242, 193, 78)),
}

EXPRESSOES = ['neutro', 'pensativo', 'comemorando', 'frustrado']
PERSONAGENS = [
    ('lupa', 'detetive', EXPRESSOES),
    ('tito', 'detetive', ['neutro']),
    ('ravi', 'engenheiro', EXPRESSOES),
    ('orbi', 'engenheiro', ['neutro']),
]
FUNDOS = [
    ('inicio', 'neutro'),
    ('detetive-mapa', 'detetive'), ('detetive-fase', 'detetive'), ('detetive-final', 'detetive'),
    ('engenheiro-mapa', 'engenheiro'), ('engenheiro-fase', 'engenheiro'), ('engenheiro-final', 'engenheiro'),
]
ICONES = {
    'dica': '?', 'chave-primaria': 'PK', 'chave-estrangeira': 'FK', 'tabela': 'T',
    'sucesso': 'OK', 'erro': 'X', 'cadeado': 'L', 'bonus': '*',
}


def fonte(tamanho):
    try:
        return ImageFont.load_default(size=tamanho)
    except TypeError:  # Pillow antigo
        return ImageFont.load_default()


def texto_centralizado(d, caixa, texto, tam, cor=(255, 255, 255)):
    f = fonte(tam)
    linhas = texto.split('\n')
    alturas = [d.textbbox((0, 0), l, font=f)[3] for l in linhas]
    total = sum(alturas) + 2 * (len(linhas) - 1)
    x0, y0, x1, y1 = caixa
    y = y0 + (y1 - y0 - total) // 2
    for l, a in zip(linhas, alturas):
        w = d.textlength(l, font=f)
        d.text((x0 + (x1 - x0 - w) // 2, y), l, font=f, fill=cor)
        y += a + 2


def salvar(img, caminho):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    if os.path.exists(caminho) and not FORCAR:
        print('mantido (já existe):', os.path.relpath(caminho, RAIZ))
        return
    img.save(caminho)
    print('criado:', os.path.relpath(caminho, RAIZ))


def listras(d, w, h, cor):
    for x in range(-h, w, 8):
        d.line([(x, 0), (x + h, h)], fill=cor, width=1)


def personagem(nome, historia, expr, w=256, h=384):
    fundo, contorno = COR[historia]
    k = w // 64  # desenho feito numa grade de 64 x 96 e ampliado
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = w // 2
    cor = fundo + (255,)
    # silhueta simples: cabeça, corpo e pernas
    d.ellipse([c - 12 * k, 6 * k, c + 12 * k, 30 * k], fill=cor, outline=contorno, width=k)
    d.rectangle([c - 16 * k, 32 * k, c + 16 * k, 70 * k], fill=cor, outline=contorno, width=k)
    d.rectangle([c - 14 * k, 70 * k, c - 3 * k, h - 2], fill=cor, outline=contorno, width=k)
    d.rectangle([c + 3 * k, 70 * k, c + 14 * k, h - 2], fill=cor, outline=contorno, width=k)
    texto_centralizado(d, (0, 34 * k, w, 70 * k), f'{nome}\n{expr}', 7 * k)
    return img


def retrato(nome, historia, expr, s=192):
    fundo, contorno = COR[historia]
    img = Image.new('RGBA', (s, s), fundo + (255,))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, s - 1, s - 1], outline=contorno)
    texto_centralizado(d, (0, 0, s, s), f'{nome}\n{expr}', 28)
    return img


def fundo_img(nome, historia, w=1344, h=756):
    fundo, contorno = COR[historia]
    img = Image.new('RGBA', (w, h), fundo + (255,))
    d = ImageDraw.Draw(img)
    escuro = tuple(max(0, c - 18) for c in fundo)
    listras(d, w, h, escuro)
    d.rectangle([0, 0, w - 1, h - 1], outline=contorno)
    texto_centralizado(d, (0, 0, w, h), f'fundos/{nome}.png\n{w} x {h}', 48)
    return img


def icone(nome, rotulo, s=64):
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cor = {'sucesso': (110, 200, 120), 'erro': (230, 100, 90), 'dica': (242, 193, 78)}.get(nome, (180, 170, 210))
    d.rectangle([0, 0, s - 1, s - 1], fill=cor + (255,), outline=(20, 20, 20, 255))
    texto_centralizado(d, (0, 0, s, s), rotulo, s // 3, (20, 20, 20))
    return img


def logo(w=768, h=256):
    fundo, contorno = COR['neutro']
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w - 1, h - 1], fill=fundo + (255,), outline=contorno)
    texto_centralizado(d, (0, 0, w, h), 'NORMALIZA AI\nlogo/logo.png 768 x 256', 40)
    return img


def main():
    for nome, historia, exprs in PERSONAGENS:
        for e in exprs:
            salvar(personagem(nome, historia, e), os.path.join(RAIZ, 'personagens', f'{nome}-{e}.png'))
            salvar(retrato(nome, historia, e), os.path.join(RAIZ, 'retratos', f'{nome}-{e}.png'))
    for nome, historia in FUNDOS:
        salvar(fundo_img(nome, historia), os.path.join(RAIZ, 'fundos', f'{nome}.png'))
    for nome, rotulo in ICONES.items():
        salvar(icone(nome, rotulo), os.path.join(RAIZ, 'icones', f'{nome}.png'))
    fav = icone('dica', 'N', 64)
    salvar(fav, os.path.join(RAIZ, 'icones', 'favicon.png'))
    salvar(logo(), os.path.join(RAIZ, 'logo', 'logo.png'))


if __name__ == '__main__':
    main()
