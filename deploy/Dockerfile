# Minimal static server for the prebuilt game (~4 MB base image).
# Build:  docker build -t scoundrel .
# Run:    docker run -d --name scoundrel --restart unless-stopped -p 8080:8080 scoundrel
FROM busybox:1.37.0

COPY httpd.conf /etc/httpd.conf
COPY site/ /www/

# run as "nobody", no root needed on an unprivileged port
USER 65534:65534
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1

CMD ["httpd", "-f", "-p", "8080", "-h", "/www", "-c", "/etc/httpd.conf"]
