from pathlib import Path
import json
p=Path(__file__).parent
html=(p/'template.html').read_text()
for marker,name in [('/*STYLE*/','style.css'),('/*QUESTIONS*/','questions.js'),('/*APP*/','app.js')]:
    html=html.replace(marker,(p/name).read_text())
html=html.replace('/*FEATURES*/',(p/'features.js').read_text())
video_data=json.dumps(json.loads((p/'videos.json').read_text()),ensure_ascii=False).replace('<','\\u003c')
html=html.replace('/*VIDEOS*/',(p/'videos.js').read_text().replace('/*VIDEO_DATA*/',video_data))
html=html.replace('/*STYLEVIDEOS*/',(p/'videos.css').read_text())
html=html.replace('/*UIV2*/',(p/'ui-v2.js').read_text())
html=html.replace('/*STYLEV2*/',(p/'ui-v2.css').read_text())
(p/'index.html').write_text(html)
print(f'Built index.html: {len(html.encode())} bytes')
