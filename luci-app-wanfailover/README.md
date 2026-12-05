# luci-app-wanfailover

Failover WAN sederhana untuk OpenWrt. **Bukan load balancing**: hanya satu WAN yang dipakai pada satu waktu.

## Cara kerja
1. Semua WAN dipantau dengan ping **lewat port masing-masing** (`ping -I eth1`, `ping -I eth2`, …),
   jadi tetap bisa dibedakan walau gateway ISP sama, misal sama-sama `192.168.100.1`.
2. Yang dipakai hanya WAN **dengan metric terkecil yang masih nyala** (10 → 20 → 30 …).
3. WAN yang gagal ping dinaikkan metric-nya (+1000) sehingga tidak dipakai, tapi interface tetap hidup
   dan **tetap dipantau**.
4. Begitu WAN utama pulih (ping berhasil beberapa kali berturut-turut), metric dikembalikan dan
   otomatis jadi WAN utama lagi.

WAN dideteksi otomatis dari zona firewall **wan** (berapa pun jumlahnya: wan, wan2, wan3, USB modem, PPPoE, dll).

## Instalasi
Salin file `.ipk` ke router (WinSCP atau `scp`), lalu:

```sh
opkg install /tmp/luci-app-wanfailover_1.0.0-1_all.ipk
```

Buka LuCI → **Network → WAN Failover**.

> Bisa juga lewat LuCI: **System → Software → Upload Package**.

## Syarat di sisi router
- Setiap ISP punya interface sendiri (mis. `wan` = eth1, `wan2` = eth2) dan **masuk zona firewall `wan`**.
- Disarankan isi metric di **Network → Interfaces → (wan) → Advanced Settings → Use gateway metric**
  (mis. 10, 20, 30), sama dengan prioritas yang diinginkan. Tanpa itu, metric otomatis 10, 20, 30 sesuai urutan.
- Jika ingin urutan sendiri atau mengecualikan WAN tertentu, gunakan tabel **WAN manual / prioritas**.
- **Jangan** pasang bersamaan dengan `mwan3` (keduanya mengatur route).

## Perintah berguna
```sh
wanfailover status                 # lihat status tiap WAN
logread -e wanfailover             # lihat log failover
/etc/init.d/wanfailover restart    # restart layanan
ip route show default              # lihat route default & metric
```

## OpenWrt 25.x (format .apk)
OpenWrt 25.x memakai `apk`, bukan `opkg`. Build dengan SDK:
salin folder ini ke `<sdk>/package/luci-app-wanfailover`, lalu
`make package/luci-app-wanfailover/compile V=s`.

## Struktur
```
files/usr/sbin/wanfailover                         daemon (shell script)
files/etc/init.d/wanfailover                       service procd
files/etc/config/wanfailover                       konfigurasi UCI
files/www/luci-static/resources/view/wanfailover.js  halaman LuCI (JavaScript)
files/usr/share/luci/menu.d/…                      menu LuCI
files/usr/share/rpcd/acl.d/…                       hak akses LuCI
Makefile                                           untuk OpenWrt SDK
build-ipk.sh                                       buat .ipk tanpa SDK
```
