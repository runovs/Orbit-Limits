#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
version=$(awk -F'"' '/^version = /{print $2;exit}' Cargo.toml)
out="$PWD/dist"
mkdir -p "$out"
stage=$(mktemp -d)
case "$(uname -m)" in
  x86_64) arch=x64; deb=amd64; rpm=x86_64;;
  arm64|aarch64) arch=arm64; deb=arm64; rpm=aarch64;;
  *) exit 2;;
esac
cargo test --lib --locked
case "$(uname)" in
 Darwin)
  xcrun clang -fobjc-arc -fblocks -c ports/window.m -o "$stage/window.o"
  cargo rustc --release --locked --bin orbit-limits -- -C "link-arg=$stage/window.o" -l framework=Carbon -l framework=Cocoa -l framework=WebKit
  app="$stage/image/Orbit Limits.app"
  mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
  cp target/release/orbit-limits "$app/Contents/MacOS/"
  icons="$stage/Orbit.iconset"
  mkdir "$icons"
  for size in 16 32 128 256 512; do
    sips -z "$size" "$size" src/logo.png --out "$icons/icon_${size}x${size}.png" >/dev/null
    double=$((size*2))
    sips -z "$double" "$double" src/logo.png --out "$icons/icon_${size}x${size}@2x.png" >/dev/null
  done
  iconutil -c icns "$icons" -o "$app/Contents/Resources/Orbit.icns"
  cp LICENSE *LICENSE.txt "$app/Contents/Resources/"
  cat > "$app/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIconFile</key><string>Orbit.icns</string>
<key>CFBundleName</key><string>Orbit Limits</string>
<key>CFBundleIdentifier</key><string>com.runovs.orbitlimits</string>
<key>CFBundleExecutable</key><string>orbit-limits</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>15002</string>
<key>CFBundleShortVersionString</key><string>$(echo "$version"|cut -d- -f1)</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
EOF
  plutil -lint "$app/Contents/Info.plist"
  if [ -n "${ORBIT_DEVELOPER_ID:-}" ]; then
    codesign --force --options runtime --timestamp --sign "$ORBIT_DEVELOPER_ID" "$app"
    codesign -dv --verbose=4 "$app" 2>&1 | grep -q '^Authority=Developer ID Application:'
  else
    codesign --force --sign - "$app"
  fi
  codesign --verify --strict "$app"
  ln -s /Applications "$stage/image/Applications"
  dmg="$out/Orbit-Limits-$version-macOS-$arch.dmg"
  hdiutil create -srcfolder "$stage/image" -volname "Orbit Limits" -format UDZO "$dmg"
  if [ -n "${ORBIT_DEVELOPER_ID:-}" ]; then
    codesign --force --timestamp --sign "$ORBIT_DEVELOPER_ID" "$dmg"
    codesign --verify --strict "$dmg"
  fi
  ;;
 Linux)
  pkg-config --exists gtk+-3.0 webkit2gtk-4.1
  cargo build --locked --release --bin orbit-limits
  tree="$stage/tree"
  mkdir -p "$tree/usr/bin" "$tree/usr/share/applications" "$tree/usr/share/pixmaps" "$tree/usr/share/doc/orbit-limits"
  cp LICENSE *LICENSE.txt "$tree/usr/share/doc/orbit-limits/"
  install -m755 target/release/orbit-limits "$tree/usr/bin/"
  cp src/logo.png "$tree/usr/share/pixmaps/orbit-limits.png"
  cat > "$tree/usr/share/applications/orbit-limits.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Orbit Limits
Exec=/usr/bin/orbit-limits
Icon=orbit-limits
Terminal=false
Categories=Utility;
EOF
  base="$out/Orbit-Limits-$version-Linux-$arch"
  tar -C "$tree" -czf "$base.tar.gz" usr
  if command -v dpkg-deb >/dev/null; then
    mkdir "$tree/DEBIAN"
    cat > "$tree/DEBIAN/control" <<EOF
Package: orbit-limits
Architecture: $deb
Version: $(echo "$version" | tr '-' '~')
Maintainer: runovs <273173430+runovs@users.noreply.github.com>
Depends: libgtk-3-0 | libgtk-3-0t64, libwebkit2gtk-4.1-0, libsecret-tools, libnotify-bin, xdg-utils, curl, libkeybinder-3.0-0
Recommends: libayatana-appindicator3-1, python3-gi, gir1.2-gtk-3.0, libglib2.0-bin, xdg-desktop-portal, packagekit-tools
Description: Orbit Limits Linux preview for Codex profiles
EOF
    dpkg-deb --root-owner-group --build "$tree" "$base.deb"
    dpkg-deb --info "$base.deb"
  fi
  if command -v rpmbuild >/dev/null; then
    cat > "$stage/orbit.spec" <<EOF
Name: orbit-limits
Version: $(echo "$version"|tr '-' '~')
Release: 1
Summary: Orbit Limits Linux preview
License: MIT AND OFL-1.1
Requires: /usr/bin/secret-tool, gtk3, webkit2gtk4.1, libnotify, xdg-utils, curl
Recommends: libayatana-appindicator-gtk3, python3-gobject, xdg-desktop-portal, PackageKit, keybinder3
%description
Quota monitor for Codex profiles
%install
mkdir -p "%{buildroot}"
cp -a "$tree/usr" "%{buildroot}/"
%files
/usr/bin/orbit-limits
/usr/share/applications/orbit-limits.desktop
/usr/share/pixmaps/orbit-limits.png
/usr/share/doc/orbit-limits
EOF
    rpmbuild -bb --define "_topdir $stage/rpm" "$stage/orbit.spec"
    cp "$stage/rpm/RPMS/$rpm"/orbit-limits-*.rpm "$base.rpm"
  fi
  ;;
 *) exit 2;;
esac
