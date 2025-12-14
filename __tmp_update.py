from pathlib import Path
path = Path('components/PresetGallery.tsx')
text = path.read_text(encoding='utf-8')
old = '        <div className="relative aspect-square overflow-hidden">'
new = '        <div className="relative h-48 w-full overflow-hidden sm:aspect-square sm:h-auto">'
if old not in text:
    raise SystemExit('wrapper not found')
path.write_text(text.replace(old, new), encoding='utf-8')
