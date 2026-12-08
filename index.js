const express = require('express');
const axios = require('axios');
const cors = require('cors');
const YouTubeSearchApi = require('youtube-search-api');
const YTDlpWrap = require('yt-dlp-wrap').default;
const ffmpegPath = require('ffmpeg-static');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { analyzeTuning } = require('./tuning');

const YTDLP = path.join(__dirname, process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
const COOKIES = process.env.COOKIES_PATH || path.join(__dirname, 'cookies.txt');
const ytdlpReady = fs.existsSync(YTDLP) ? Promise.resolve() : YTDlpWrap.downloadFromGithub(YTDLP);
ytdlpReady.catch(e => console.error('[yt-dlp] no se pudo descargar el binario:', e.message || e.statusCode));
const isVideoId = id => /^[\w-]{11}$/.test(id); // evita inyectar argumentos a yt-dlp

async function audioStream(id, format = 'bestaudio[ext=m4a]/bestaudio') {
    await ytdlpReady;
    const args = ['-f', format, '-o', '-', '--no-playlist', '--quiet'];
    if (fs.existsSync(COOKIES)) args.push('--cookies', COOKIES);
    const proc = spawn(YTDLP, [...args, '--', id]);
    proc.stderr.on('data', d => console.error(`[yt-dlp ${id}] ${d}`));
    return proc;
}

const cleanTitle = t => t.replace(/\(.*?\)|\[.*?\]|official|video|audio|lyrics?/gi, '').trim();

const app = express();
app.use(cors());
app.use(express.json());

// --- RUTA DE INICIO (RESTABLECIDA) ---
app.get('/', (req, res) => {
    res.send(`
        <div style="background-color: #121212; color: white; height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
            <div style="padding: 40px; border-radius: 20px; background-color: #1E1E1E; text-align: center; border: 2px solid #1DB954; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
                <h1 style="color: #1DB954; font-size: 3rem; margin-bottom: 10px;">🐾 SpotiVet</h1>
                <p style="font-size: 1.2rem; color: #B3B3B3;">Servidor de Búsqueda y Letras Sincronizadas</p>
                <div style="margin-top: 30px; display: inline-block; padding: 10px 25px; background-color: #1DB954; color: black; border-radius: 50px; font-weight: bold; letter-spacing: 1px;">
                    STATUS: ONLINE 🚀
                </div>
                <p style="margin-top: 20px; font-size: 0.9rem; color: #555;">Conectado desde la red de SpotiVet App</p>
            </div>
        </div>
    `);
});

// --- BUSCADOR ---
app.get('/search', async (req, res) => {
    try {
        const { q } = req.query;
        console.log(`[BUSQUEDA] Consultando: ${q}`);
        const results = await YouTubeSearchApi.GetListByKeyword(q, false, 10);
        const songs = results.items
            .filter(item => item.type === 'video')
            .map(item => ({
                id: item.id,
                title: item.title,
                artist: item.channelTitle || 'Artista',
                duration: item.length?.simpleText || '0:00',
                thumbnail: item.thumbnail?.thumbnails[0]?.url || ''
            }));
        res.json(songs);
    } catch (err) {
        res.status(500).json({ error: 'Error en el buscador' });
    }
});

// --- LETRAS ---
app.get('/lyrics', async (req, res) => {
    try {
        const { title, artist } = req.query;
        const response = await axios.get('https://lrclib.net/api/search', {
            params: { q: `${cleanTitle(title)} ${artist}` }
        });
        const match = response.data.find(m => m.syncedLyrics) || response.data[0];
        if (match) {
            res.json({ lyrics: match.syncedLyrics || match.plainLyrics });
        } else {
            res.status(404).json({ error: 'Letra no encontrada' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Error obteniendo letra' });
    }
});

// --- AUDIO (streaming y descarga offline) ---
app.get('/audio/:id', async (req, res) => {
    const { id } = req.params;
    if (!isVideoId(id)) return res.status(400).json({ error: 'ID inválido' });
    const proc = await audioStream(id);
    res.set('Content-Type', 'audio/mp4');
    proc.stdout.pipe(res);
    proc.on('close', code => { if (code && !res.headersSent) res.status(502).end(); });
    req.on('close', () => proc.kill());
});

// --- COVER OFICIAL (iTunes Search API) ---
app.get('/cover', async (req, res) => {
    try {
        const { title, artist = '' } = req.query;
        const { data } = await axios.get('https://itunes.apple.com/search', {
            params: { term: `${cleanTitle(title)} ${artist.replace(/vevo|- topic/gi, '')}`, entity: 'song', limit: 1 }
        });
        const song = data.results[0];
        if (!song) return res.status(404).json({ error: 'Cover no encontrado' });
        res.json({
            cover: song.artworkUrl100.replace('100x100bb', '600x600bb'),
            title: song.trackName,
            artist: song.artistName
        });
    } catch (err) {
        res.status(500).json({ error: 'Error obteniendo cover' });
    }
});

// --- AFINACIÓN (432 / 440 Hz) ---
const tuningCache = new Map(); // shortcut: en memoria, se pierde al reiniciar; pasar a BD si importa
app.get('/tuning/:id', async (req, res) => {
    const { id } = req.params;
    if (!isVideoId(id)) return res.status(400).json({ error: 'ID inválido' });
    if (tuningCache.has(id)) return res.json(tuningCache.get(id));
    const SR = 22050;
    const yt = await audioStream(id, 'bestaudio[ext=webm]/bestaudio'); // webm se decodifica bien desde un pipe
    // Solo 90 s desde el segundo 30 para no analizar intros.
    const ff = spawn(ffmpegPath, ['-ss', '30', '-i', 'pipe:0', '-t', '90', '-ac', '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1']);
    yt.stdout.pipe(ff.stdin);
    ff.stdin.on('error', () => {}); // ffmpeg cierra stdin al llegar a -t
    const chunks = [];
    ff.stdout.on('data', c => chunks.push(c));
    ff.on('close', () => {
        yt.kill();
        const buf = Buffer.concat(chunks);
        if (buf.length < SR * 4 * 5) return res.status(502).json({ error: 'No se pudo obtener el audio' });
        const samples = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length - buf.length % 4));
        const result = analyzeTuning(samples, SR);
        tuningCache.set(id, result);
        res.json(result);
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SpotiVet Backend v6 (Hybrid Ready) en puerto ${PORT}`);
});