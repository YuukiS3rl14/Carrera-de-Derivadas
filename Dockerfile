FROM ghcr.io/nginx/nginx-unprivileged:1.30-alpine@sha256:b21a4fb0c5ab736b3f6f6f268d1b99880a1e5b3d45bab58791280ec317aaa25d

COPY nginx.conf /etc/nginx/conf.d/default.conf
WORKDIR /usr/share/nginx/html/carrera
COPY index.html style.css script.js problems.js geogebra.js ./
COPY audio/ ./audio/

EXPOSE 8080
