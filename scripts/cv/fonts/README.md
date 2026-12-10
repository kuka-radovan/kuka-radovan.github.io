Static TrueType instances of Archivo (OFL), made from the variable font in
`@fontsource-variable/archivo` with fontTools:

    fonttools varLib.instancer <archivo-latin-standard-normal.woff2> wght=900 wdth=125 -o Archivo-ExpandedBlack-latin.ttf

Chrome embeds a variable font in a PDF as Type 3 glyphs, which some CV parsers (ATS)
read badly; static instances embed as TrueType with a Unicode map.

| File              | wght | wdth |
| ----------------- | ---- | ---- |
| Regular           | 400  | 100  |
| Medium            | 500  | 100  |
| SemiBold          | 600  | 100  |
| Bold              | 700  | 100  |
| ExtraBold         | 800  | 100  |
| ExpandedLight     | 300  | 125  |
| ExpandedExtraBold | 800  | 115  |
| ExpandedBlack     | 900  | 125  |
