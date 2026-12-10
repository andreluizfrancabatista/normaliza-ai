#!/usr/bin/env python3
"""
Formata arquivos JSON do jogo de um jeito legível para edição manual:
objetos e listas curtos ficam numa linha só (ex.: cada linha de dados da tabela).

Uso: python3 tools/formatar-json.py public/fases/detetive/*.json
"""
import json
import sys

LARGURA = 150


def fmt(v, nivel=0):
    pad = '  ' * nivel
    curto = json.dumps(v, ensure_ascii=False)
    if not isinstance(v, (dict, list)) or len(curto) + len(pad) <= LARGURA:
        return curto
    if isinstance(v, list):
        itens = [pad + '  ' + fmt(x, nivel + 1) for x in v]
        return '[\n' + ',\n'.join(itens) + '\n' + pad + ']'
    itens = [pad + '  ' + json.dumps(k, ensure_ascii=False) + ': ' + fmt(x, nivel + 1) for k, x in v.items()]
    return '{\n' + ',\n'.join(itens) + '\n' + pad + '}'


def salvar(caminho, dados):
    with open(caminho, 'w', encoding='utf-8') as f:
        f.write(fmt(dados) + '\n')


if __name__ == '__main__':
    for caminho in sys.argv[1:]:
        with open(caminho, encoding='utf-8') as f:
            salvar(caminho, json.load(f))
        print('formatado:', caminho)
