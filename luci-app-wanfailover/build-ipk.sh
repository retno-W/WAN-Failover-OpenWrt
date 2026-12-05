#!/bin/sh
# Membuat .ipk tanpa OpenWrt SDK (paket arsitektur "all").
# Pakai di Linux / WSL / bahkan langsung di router:  sh build-ipk.sh
set -e

NAME=luci-app-wanfailover
VERSION=1.0.0-1
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=$(mktemp -d)
OUT="$HERE/dist"
trap 'rm -rf "$WORK"' EXIT

mkdir -p "$WORK/data" "$WORK/control" "$OUT"
cp -a "$HERE/files/." "$WORK/data/"
chmod 0755 "$WORK/data/usr/sbin/wanfailover" "$WORK/data/etc/init.d/wanfailover"

SIZE=$(du -sk "$WORK/data" | cut -f1)

cat > "$WORK/control/control" <<EOF
Package: $NAME
Version: $VERSION
Depends: libc, luci-base
Source: package/$NAME
License: MIT
Section: luci
Architecture: all
Installed-Size: $((SIZE * 1024))
Description: Simple multi-WAN failover (no load balancing).
 Pantau beberapa WAN dengan ping per port dan pakai hanya WAN
 dengan metric terkecil yang masih nyala.
EOF

echo "/etc/config/wanfailover" > "$WORK/control/conffiles"

cat > "$WORK/control/postinst" <<'EOF'
#!/bin/sh
[ -n "${IPKG_INSTROOT}" ] && exit 0
/etc/init.d/wanfailover enable
/etc/init.d/wanfailover restart
rm -f /tmp/luci-indexcache* 2>/dev/null
rm -rf /tmp/luci-modulecache 2>/dev/null
/etc/init.d/rpcd reload 2>/dev/null
exit 0
EOF

cat > "$WORK/control/prerm" <<'EOF'
#!/bin/sh
[ -n "${IPKG_INSTROOT}" ] && exit 0
/etc/init.d/wanfailover stop
/etc/init.d/wanfailover disable
exit 0
EOF
chmod 0755 "$WORK/control/postinst" "$WORK/control/prerm"

echo "2.0" > "$WORK/debian-binary"

TAROPT="--owner=0 --group=0 --numeric-owner"
tar $TAROPT 2>/dev/null -czf "$WORK/data.tar.gz" -C "$WORK/data" . || tar -czf "$WORK/data.tar.gz" -C "$WORK/data" .
tar $TAROPT 2>/dev/null -czf "$WORK/control.tar.gz" -C "$WORK/control" . || tar -czf "$WORK/control.tar.gz" -C "$WORK/control" .

IPK="$OUT/${NAME}_${VERSION}_all.ipk"
tar $TAROPT 2>/dev/null -czf "$IPK" -C "$WORK" ./debian-binary ./control.tar.gz ./data.tar.gz \
	|| tar -czf "$IPK" -C "$WORK" ./debian-binary ./control.tar.gz ./data.tar.gz

echo "Selesai: $IPK"
