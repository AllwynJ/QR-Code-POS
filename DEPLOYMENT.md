# DigitalOcean Deployment Guide

This guide walks you through deploying the Restaurant QR Ordering System on a DigitalOcean Droplet.

## Prerequisites

1. A DigitalOcean account
2. A domain name pointed to your server
3. Stripe account with API keys

## Estimated Costs

| Resource | Monthly Cost |
|----------|--------------|
| Droplet (4GB RAM) | $24 |
| Managed Database (optional) | $15 |
| **Total** | **$24-39** |

---

## Step 1: Create a Droplet

1. Log into [DigitalOcean](https://cloud.digitalocean.com)
2. Click **Create** → **Droplets**
3. Choose:
   - **Image**: Ubuntu 22.04 LTS
   - **Plan**: Basic → Regular → $24/mo (4GB RAM, 2 vCPUs, 80GB SSD)
   - **Region**: Choose closest to your restaurant
   - **Authentication**: SSH Key (recommended) or Password
4. Click **Create Droplet**

## Step 2: Point Your Domain

1. Get your Droplet's IP address from the dashboard
2. In your domain registrar (GoDaddy, Namecheap, etc.), add:
   - **A Record**: `@` → Your Droplet IP
   - **A Record**: `www` → Your Droplet IP
3. Wait for DNS propagation (5-30 minutes)

## Step 3: Connect to Your Server

```bash
ssh root@your-droplet-ip
```

## Step 4: Upload the Code

Option A: Clone from Git (if you've pushed to a repository)
```bash
git clone https://github.com/your-username/restaurant-pos.git /opt/restaurant-pos
cd /opt/restaurant-pos
```

Option B: Copy files using SCP (from your local machine)
```bash
scp -r /Users/allwyn/Developer/POS/* root@your-droplet-ip:/opt/restaurant-pos/
```

## Step 5: Configure Environment

```bash
cd /opt/restaurant-pos

# Copy the example environment file
cp .env.example .env

# Edit with your settings
nano .env
```

**Required settings:**
```env
# Generate a secure secret
NEXTAUTH_SECRET="run-this: openssl rand -base64 32"

# Your domain
NEXTAUTH_URL="https://your-domain.com"
NEXT_PUBLIC_APP_URL="https://your-domain.com"

# Stripe keys from dashboard.stripe.com
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
```

## Step 6: Run the Deployment Script

```bash
# Make the script executable
chmod +x deploy.sh

# Set your domain and email
export DOMAIN="your-domain.com"
export EMAIL="your-email@example.com"

# Set Stripe keys
export STRIPE_SECRET_KEY="sk_live_..."
export STRIPE_WEBHOOK_SECRET="whsec_..."
export NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."

# Run deployment
./deploy.sh
```

The script will:
- Install Docker
- Set up PostgreSQL and Redis
- Configure Nginx with SSL
- Start the application
- Create management scripts

## Step 7: Configure Stripe Webhook

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/webhooks)
2. Click **Add endpoint**
3. Enter: `https://your-domain.com/api/payments/webhook`
4. Select events:
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `payment_intent.payment_failed`
   - `charge.refunded`
5. Copy the webhook secret and update your `.env` file:
   ```bash
   nano /opt/restaurant-pos/.env
   # Update STRIPE_WEBHOOK_SECRET
   
   # Restart the app
   /opt/restaurant-pos/restart.sh
   ```

---

## Post-Deployment

### Change Admin Password

1. Login at `https://your-domain.com/admin/login`
2. Default: `admin@demo.com` / `admin123`
3. Go to Settings → Change Password (or we can add this feature)

### Generate Table QR Codes

1. Go to Admin → Tables
2. Add your tables (number, section, capacity)
3. Click the QR icon to view/download/print QR codes

### Set Up Kitchen Display

1. On your kitchen tablet, open: `https://your-domain.com/kitchen`
2. Bookmark for quick access
3. Enable sound notifications for new orders

### Management Commands

```bash
# Check status
/opt/restaurant-pos/status.sh

# View logs
cd /opt/restaurant-pos && docker compose logs -f

# Restart services
/opt/restaurant-pos/restart.sh

# Update application
/opt/restaurant-pos/update.sh

# Manual backup
/opt/restaurant-pos/backup.sh
```

---

## Troubleshooting

### App won't start
```bash
# Check logs
docker compose logs app

# Common issues:
# - Database not ready: wait 30 seconds and restart
# - Missing env vars: check .env file
```

### SSL certificate issues
```bash
# Renew manually
certbot renew

# Copy new certs
cp /etc/letsencrypt/live/your-domain.com/*.pem /opt/restaurant-pos/ssl/

# Restart nginx
docker compose restart nginx
```

### Database issues
```bash
# Access database
docker compose exec db psql -U postgres restaurant_pos

# Reset database (WARNING: deletes all data)
docker compose exec app npx prisma db push --force-reset
docker compose exec app npm run db:seed
```

### Performance issues
```bash
# Check resource usage
docker stats

# If running out of memory, upgrade Droplet:
# DigitalOcean Dashboard → Droplet → Resize
```

---

## Backup & Restore

### Automatic Backups
Backups run daily at 2 AM. Find them in `/opt/restaurant-pos/backups/`

### Manual Backup
```bash
/opt/restaurant-pos/backup.sh
```

### Restore from Backup
```bash
# Stop app
docker compose stop app

# Restore database
gunzip -c /opt/restaurant-pos/backups/db_YYYYMMDD_HHMMSS.sql.gz | \
  docker compose exec -T db psql -U postgres restaurant_pos

# Start app
docker compose start app
```

---

## Security Checklist

- [ ] Changed default admin password
- [ ] Using HTTPS (SSL configured)
- [ ] Firewall enabled (ports 22, 80, 443 only)
- [ ] Regular backups configured
- [ ] Stripe webhook secret configured
- [ ] 2FA enabled for admin accounts

---

## Support

If you encounter issues:
1. Check the logs: `docker compose logs -f`
2. Verify environment variables in `.env`
3. Ensure DNS is properly configured
4. Check Stripe webhook is receiving events

For the thermal printer setup, we can configure that once you have the hardware (Epson TM-T20III recommended).
