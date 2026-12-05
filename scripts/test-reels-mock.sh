#!/bin/bash
# Test script to create mock reels for local development
# DO NOT commit mock reels to main

set -e

echo "🎬 Creating mock reels for testing..."

# Create directories
mkdir -p src/content/reels
mkdir -p public/reels

# Mock reel 1
cat > src/content/reels/mock-reel-1.json << 'EOF'
{
  "id": "mock-reel-1",
  "permalink": "https://instagram.com/reel/mock1",
  "caption": "🏖️ Las mejores playas de Tailandia que debes visitar #Tailandia #Playas #Bangkok",
  "transcript": "Hola amigos, hoy os voy a enseñar las mejores playas de Tailandia. Comenzamos con Koh Phi Phi, una isla paradisíaca con aguas cristalinas. Luego visitamos Railay Beach en Krabi, perfecta para escalar. Y no podemos olvidar las islas Similan, ideales para bucear.",
  "timestamp": "2026-12-04T10:30:00+0000",
  "thumbnailPath": "/reels/mock-reel-1.webp"
}
EOF

cat > src/content/reels/mock-reel-2.json << 'EOF'
{
  "id": "mock-reel-2",
  "permalink": "https://instagram.com/reel/mock2",
  "caption": "📍 Cómo conseguir el visado de Tailandia paso a paso #Visado #Tailandia #Nomada",
  "transcript": "El visado de turista de Tailandia es muy fácil de conseguir. Para estancias de menos de 30 días, muchos países no necesitan visado previo. Para estancias más largas, puedes solicitar el visado de turista de 60 días en el consulado. También existe el nuevo visado de nómada digital que te permite quedarte hasta 180 días.",
  "timestamp": "2026-12-03T15:45:00+0000",
  "thumbnailPath": "/reels/mock-reel-2.webp"
}
EOF

# Create mock thumbnail images (1x1 pixel WebP placeholders)
# We'll use a base64 encoded 1x1 blue pixel
BLUE_PIXEL="UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAgA0JaQAA3AA/vuUAAA="

# Decode and save mock thumbnails
echo "$BLUE_PIXEL" | base64 -d > public/reels/mock-reel-1.webp
echo "$BLUE_PIXEL" | base64 -d > public/reels/mock-reel-2.webp

echo "✅ Created 2 mock reels"
echo ""
echo "⚠️  IMPORTANT: These are mock reels for testing only."
echo "    DO NOT commit them to main."
echo ""
echo "To test:"
echo "  npm run build"
echo "  npm run preview"
echo ""
echo "To clean up:"
echo "  rm -rf src/content/reels/mock-*.json public/reels/mock-*.webp"
