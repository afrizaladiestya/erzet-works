# Panduan Deploy ke Server STB (Nginx + PHP-FPM)

Proyek ini berisi aplikasi siap pakai untuk `erzetworks.com`:
- `ludo/` → `https://erzetworks.com/ludo/` (Ludo Multiplayer dinamis 2–8 pemain + Bot AI)
- `astro/` → `https://erzetworks.com/astro/` (Astro Defender Arcade)
- `ultah/` → `https://erzetworks.com/ultah/` (Kartu Ucapan Ulang Tahun)
- `index.html` → Halaman portal di `https://erzetworks.com/`

## 1. Pastikan PHP-FPM Terpasang di STB
Di STB (Armbian/Debian/Ubuntu), pastikan `php-fpm` sudah terpasang agar Nginx bisa menjalankan `ludo/api.php`:

```bash
sudo apt update
sudo apt install -y php-fpm
```

Cek versi/socket PHP-FPM yang aktif:
```bash
ls /run/php/
```
*(Biasanya `php8.2-fpm.sock` atau `php8.1-fpm.sock` atau `php7.4-fpm.sock`.)*

## 2. Deploy & Update Praktis Lewat GitHub (Disarankan)

Cara paling rapi supaya tiap edit di PC (Laragon) tinggal tarik di STB:

### A. Pertama kali di STB:
```bash
cd /var/www
sudo git clone https://github.com/<username-anda>/erzet-works.git
sudo chown -R www-data:www-data /var/www/erzet-works/ludo/data
sudo chmod -R 775 /var/www/erzet-works/ludo/data
```
*(Jika repo private, bisa pakai SSH key atau Personal Access Token GitHub.)*

### B. Setiap kali ada update dari PC:
Di STB cukup jalankan:
```bash
cd /var/www/erzet-works
sudo git pull
```
*(File JSON room & foto avatar pemain tidak akan tertimpa karena sudah diabaikan oleh `.gitignore`.)*

*(Atau kalau tanpa GitHub, bisa juga langsung salin isi folder ke `/var/www/erzet-works` via `scp` / FileZilla / WinSCP lalu pastikan `chown -R www-data:www-data` untuk `ludo/data`.)*

## 3. Contoh Konfigurasi Nginx (`/etc/nginx/sites-available/erzetworks.com`)
Tambahkan rule berikut di dalam blok `server { ... }` untuk `erzetworks.com` (sesuaikan `fastcgi_pass` dengan socket PHP-FPM di STB Anda):

```nginx
server {
    listen 80;
    server_name erzetworks.com www.erzetworks.com;

    root /var/www/erzet-works;
    index index.html index.php;

    # Blokir akses langsung ke file JSON room
    location ^~ /ludo/data/ {
        deny all;
        return 403;
    }

    location / {
        try_files $uri $uri/ =404;
    }

    location ~ \.php$ {
        include snippets/fastcgi-params;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        fastcgi_pass unix:/run/php/php-fpm.sock;
    }
}
```

Uji dan reload Nginx:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 4. Uji Coba Lokal di Laragon (PC)
Karena di PC Anda Apache + PHP Laragon sudah aktif, Anda bisa langsung mencoba lewat browser:
- `http://localhost/erzet-works/ludo/` (atau sesuai VirtualHost Laragon Anda)
- Buka di 2 tab browser berbeda (atau 1 tab biasa + 1 tab Incognito, atau dari HP di Wi-Fi `http://192.168.0.196/erzet-works/ludo/`) untuk menguji mabar beda layar!
