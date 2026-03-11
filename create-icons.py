#!/usr/bin/env python3
from PIL import Image, ImageDraw, ImageFont

sizes = [72, 96, 128, 144, 152, 192, 384, 512]

for size in sizes:
    img = Image.new('RGB', (size, size), color='#4F46E5')
    draw = ImageDraw.Draw(img)
    
    font_size = int(size * 0.6)
    try:
        font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', font_size)
    except:
        font = ImageFont.load_default()
    
    text = "T"
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    position = ((size - text_width) // 2, (size - text_height) // 2 - font_size // 6)
    
    draw.text(position, text, fill='white', font=font)
    img.save(f'static/icons/icon-{size}.png')
    print(f'✓ Ícono {size}x{size} creado')

print('\n✓ Todos los íconos generados')
