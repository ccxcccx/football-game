"""决胜一脚 · 抖音互动内容封面合成

底图来自游戏真实渲染帧（feed 场景射门进球瞬间，DPR 2 实拍），
只做裁切 + 排版叠加，不重绘玩法，保证封面与真机画面一致。
"""
import os
from PIL import Image, ImageDraw, ImageFont

BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
REG = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
SC_INDEX = 2          # Noto Sans CJK SC

ORANGE = (255, 159, 28)
GOLD = (255, 211, 122)
INK = (17, 34, 62)


def font(path, size, index=SC_INDEX):
    return ImageFont.truetype(path, size, index=index)


def rounded(draw, box, r, fill):
    draw.rounded_rectangle(box, radius=r, fill=fill)


def vgrad(size, stops):
    """竖向渐变（stops: [(pos0..1, (r,g,b,a)), ...]）"""
    w, h = size
    grad = Image.new('RGBA', (1, h))
    px = grad.load()
    for y in range(h):
        t = y / max(1, h - 1)
        for i in range(len(stops) - 1):
            p0, c0 = stops[i]
            p1, c1 = stops[i + 1]
            if p0 <= t <= p1:
                k = (t - p0) / max(1e-6, p1 - p0)
                px[0, y] = tuple(int(c0[j] + (c1[j] - c0[j]) * k) for j in range(4))
                break
    return grad.resize((w, h), Image.NEAREST)


def text_with_shadow(draw, xy, text, fnt, fill, shadow=(0, 0, 0, 110), dy=6, blur=False):
    x, y = xy
    draw.text((x + 2, y + dy), text, font=fnt, fill=shadow)
    draw.text((x, y), text, font=fnt, fill=fill)


def compose(src, out, crop_top, crop_bottom, size=(1080, 1920), title_scale=1.0, tag=True):
    base = Image.open(src).convert('RGB')
    box = (0, crop_top, base.width, crop_bottom)
    shot = base.crop(box).resize(size, Image.LANCZOS)
    W, H = size

    canvas = Image.new('RGBA', size)
    canvas.paste(shot, (0, 0))

    # 顶部压暗，让标题压在看台上也读得清
    scrim = vgrad(size, [
        (0.00, (9, 26, 52, 214)),
        (0.18, (9, 26, 52, 168)),
        (0.36, (9, 26, 52, 70)),
        (0.52, (9, 26, 52, 0)),
    ])
    canvas.alpha_composite(scrim)

    # 底部极轻的青色氛围光，压住球场草的饱和度
    bottom = vgrad(size, [
        (0.72, (6, 40, 62, 0)),
        (1.00, (6, 40, 62, 96)),
    ])
    canvas.alpha_composite(bottom)

    draw = ImageDraw.Draw(canvas)

    # ---- 标题 ----
    t_size = int(146 * title_scale)
    f_title = font(BOLD, t_size)
    f_sub = font(REG, int(44 * title_scale))
    f_tag = font(BOLD, int(38 * title_scale))

    # 半透明元素单独一层再合成，直接画在 RGBA 上会丢掉 alpha 混合
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    lay = ImageDraw.Draw(layer)

    x = 78
    y = 112
    # 线上小标
    pill_text = '3D 点球射门'
    f_pill = font(BOLD, 32)
    tw = lay.textlength(pill_text, font=f_pill)
    rounded(lay, (x, y, x + tw + 46, y + 56), 28, (255, 255, 255, 54))
    lay.text((x + 23, y + 10), pill_text, font=f_pill, fill=(255, 255, 255, 242))

    y += 88
    text_with_shadow(lay, (x, y), '决胜一脚', f_title, (255, 255, 255, 255), dy=8)

    y += t_size + 52
    text_with_shadow(lay, (x + 6, y), '点球射门 · 20 关挑战 · 60 秒限时', f_sub, (255, 214, 140, 255), dy=5)

    canvas.alpha_composite(layer)

    canvas.convert('RGB').save(out, 'PNG', optimize=True)
    print('saved', out, canvas.size)


HERE = os.path.dirname(os.path.abspath(__file__))

if __name__ == '__main__':
    # 底图：tools/cover-base-frame.png（互动内容 feed 场景进球瞬间的实拍帧，DPR 2）
    src = os.path.join(HERE, 'cover-base-frame.png')
    # 9:16 主封面：裁掉顶部得分条，保留看台、扑救、足球、进球飘字与完整主入口
    compose(src, os.path.join(HERE, 'cover-9x16.png'), 283, 1670)
    # 3:4 备用：构图更紧，只留球门与扑救
    compose(src, os.path.join(HERE, 'cover-3x4.png'), 300, 1233, size=(1080, 1440), title_scale=0.86)
