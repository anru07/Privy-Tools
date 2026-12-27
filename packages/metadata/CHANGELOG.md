# Changelog

## 0.1.0 — 2026-12-27

- Initial zero-dependency binary metadata inspector and lossless stripper for JPEG (`APP1` Exif/XMP + GPS tag detection, `APP2` ICC, `APP13` IPTC, `COM`, `APP3`–`APP15`), PNG (`eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, `pHYs`, `iCCP`), and WebP (`EXIF`, `XMP `, `ICCP`, with `RIFF` size and `VP8X` flag updates).
- Preserves ICC color profiles by default (`keepColorProfile: true`).
