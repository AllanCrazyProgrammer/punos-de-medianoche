"""Deja las fotos del emulador en el registro, chicas y en base64, para verlas sin bajar nada."""
import base64, glob, io
from PIL import Image
for f in sorted(glob.glob('fotos/*.png')):
    try: i = Image.open(f).convert('RGB')
    except Exception as e: print('FOTO', f, e); continue
    i.thumbnail((640, 640)); b = io.BytesIO(); i.save(b, 'JPEG', quality=60); print('FOTO', f, i.size, base64.b64encode(b.getvalue()).decode())
