"""把 game/img 里的插画内嵌成脚本（data URI），这样从 file:// 打开时画布也能读取像素。
   title-study.webp       -> game/js/title-image.js   （MMG.TITLE_IMG）
   loc-<舞台 id>.webp     -> game/js/loc-images.js    （MMG.LOC_IMG[id]）
   用法：在仓库根目录运行  python tools/embed_art.py
   新增或替换舞台插画：把图片存成 game/img/loc-<id>.webp（id 为 island / snow / yakata / village / onsen），再运行本脚本。"""
import base64, os, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'game', 'img')

def uri(path):
    ext = os.path.splitext(path)[1].lower().lstrip('.')
    mime = {'webp': 'image/webp', 'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg'}[ext]
    return 'data:%s;base64,%s' % (mime, base64.b64encode(open(path, 'rb').read()).decode())

def entry(path):
    w, h = Image.open(path).size
    return "{ w: %d, h: %d, src: '%s' }" % (w, h, uri(path))

head = "window.MMG = window.MMG || {};\n"
t = os.path.join(IMG, 'title-study.webp')
if os.path.exists(t):
    open(os.path.join(ROOT, 'game', 'js', 'title-image.js'), 'w', encoding='utf-8').write(
        "/* 首页插画（书房、雨夜）。原图：game/img/title-study.webp。由 tools/embed_art.py 生成，勿手改。\n"
        "   以 data URI 内嵌，这样从 file:// 打开时画布也能读取像素（套调色板、做动画）。由 art.js 缩放到像素格。 */\n"
        + head + "MMG.TITLE_IMG = " + entry(t) + ";\n")
locs = sorted(f for f in os.listdir(IMG) if re.match(r'loc-[a-z]+\.(webp|png|jpe?g)$', f))
body = ",\n".join("  %s: %s" % (re.match(r'loc-([a-z]+)', f).group(1), entry(os.path.join(IMG, f))) for f in locs)
open(os.path.join(ROOT, 'game', 'js', 'loc-images.js'), 'w', encoding='utf-8').write(
    "/* 选择舞台页的插画（每个舞台一幅）。原图：game/img/loc-<id>.webp。由 tools/embed_art.py 生成，勿手改。\n"
    "   没有插画的舞台继续用 art.js 里手绘的小画。 */\n" + head + "MMG.LOC_IMG = {\n" + body + "\n};\n")
print('title:', os.path.exists(t), '| locations:', [f for f in locs])
