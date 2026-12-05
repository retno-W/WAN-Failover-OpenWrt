# Makefile untuk OpenWrt SDK / buildroot
# Letakkan folder ini di <sdk>/package/luci-app-wanfailover lalu:
#   make package/luci-app-wanfailover/compile V=s
# Hasilnya .ipk (OpenWrt <= 24.10) atau .apk (OpenWrt 25.x ke atas).

include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-wanfailover
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=MIT

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-wanfailover
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=Simple multi-WAN failover (no load balancing)
  DEPENDS:=+luci-base
  PKGARCH:=all
endef

define Package/luci-app-wanfailover/description
  Pantau beberapa WAN dengan ping per port dan pakai hanya WAN
  dengan metric terkecil yang masih nyala. Bukan load balancing.
endef

define Package/luci-app-wanfailover/conffiles
/etc/config/wanfailover
endef

define Build/Compile
endef

define Package/luci-app-wanfailover/install
	$(CP) ./files/* $(1)/
	chmod 0755 $(1)/usr/sbin/wanfailover $(1)/etc/init.d/wanfailover
endef

define Package/luci-app-wanfailover/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
/etc/init.d/wanfailover enable
/etc/init.d/wanfailover restart
rm -f /tmp/luci-indexcache* 2>/dev/null
rm -rf /tmp/luci-modulecache 2>/dev/null
/etc/init.d/rpcd reload 2>/dev/null
exit 0
endef

define Package/luci-app-wanfailover/prerm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
/etc/init.d/wanfailover stop
/etc/init.d/wanfailover disable
exit 0
endef

$(eval $(call BuildPackage,luci-app-wanfailover))
