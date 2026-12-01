"""src/ を1つのHTMLにまとめる（画像・フォント・JSを中に入れる）。
使い方: python3 tools/build_html.py  → dist/keisan-magica.html
背景は assets_licensed/backgrounds/ に、非公開リポジトリ keisan-magica-assets の backgrounds/ から bg_day.png・bg_evening.png・bg_night.png をコピーしておく。
"""
import base64, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
MIME = {'.png': 'image/png', '.jpg': 'image/jpeg', '.woff': 'font/woff', '.mp3': 'audio/mpeg'}

def inline(text):
    def rep(m):
        f = (SRC / m.group(2)).resolve()
        return m.group(1) + f'data:{MIME[f.suffix]};base64,' + base64.b64encode(f.read_bytes()).decode() + m.group(1)
    return re.sub(r"(['\"])(\.\./[^'\"]+\.(?:png|jpg|woff|mp3))\1", rep, text)

html = (SRC / 'index.html').read_text(encoding='utf-8')
html = inline(html)
for name in re.findall(r'<script src="([^"]+)"></script>', html):
    code = inline((SRC / name).read_text(encoding='utf-8'))
    html = html.replace(f'<script src="{name}"></script>', '<script>\n' + code + '\n</script>')
out = ROOT / 'dist' / 'keisan-magica.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding='utf-8')
print(out, f'{out.stat().st_size / 1024 / 1024:.2f} MB')
# GitHub Pages 用：リポジトリの いちばん上の index.html にも おなじものを おく（素材は ぜんぶ HTMLに うめこみ済み）
pages = ROOT / 'index.html'
pages.write_text(html, encoding='utf-8')
print(pages, '(GitHub Pages)')
# Canva版：20:00〜7:59は あそべない（タイトルで まじょが ねている）
canva = ROOT / 'dist' / 'keisan-magica-canva.html'
canva.write_text(html.replace("window.KM_EDITION = 'github';", "window.KM_EDITION = 'canva';", 1), encoding='utf-8')
print(canva, f'{canva.stat().st_size / 1024 / 1024:.2f} MB (Canva)')
