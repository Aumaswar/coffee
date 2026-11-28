# COFFEE FM

A personal interactive music player built with React, Vite, Tailwind CSS, HTML5 Audio, and the Web Speech API.

## Adding Real Songs & Artwork

1. Drop audio files (`.mp3`, `.m4a`, `.ogg`, `.wav`) into `public/audio/radiohead/album-1/`, `album-2/`, `album-3/`, `album-4/` (or any subfolder under `public/audio/`).
2. Drop real album covers into `public/images/albums/`.
3. Update `src/config/musicLibrary.js` with the album details, artwork paths, track titles, and audio paths.

## Customizing the Secret Cat Easter Egg

1. Place your custom cat image inside `public/images/cat/`.
2. Update `catImage`, `panelTitle`, `message`, `signOff`, and speech settings in `src/config/easterEggConfig.js`.

## Development & Netlify Deployment

```bash
npm install
npm run dev
npm run build
```

Deploy the `dist/` folder directly to Netlify (or connect the repo — `netlify.toml` is included).
