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
const { moodFromAudio } = require('./mood');
const { createAudioCache } = require('./audioCache');
const { alignOffset } = require('./sync');

const YTDLP = path.join(__dirname, process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
const COOKIES = process.env.COOKIES_PATH || path.join(__dirname, 'cookies.txt');
const ytdlpReady = fs.existsSync(YTDLP) ? Promise.resolve() : YTDlpWrap.downloadFromGithub(YTDLP);
ytdlpReady.catch(e => console.error('[yt-dlp] no se pudo descargar el binario:', e.message || e.statusCode));
const isVideoId = id => /^[\w-]{11}$/.test(id); // evita inyectar argumentos a yt-dlp

const CACHE = process.env.CACHE_DIR || path.join(__dirname, 'cache');
const audioCache = createAudioCache(CACHE, async (id, tmp) => {
    await ytdlpReady;
    const args = ['-f', 'bestaudio[ext=m4a]/bestaudio', '-o', tmp, '--no-part', '--no-playlist', '--quiet'];
    if (fs.existsSync(COOKIES)) {
        // yt-dlp reescribe el archivo de cookies; el Secret File de Render es de solo lectura.
        const copy = path.join(CACHE, 'cookies.txt');
        if (!fs.existsSync(copy)) fs.copyFileSync(COOKIES, copy);
        args.push('--cookies', copy);
    }
    await new Promise((resolve, reject) => {
        const proc = spawn(YTDLP, [...args, '--', id]);
        proc.stderr.on('data', d => console.error(`[yt-dlp ${id}] ${d}`));
        proc.on('error', reject);
        proc.on('close', code => (code === 0 && fs.existsSync(tmp) ? resolve() : reject(new Error(`yt-dlp salió con ${code}`))));
    });
});

// Decodifica a PCM mono float32: `t` segundos (null = hasta el final) desde el segundo `ss`.
function decode(file, ss, sr, t = 90) {
    return new Promise((resolve, reject) => {
        const len = t ? ['-t', String(t)] : [];
        const ff = spawn(ffmpegPath, ['-ss', String(ss), '-i', file, ...len, '-ac', '1', '-ar', String(sr), '-f', 'f32le', 'pipe:1']);
        const chunks = [];
        ff.stdout.on('data', c => chunks.push(c));
        ff.on('error', reject);
        ff.on('close', () => {
            const buf = Buffer.concat(chunks);
            resolve(new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length - buf.length % 4)));
        });
    });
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
// La letra sincronizada está cronometrada para la versión de estudio. Si el video dura distinto
// (intro, outro), se busca la versión oficial y se comparan sus subidas de volumen para medir el desfase.
const LYRICS_FILE = path.join(CACHE, 'lyrics.json');
const lyricsCache = fs.existsSync(LYRICS_FILE) ? JSON.parse(fs.readFileSync(LYRICS_FILE, 'utf8')) : {};
const toSeconds = d => d.split(':').reduce((a, x) => a * 60 + +x, 0);

async function officialId(title, artist, seconds, skip) {
    const r = await YouTubeSearchApi.GetListByKeyword(`${artist} ${title} audio`, false, 10);
    return r.items.find(i => i.type === 'video' && i.id !== skip && i.length?.simpleText
        && Math.abs(toSeconds(i.length.simpleText) - seconds) <= 2)?.id;
}

app.get('/lyrics', async (req, res) => {
    try {
        const { title, artist, id } = req.query;
        const vid = isVideoId(id || '') ? id : null;
        if (vid && lyricsCache[vid]) return res.json(lyricsCache[vid]);
        const { data } = await axios.get('https://lrclib.net/api/search', {
            params: { q: `${cleanTitle(title)} ${artist}` }
        });
        const synced = data.filter(m => m.syncedLyrics);
        if (!synced.length || !vid) {
            const m = synced[0] || data[0];
            return m ? res.json({ lyrics: m.syncedLyrics || m.plainLyrics, offset: 0 }) : res.status(404).json({ error: 'Letra no encontrada' });
        }
        const SR = 4000;
        const video = await decode(await audioCache.ensure(vid), 0, SR, null);
        const seconds = video.length / SR;
        // Entre versiones de la misma letra, la de duración más parecida al audio.
        const match = synced.reduce((a, b) => (Math.abs(b.duration - seconds) < Math.abs(a.duration - seconds) ? b : a));
        let offset = 0, sure = true;
        if (Math.abs(seconds - match.duration) > 1.5) {
            try {
                const off = await officialId(cleanTitle(title), artist, match.duration, vid);
                if (off) offset = alignOffset(video, await decode(await audioCache.ensure(off), 0, SR, null), SR);
            } catch (e) { sure = false; } // no se guarda: se reintenta la próxima vez
        }
        const result = { lyrics: match.syncedLyrics, offset };
        if (sure) { lyricsCache[vid] = result; fs.writeFileSync(LYRICS_FILE, JSON.stringify(lyricsCache)); }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: 'Error obteniendo letra' });
    }
});

// --- AUDIO (streaming con rangos y descarga offline) ---
app.get('/audio/:id', async (req, res) => {
    const { id } = req.params;
    if (!isVideoId(id)) return res.status(400).json({ error: 'ID inválido' });
    try {
        res.sendFile(await audioCache.ensure(id), { headers: { 'Content-Type': 'audio/mp4' } });
    } catch (err) {
        res.status(502).json({ error: 'No se pudo obtener el audio' });
    }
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

// --- ANÁLISIS: afinación (432 / 440 Hz) y mood ---
const ANALYSIS_FILE = path.join(CACHE, 'analysis.json');
const analyses = fs.existsSync(ANALYSIS_FILE) ? JSON.parse(fs.readFileSync(ANALYSIS_FILE, 'utf8')) : {};

app.get('/analysis/:id', async (req, res) => {
    const { id } = req.params;
    if (!isVideoId(id)) return res.status(400).json({ error: 'ID inválido' });
    if (analyses[id]) return res.json(analyses[id]);
    const SR = 22050;
    try {
        const file = await audioCache.ensure(id);
        let samples = await decode(file, 30, SR);
        if (samples.length < SR * 5) samples = await decode(file, 0, SR); // canción corta
        if (samples.length < SR * 5) return res.status(502).json({ error: 'Audio demasiado corto' });
        const result = { ...analyzeTuning(samples, SR), mood: moodFromAudio(samples, SR) };
        analyses[id] = result;
        fs.writeFileSync(ANALYSIS_FILE, JSON.stringify(analyses));
        res.json(result);
    } catch (err) {
        res.status(502).json({ error: 'No se pudo obtener el audio' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SpotiVet Backend v6 (Hybrid Ready) en puerto ${PORT}`);
});