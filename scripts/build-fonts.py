#!/usr/bin/env python3
"""Subset the open-licensed fonts ABC LY ships into web/fonts/*.woff2.

The output is committed, so this only needs running when a font or a character range changes.

    git clone --depth 1 --filter=blob:none --sparse https://github.com/google/fonts
    git -C fonts sparse-checkout set --no-cone /ofl/baloo2/ /ofl/balootammudu2/ /ofl/baloobhaijaan2/ \
        /ofl/andika/ /ofl/nunito/ /ofl/notosanstelugu/ /ofl/notosansdevanagari/ /ofl/notonaskharabic/
    python3 scripts/build-fonts.py path/to/fonts

Needs fontTools, and either the `brotli` Python package or Node (used as the Brotli compressor).
"""
import os
import shutil
import subprocess
import sys
import tempfile
import types

try:
    import brotli  # noqa: F401
except ImportError:
    # fontTools only needs compress/decompress for WOFF2. Node ships Brotli, so borrow it.
    def _node(fn, data):
        js = ("const z=require('zlib');const c=[];process.stdin.on('data',d=>c.push(d));"
              "process.stdin.on('end',()=>process.stdout.write(z.%s(Buffer.concat(c))))" % fn)
        return subprocess.run(['node', '-e', js], input=data, capture_output=True, check=True).stdout

    shim = types.ModuleType('brotli')
    shim.MODE_FONT = 2
    shim.compress = lambda data, **_: _node('brotliCompressSync', data)
    shim.decompress = lambda data: _node('brotliDecompressSync', data)
    sys.modules['brotli'] = shim

from fontTools import subset  # noqa: E402

LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+20B9,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
TELUGU = 'U+0020,U+00A0,U+0951-0952,U+0964-0965,U+0C00-0C7F,U+1CDA,U+200C-200D,U+25CC'
DEVA = 'U+0020,U+00A0,U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF'
ARABIC = 'U+0020,U+00A0,U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200F,U+2010-2011,U+204F,U+2066-2069,U+25CC,U+2E41,U+FB50-FDFF,U+FE70-FEFF'

# (output name, source path inside google/fonts, unicode ranges)
FONTS = [
    ('baloo-latin', 'ofl/baloo2/Baloo2[wght].ttf', LATIN),
    ('baloo-telugu', 'ofl/balootammudu2/BalooTammudu2[wght].ttf', TELUGU),
    ('baloo-deva', 'ofl/baloo2/Baloo2[wght].ttf', DEVA),
    ('baloo-arabic', 'ofl/baloobhaijaan2/BalooBhaijaan2[wght].ttf', ARABIC),
    ('nunito-latin', 'ofl/nunito/Nunito[wght].ttf', LATIN),
    ('andika-400', 'ofl/andika/Andika-Regular.ttf', LATIN),
    ('andika-700', 'ofl/andika/Andika-Bold.ttf', LATIN),
    ('noto-telugu', 'ofl/notosanstelugu/NotoSansTelugu[wdth,wght].ttf', TELUGU),
    ('noto-deva', 'ofl/notosansdevanagari/NotoSansDevanagari[wdth,wght].ttf', DEVA),
    ('noto-arabic', 'ofl/notonaskharabic/NotoNaskhArabic[wght].ttf', ARABIC),
]
LICENSES = ['baloo2', 'balootammudu2', 'baloobhaijaan2', 'nunito', 'andika', 'notosanstelugu',
            'notosansdevanagari', 'notonaskharabic']


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = os.path.abspath(sys.argv[1])
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'fonts')
    os.makedirs(os.path.join(out, 'licenses'), exist_ok=True)
    total = 0
    for name, path, ranges in FONTS:
        font_in = os.path.join(src, path)
        font_out = os.path.join(out, name + '.woff2')
        with tempfile.TemporaryDirectory() as tmp:
            # fontTools treats [..] in file names as an option, so copy to a plain name first.
            plain = os.path.join(tmp, 'in.ttf')
            shutil.copy(font_in, plain)
            subset.main([plain, '--unicodes=' + ranges, '--flavor=woff2', '--layout-features=*',
                         '--name-IDs=*', '--no-hinting', '--desubroutinize', '--output-file=' + font_out])
        size = os.path.getsize(font_out)
        total += size
        print(f'{name:16s} {size / 1024:7.1f} KB')
    for fam in LICENSES:
        shutil.copy(os.path.join(src, 'ofl', fam, 'OFL.txt'), os.path.join(out, 'licenses', fam + '-OFL.txt'))
    print(f'total {total / 1024:.1f} KB')


if __name__ == '__main__':
    main()
