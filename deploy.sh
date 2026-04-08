#!/bin/bash

# ============================================
# Restaurant POS - DigitalOcean Deployment Script
# ============================================
# This script sets up a fresh Ubuntu server with
# Docker, configures SSL, and deploys the app.
# ============================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log() { echo -e "${GREEN}[INFO]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    error "Please run as root (sudo ./deploy.sh)"
fi

# ============================================
# Configuration - EDIT THESE VALUES
# ============================================
DOMAIN="${DOMAIN:-your-domain.com}"
EMAIL="${EMAIL:-your-email@example.com}"
APP_DIR="/opt/restaurant-pos"

# Stripe keys (set these as environment variables before running)
STRIPE_SECRET="${STRIPE_SECRET_KEY:-}"
STRIPE_WEBHOOK="${STRIPE_WEBHOOK_SECRET:-}"
STRIPE_PUBLISHABLE="${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:-}"

# ============================================
# Step 1: System Updates
# ============================================
log "Updating system packages..."
apt-get update && apt-get upgrade -y

# ============================================
# Step 2: Install Docker
# ============================================
if ! command -v docker &> /dev/null; then
    log "Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
    
    # Install Docker Compose plugin
    apt-get install -y docker-compose-plugin
else
    log "Docker already installed"
fi

# Start Docker
systemctl enable docker
systemctl start docker

# ============================================
# Step 3: Install Certbot for SSL
# ============================================
log "Installing Certbot..."
apt-get install -y certbot

# ============================================
# Step 4: Create application directory
# ============================================
log "Setting up application directory..."
mkdir -p $APP_DIR
mkdir -p $APP_DIR/ssl
mkdir -p $APP_DIR/data/postgres
mkdir -p $APP_DIR/data/redis

# ============================================
# Step 5: Generate secrets
# ============================================
log "Generating secrets..."
NEXTAUTH_SECRET=$(openssl rand -base64 32)
POSTGRES_PASSWORD=$(openssl rand -base64 16 | tr -dc 'a-zA-Z0-9')

# ============================================
# Step 6: Create production docker-compose
# ============================================
log "Creating Docker Compose configuration..."
cat > $APP_DIR/docker-compose.yml << EOF
version: '3.8'

services:
  app:
    image: ghcr.io/your-username/restaurant-pos:latest
    # Or build locally:
    # build:
    #   context: .
    #   dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:${POSTGRES_PASSWORD}@db:5432/restaurant_pos
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - NEXTAUTH_URL=https://${DOMAIN}
      - NEXT_PUBLIC_APP_URL=https://${DOMAIN}
      - STRIPE_SECRET_KEY=${STRIPE_SECRET}
      - STRIPE_WEBHOOK_SECRET=${STRIPE_WEBHOOK}
      - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${STRIPE_PUBLISHABLE}
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_started
    restart: unless-stopped
    networks:
      - app-network

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: restaurant_pos
    volumes:
      - ./data/postgres:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5
    restart: unless-stopped
    networks:
      - app-network

  redis:
    image: redis:7-alpine
    volumes:
      - ./data/redis:/data
    restart: unless-stopped
    networks:
      - app-network

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
      - ./certbot:/var/www/certbot:ro
    depends_on:
      - app
    restart: unless-stopped
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
EOF

# ============================================
# Step 7: Copy nginx config
# ============================================
log "Copying nginx configuration..."
# You should copy nginx.conf from your repo here
# For now, we'll create a basic one

cat > $APP_DIR/nginx.conf << 'NGINXEOF'
events {
    worker_connections 1024;
}

http {
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=general:10m rate=30r/s;

    upstream nextjs {
        server app:3000;
        keepalive 64;
    }

    server {
        listen 80;
        server_name _;
        
        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }
        
        location / {
            return 301 https://\$host\$request_uri;
        }
    }

    server {
        listen 443 ssl http2;
        server_name _;

        ssl_certificate /etc/nginx/ssl/fullchain.pem;
        ssl_certificate_key /etc/nginx/ssl/privkey.pem;
        ssl_session_timeout 1d;
        ssl_session_cache shared:SSL:50m;
        ssl_protocols TLSv1.2 TLSv1.3;

        add_header Strict-Transport-Security "max-age=63072000" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;

        gzip on;
        gzip_types text/plain text/css application/json application/javascript;

        location /api/ {
            limit_req zone=api burst=20 nodelay;
            proxy_pass http://nextjs;
            proxy_http_version 1.1;
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }

        location / {
            limit_req zone=general burst=50 nodelay;
            proxy_pass http://nextjs;
            proxy_http_version 1.1;
            proxy_set_header Upgrade \$http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
            proxy_cache_bypass \$http_upgrade;
        }
    }
}
NGINXEOF

# ============================================
# Step 8: Obtain SSL Certificate
# ============================================
log "Obtaining SSL certificate for ${DOMAIN}..."
mkdir -p $APP_DIR/certbot

# Stop any existing services on port 80
docker compose -f $APP_DIR/docker-compose.yml down 2>/dev/null || true

certbot certonly --standalone \
    --non-interactive \
    --agree-tos \
    --email $EMAIL \
    --domains $DOMAIN \
    --cert-path $APP_DIR/ssl/fullchain.pem \
    --key-path $APP_DIR/ssl/privkey.pem || {
    warn "SSL certificate generation failed. Using self-signed for now."
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout $APP_DIR/ssl/privkey.pem \
        -out $APP_DIR/ssl/fullchain.pem \
        -subj "/CN=$DOMAIN"
}

# Copy Let's Encrypt certs if they exist
if [ -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem $APP_DIR/ssl/
    cp /etc/letsencrypt/live/$DOMAIN/privkey.pem $APP_DIR/ssl/
fi

# ============================================
# Step 9: Setup auto-renewal
# ============================================
log "Setting up SSL auto-renewal..."
cat > /etc/cron.d/certbot-renewal << EOF
0 0 1 * * root certbot renew --quiet && cp /etc/letsencrypt/live/$DOMAIN/*.pem $APP_DIR/ssl/ && docker compose -f $APP_DIR/docker-compose.yml restart nginx
EOF

# ============================================
# Step 10: Configure firewall
# ============================================
log "Configuring firewall..."
ufw allow 22/tcp   # SSH
ufw allow 80/tcp   # HTTP
ufw allow 443/tcp  # HTTPS
ufw --force enable

# ============================================
# Step 11: Start the application
# ============================================
log "Starting the application..."
cd $APP_DIR
docker compose pull
docker compose up -d

# Wait for services to start
log "Waiting for services to start..."
sleep 10

# Run database migrations
log "Running database migrations..."
docker compose exec -T app npx prisma db push

# Seed initial data
log "Seeding database..."
docker compose exec -T app npm run db:seed

# ============================================
# Step 12: Create management scripts
# ============================================
log "Creating management scripts..."

# Status script
cat > $APP_DIR/status.sh << 'EOF'
#!/bin/bash
cd /opt/restaurant-pos
docker compose ps
echo ""
echo "Logs (last 50 lines):"
docker compose logs --tail=50
EOF
chmod +x $APP_DIR/status.sh

# Restart script
cat > $APP_DIR/restart.sh << 'EOF'
#!/bin/bash
cd /opt/restaurant-pos
docker compose restart
EOF
chmod +x $APP_DIR/restart.sh

# Update script
cat > $APP_DIR/update.sh << 'EOF'
#!/bin/bash
cd /opt/restaurant-pos
docker compose pull
docker compose up -d
docker compose exec -T app npx prisma db push
echo "Update complete!"
EOF
chmod +x $APP_DIR/update.sh

# Backup script
cat > $APP_DIR/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/opt/restaurant-pos/backups"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
docker compose exec -T db pg_dump -U postgres restaurant_pos > $BACKUP_DIR/db_$DATE.sql
gzip $BACKUP_DIR/db_$DATE.sql

# Keep only last 7 days of backups
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup saved to $BACKUP_DIR/db_$DATE.sql.gz"
EOF
chmod +x $APP_DIR/backup.sh

# Add daily backup cron job
echo "0 2 * * * root $APP_DIR/backup.sh" > /etc/cron.d/restaurant-pos-backup

# ============================================
# Done!
# ============================================
echo ""
echo "============================================"
echo -e "${GREEN}Deployment Complete!${NC}"
echo "============================================"
echo ""
echo "Your Restaurant POS is now running at:"
echo -e "  ${GREEN}https://${DOMAIN}${NC}"
echo ""
echo "Admin login:"
echo "  Email: admin@demo.com"
echo "  Password: admin123"
echo ""
echo "Management commands:"
echo "  Status:  $APP_DIR/status.sh"
echo "  Restart: $APP_DIR/restart.sh"
echo "  Update:  $APP_DIR/update.sh"
echo "  Backup:  $APP_DIR/backup.sh"
echo ""
echo "Important: Change the admin password after first login!"
echo "============================================"
