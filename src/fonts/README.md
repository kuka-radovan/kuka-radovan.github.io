# Inter ampersand

`inter-ampersand-<weight>.woff2` hold only the `&` glyph of [Inter](https://github.com/rsms/inter)
(OFL-1.1, see `OFL.txt`), in weights 400–900. Archivo's own `&` reads like a stylized "E",
so the `--font-sans` stack (and the CV's) puts the "Inter Ampersand" face first; its
`unicode-range: U+0026` means it is used for that one character only.

Made with fontTools from the static Inter OTFs:

    fonttools subset Inter-ExtraBold.otf --unicodes=U+0026 --flavor=woff2 \
      --layout-features='' --no-hinting --desubroutinize --output-file=inter-ampersand-800.woff2
