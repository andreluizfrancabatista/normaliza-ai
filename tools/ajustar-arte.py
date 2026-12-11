#!/usr/bin/env python3
"""
Ajusta a arte de public/assets/ ao formato que o jogo espera, sem distorcer.

Use depois de colocar imagens novas (de qualquer tamanho) nas pastas:
  pip install pillow
  python3 tools/ajustar-arte.py

O que faz:
  - personagens/  -> tela 256 x 384, transparente; a MESMA escala para todos
                     (as alturas relativas são mantidas), centralizados e com
                     os pés encostados na borda de baixo;
  - retratos/     -> tela 192 x 192; mesma escala para todos, centralizados na
                     largura e encostados embaixo (ombros na borda);
  - icones/       -> 64 x 64 (cada ícone ajustado ao quadro, com margem);
  - logo/logo.png -> 768 x 256 (proporção 3:1), centralizado;
  - fundos/       -> corta faixas pretas de "letterbox", reduz para no máximo
                     1344 px de largura e comprime a paleta (arquivos leves).
  Em tudo que tem transparência, remove restos do fundo magenta (#FF00FF).

Rodar de novo não estraga nada: as imagens já ajustadas continuam iguais.
"""
import os

from PIL import Image

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')

PERSONAGEM = (256, 384)
RETRATO = (192, 192)
ICONE = (64, 64)
LOGO = (768, 256)
FUNDO_LARGURA_MAX = 1344


def caminhos(pasta):
    d = os.path.join(RAIZ, pasta)
    return [os.path.join(d, f) for f in sorted(os.listdir(d)) if f.lower().endswith('.png')]


def _tom_magenta(r, g, b):
    return r > 50 and b > 50 and min(r, b) - g > 25


def sem_magenta(im):
    """Remove o fundo magenta e o contorno rosado que ele deixa nas bordas.

    1. Pixels claramente magenta ficam transparentes.
    2. Pixels de borda (semitransparentes ou vizinhos de um transparente) com
       tom magenta recebem a cor média dos vizinhos opacos sem esse tom (em
       geral, o contorno escuro do desenho), mantendo a transparência.
    """
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r > 150 and b > 150 and g < 110:
                px[x, y] = (0, 0, 0, 0)
    fonte = im.copy()
    src = fonte.load()

    def borda(x, y):
        if src[x, y][3] < 255:
            return True
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] == 0:
                return True
        return False

    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if not a or not _tom_magenta(r, g, b) or not borda(x, y):
                continue
            soma = [0, 0, 0]
            n = 0
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        rr, gg, bb, aa = src[nx, ny]
                        if aa == 255 and not _tom_magenta(rr, gg, bb):
                            soma[0] += rr; soma[1] += gg; soma[2] += bb; n += 1
            px[x, y] = (soma[0] // n, soma[1] // n, soma[2] // n, a) if n else (0, 0, 0, 0)
    return im


def recortar(im):
    caixa = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return im.crop(caixa) if caixa else im


def escalar(im, fator):
    if abs(fator - 1) < 1e-3:
        return im
    w = max(1, round(im.width * fator))
    h = max(1, round(im.height * fator))
    return im.resize((w, h), Image.LANCZOS)


def em_tela(im, tamanho, alinhar_embaixo):
    tela = Image.new('RGBA', tamanho, (0, 0, 0, 0))
    x = (tamanho[0] - im.width) // 2
    y = tamanho[1] - im.height if alinhar_embaixo else (tamanho[1] - im.height) // 2
    tela.alpha_composite(im, (x, max(0, y)))
    return tela


def grupo_mesma_escala(pasta, tamanho, margem_topo):
    """Mesma escala para todos os arquivos da pasta (mantém as proporções entre eles)."""
    arqs = caminhos(pasta)
    ims = [recortar(sem_magenta(Image.open(p))) for p in arqs]
    fator = min(min((tamanho[1] - margem_topo) / im.height, tamanho[0] / im.width) for im in ims)
    for p, im in zip(arqs, ims):
        em_tela(sem_magenta(escalar(im, fator)), tamanho, alinhar_embaixo=True).save(p)
        print('ajustado:', os.path.relpath(p, RAIZ))


def individual(arq, tamanho, margem):
    im = recortar(sem_magenta(Image.open(arq)))
    fator = min((tamanho[0] - 2 * margem) / im.width, (tamanho[1] - 2 * margem) / im.height)
    em_tela(sem_magenta(escalar(im, fator)), tamanho, alinhar_embaixo=False).save(arq)
    print('ajustado:', os.path.relpath(arq, RAIZ))


def sem_tarjas(im):
    """Corta faixas quase pretas e uniformes em cima e embaixo."""
    cinza = im.convert('L')
    w, h = cinza.size

    def escura(y):
        linha = cinza.crop((0, y, w, y + 1))
        lo, hi = linha.getextrema()
        return hi < 28

    topo = 0
    while topo < h // 3 and escura(topo):
        topo += 1
    base = h
    while base > h * 2 // 3 and escura(base - 1):
        base -= 1
    if topo > 2 or base < h - 2:
        return im.crop((0, topo, w, base))
    return im


def fundo(arq):
    im = sem_tarjas(Image.open(arq).convert('RGB'))
    if im.width > FUNDO_LARGURA_MAX:
        im = im.resize((FUNDO_LARGURA_MAX, round(im.height * FUNDO_LARGURA_MAX / im.width)), Image.LANCZOS)
    im = im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    im.save(arq, optimize=True)
    print('ajustado:', os.path.relpath(arq, RAIZ), im.size)


def main():
    grupo_mesma_escala('personagens', PERSONAGEM, margem_topo=8)
    grupo_mesma_escala('retratos', RETRATO, margem_topo=6)
    for p in caminhos('icones'):
        individual(p, ICONE, margem=2)
    individual(os.path.join(RAIZ, 'logo', 'logo.png'), LOGO, margem=8)
    for p in caminhos('fundos'):
        fundo(p)


if __name__ == '__main__':
    main()
