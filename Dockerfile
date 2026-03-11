# Build stage
FROM golang:1.21-alpine AS builder

WORKDIR /app

# Instalar dependencias necesarias
RUN apk add --no-cache gcc musl-dev sqlite-dev

# Copiar archivos de dependencias
COPY go.mod go.sum ./
RUN go mod download

# Copiar código fuente
COPY . .

# Compilar la aplicación
RUN CGO_ENABLED=1 GOOS=linux go build -a -installsuffix cgo -o main .

# Run stage
FROM alpine:latest

WORKDIR /root/

# Instalar dependencias de runtime
RUN apk --no-cache add ca-certificates sqlite-libs

# Copiar el binario compilado
COPY --from=builder /app/main .
COPY --from=builder /app/static ./static

# Exponer puerto
EXPOSE 8080

# Comando de inicio
CMD ["./main"]
