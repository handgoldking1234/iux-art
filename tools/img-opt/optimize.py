#!/usr/bin/env python3
"""사진 용량 줄이기: 각 페이지에서 사진이 실제로 보이는 크기를 재서, 그 크기에 맞춘 webp를 만들고 <img src>를 바꾼다.
원본(jpg·png)은 그대로 둔다(크게 보기·공유 미리보기·메일용). 여러 번 돌려도 안전하다.
사용: python3 tools/img-opt/optimize.py [페이지 …]   (없으면 전체)   /   --check 는 깨진 사진만 검사
"""
import sys, os, re, glob, math, subprocess, time, json
from PIL import Image, ImageOps
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public')
ROOT = os.path.normpath(ROOT); PORT = 8791
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
IMG = re.compile(r'<img\b[^>]*>', re.I)
SRC = re.compile(r'\bsrc="([^"]+)"')
WDIR = re.compile(r'^(.*/)?w/([^/]+)-(\d+)\.webp$')

def pages(args):
    if args: return [os.path.relpath(os.path.abspath(a), ROOT) if os.path.exists(a) else a for a in args]
    ps = glob.glob('*.html', root_dir=ROOT) + glob.glob('story/*.html', root_dir=ROOT)
    for d in ('opal', 'dalhae', 'eunseo'): ps += glob.glob(d + '/**/*.html', root_dir=ROOT, recursive=True)
    return sorted(ps)

def orig_of(page, src):
    """src → (원본 파일 절대경로, src에서 파일명 앞부분) 또는 None"""
    s = src.split('?')[0]
    if s.startswith(('http:', 'https:', 'data:', '//')): return None
    m = WDIR.match(s)
    if m:
        pre, name = m.group(1) or '', m.group(2)
    else:
        if not s.lower().endswith(('.jpg', '.jpeg', '.png')): return None
        pre, name = os.path.split(s); pre = pre + '/' if pre else ''
        name = os.path.splitext(name)[0]
    base = ROOT if pre.startswith('/') else os.path.join(ROOT, os.path.dirname(page))
    for ext in ('.jpg', '.jpeg', '.png', '.JPG', '.PNG'):
        f = os.path.normpath(os.path.join(base, pre.lstrip('/') if pre.startswith('/') else pre, name + ext))
        if os.path.isfile(f): return f, pre, name
    return None

def measure(br, page):
    need = {}
    for w, h, k in ((1440, 900, 1.5), (390, 844, 2)):
        pg = br.new_page(viewport={'width': w, 'height': h})
        pg.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url and '/api/' not in r.request.url else r.abort())
        try:
            pg.goto(f'http://localhost:{PORT}/{page}', wait_until='domcontentloaded', timeout=20000); pg.wait_for_timeout(500)
            rows = pg.evaluate("[...document.images].map(i=>[i.getAttribute('src'), i.getBoundingClientRect().width])")
        except Exception as e:
            rows = []; print('  ! 측정 실패', page, str(e)[:60])
        pg.close()
        for s, cw in rows:
            if s: need[s] = max(need.get(s, 0), cw * k)
    return need

def make(f, target):
    out_dir = os.path.join(os.path.dirname(f), 'w'); os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, f'{os.path.splitext(os.path.basename(f))[0]}-{target}.webp')
    if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(f):
        im = ImageOps.exif_transpose(Image.open(f)); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
        if im.width > target: im = im.resize((target, round(im.height * target / im.width)), Image.LANCZOS)
        im.save(out, 'WEBP', quality=74, method=6)
    return out

def run(args):
    tot_o = tot_n = changed = 0
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=CHROME)
        for page in pages(args):
            path = os.path.join(ROOT, page); html = open(path, encoding='utf-8').read()
            if '<img' not in html: continue
            need = measure(br, page); rep = {}
            for tag in IMG.findall(html):
                m = SRC.search(tag)
                if not m or m.group(1) in rep: continue
                src = m.group(1); o = orig_of(page, src)
                if not o: continue
                f, pre, name = o
                if os.path.getsize(f) < 15000: continue
                ow = Image.open(f).width; n = need.get(src, 0) or 800
                target = min(ow, max(160, math.ceil(n / 40) * 40))
                out = make(f, target)
                if os.path.getsize(out) > os.path.getsize(f) * 0.9: continue
                new = f'{pre}w/{os.path.basename(out)}'
                tot_o += os.path.getsize(f); tot_n += os.path.getsize(out)
                if new != src: rep[src] = new
            if rep:
                def sub(mt):
                    t = mt.group(0); m = SRC.search(t)
                    return t.replace(f'src="{m.group(1)}"', f'src="{rep[m.group(1)]}"', 1) if m and m.group(1) in rep else t
                html2 = IMG.sub(sub, html)
                for a, b in rep.items(): html2 = html2.replace(f'--img:url({a})', f'--img:url({b})')
                if '/' not in page: html2 = html2.replace('--img:url(images/', '--img:url(/images/')  # CSS 변수 속 주소는 css 폴더 기준이라 / 로 시작해야 함
                open(path, 'w', encoding='utf-8').write(html2); changed += 1
                print(f'{page}: 사진 {len(rep)}장')
        br.close()
    print(f'바꾼 페이지 {changed}개 · 페이지에서 쓰는 사진 {tot_o/1e6:.1f}MB → {tot_n/1e6:.1f}MB')

def check(args):
    bad = 0
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=CHROME); pg = br.new_page(viewport={'width': 1280, 'height': 900})
        pg.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url and '/api/' not in r.request.url else r.abort())
        for page in pages(args):
            miss = []
            h = lambda r: miss.append(r.url) if r.status >= 400 and re.search(r'\.(webp|jpe?g|png)(\?|$)', r.url) else None
            pg.on('response', h)
            pg.goto(f'http://localhost:{PORT}/{page}', wait_until='domcontentloaded'); pg.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); pg.wait_for_timeout(700)
            pg.remove_listener('response', h)
            if miss: bad += len(miss); print('깨진 사진', page, miss[:3])
        br.close()
    print('깨진 사진', bad, '개')

if __name__ == '__main__':
    a = sys.argv[1:]; chk = '--check' in a; a = [x for x in a if x != '--check']
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try: (check if chk else run)(a)
    finally: srv.terminate()
