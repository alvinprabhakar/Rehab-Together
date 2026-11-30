FROM python:3.12-alpine
WORKDIR /app
COPY server.py .
COPY public ./public
USER 65534:65534
EXPOSE 8080
CMD ["python", "server.py"]
