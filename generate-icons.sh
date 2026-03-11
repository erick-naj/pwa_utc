#!/bin/bash

# Script para generar íconos PWA de diferentes tamaños
# Requiere ImageMagick: brew install imagemagick

# Crear un ícono base simple usando ImageMagick
convert -size 512x512 xc:none -fill "#4F46E5" -draw "roundrectangle 0,0 512,512 50,50" \
        -fill white -font "Helvetica-Bold" -pointsize 200 -gravity center -annotate +0+0 "📝" \
        /Users/erickivannajeracisneros/Desktop/go-pwa-app/static/icons/icon-512.png

# Generar otros tamaños
for size in 72 96 128 144 152 192 384; do
    convert /Users/erickivannajeracisneros/Desktop/go-pwa-app/static/icons/icon-512.png \
            -resize ${size}x${size} \
            /Users/erickivannajeracisneros/Desktop/go-pwa-app/static/icons/icon-${size}.png
done

echo "Íconos generados exitosamente"
