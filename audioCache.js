const fs = require('fs');
const path = require('path');

// Guarda cada canción completa en disco para poder servirla con rangos (adelantar/retroceder).
function createAudioCache(dir, download) {
    fs.mkdirSync(dir, { recursive: true });
    const pending = new Map();
    // shortcut: sin límite de tamaño; borrar los más viejos si el disco del servidor se llena.
    function ensure(id) {
        const file = path.join(dir, `${id}.m4a`);
        if (fs.existsSync(file)) return Promise.resolve(file);
        if (!pending.has(id)) {
            const tmp = `${file}.dl`; // no ".part": yt-dlp lo quita y renombra el archivo él mismo
            const job = download(id, tmp)
                .then(() => { fs.renameSync(tmp, file); return file; })
                .catch(err => { fs.rmSync(tmp, { force: true }); throw err; })
                .finally(() => pending.delete(id));
            pending.set(id, job);
        }
        return pending.get(id);
    }
    return { ensure };
}

module.exports = { createAudioCache };
