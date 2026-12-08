FROM node:22-slim
WORKDIR /srv
ADD https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux ./yt-dlp
# yt-dlp necesita un runtime JS para YouTube; usamos el node de la imagen.
RUN chmod +x yt-dlp && echo "--js-runtimes node" > /etc/yt-dlp.conf
COPY package*.json ./
RUN npm ci --omit=dev
COPY *.js ./
CMD ["node", "index.js"]
