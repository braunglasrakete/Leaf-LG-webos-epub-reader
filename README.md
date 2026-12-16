# Leaf TV Reader 0.2.1

Experimental offline EPUB reader for LG webOS TV. No network access or telemetry. Supports reflowable, unencrypted EPUB 2/3 with XHTML text and common raster images, not DRM, fixed layout, publisher CSS, SVG or embedded book fonts. Noto Serif and Noto Sans are embedded in CSS with license notices. Pako is bundled with its license. 64 MiB archive limit, 24 MiB per entry.

## Download

The installable IPK is available in [GitHub Releases](https://github.com/braunglasrakete/Leaf-LG-webos-epub-reader/releases) after the automated build succeeds.

## Install

Use [webOS Dev Manager](https://github.com/webosbrew/dev-manager-desktop) to install the IPK on an already configured rooted or Developer Mode TV. Alternatively `ares-install -d TV org.leaftv.reader_0.2.1_all.ipk`, then `ares-launch -d TV org.leaftv.reader`. For rooted TVs, Homebrew Channel installation from file may be available. No automatic root or firmware changes are performed.

## Screenshots

Actual application rendered in Chromium at 1920 × 1080; TV storage responses were simulated. Physical webOS hardware compatibility has not been verified. Screenshots are generated and committed by the release workflow.

### Open book — light
![Two facing pages in light mode](screenshots/leaf-v2-book.png)

### Open book — dark
![Two facing pages in dark mode](screenshots/leaf-v2-dark.png)

### Main menu
![Minimalist main menu](screenshots/leaf-v2-menu.png)

### Reading options
![Reading settings](screenshots/leaf-v2-options.png)

## Storage

The service probes /tmp/usb, /media/usb, /mnt/usb, /media/internal and /media/developer. It only lists directories and reads EPUB files in these roots. USB access on unrooted TVs depends on firmware jail permissions; the file picker is a fallback only if the system exposes a picker with USB access. Neither is guaranteed. Developer Mode users can alternatively transfer books to /media/developer using an authorized SFTP client. Rooted users can place books in /media/internal/Books or /media/developer/Books. If the service is jailed and cannot see the USB mount, an experienced rooted user can explicitly elevate the service via SSH using the Homebrew Channel helper:

```
/media/developer/apps/usr/palm/services/org.webosbrew.hbchannel.service/elevate-service org.leaftv.reader.service
```

This grants root privileges to the service; only do so if you trust the code and need it. The exact helper location depends on installation. Restart the TV or service if necessary. No elevation occurs automatically. Some firmware may require additional setup; not tested on physical hardware.

### Troubleshooting storage

Version 0.2.1 opens the library without automatically calling storage and times out unanswered storage requests after 12 seconds and displays an actionable error. Reinstalling an IPK may reset service elevation; on a rooted television, reapply elevation only if necessary. If the service responds but finds no USB folders, the mount may be hidden by the service jail. Try Storage locations again after reconnecting the USB drive. No elevation is performed automatically.

## Controls

Left/right turn pages when reading. Up/down cycle controls; Enter activates selected button; settings uses native select menus. Pointer clicks buttons. Back closes settings or returns to library. Reading position and preferences are stored locally. Font sizes 24–96 px, light/dark/sepia/custom palettes.

## Open-book layout

Select Page layout → Open book in Settings. Facing columns have a shaded center crease; left/right turn two pages at once. Layout is remembered. Chapter boundaries start a new spread, so the final right page of a chapter may be blank. Switching layout repaginates and approximately preserves position.

## Build

Use LG's official CLI: `npm install -g @webos-tools/cli` then `ares-package app service`. The release workflow uses the TV profile. To regenerate dependencies, see the release workflow and `prepare_assets.py`. Source code is MIT licensed; third-party licenses remain applicable.
