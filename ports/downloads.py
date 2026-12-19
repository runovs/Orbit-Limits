"""Generate GitHub download blocks from the actual set of packages. Does not publish."""
from pathlib import Path
import sys
from urllib.parse import quote
folder=Path(sys.argv[1]).resolve()
version=sys.argv[2]
def group(platform,arch,kind):
    stem=f"Orbit-Limits-{version}-{platform}-{arch}"
    name=stem+(("-"+kind) if platform=="Windows" else "."+kind)
    return name
for ru in [True,False]:
    out=["## "+("Скачать Orbit Limits" if ru else "Download Orbit Limits")+" "+version,""]
    for os,color,kinds in [("Windows","2761ca",["Setup.exe","Portable.zip"]),("macOS","49536a",["dmg"]),("Linux","087962",["deb","rpm","tar.gz"])]:
        buttons=[]
        for arch in (["x64","x86"] if os=="Windows" else ["arm64","x64"]):
            for kind in kinds:
                name=group(os,arch,kind)
                if not (folder/name).is_file():continue
                label=os+" "+arch
                title=kind.replace("Setup","Установщик" if ru else "Installer").replace("."," · ").upper()
                url=f"https://img.shields.io/badge/{quote(label)}-{quote(title)}-{color}?style=for-the-badge"
                href=name if "local" in version else "https://github.com/runovs/Orbit-Limits/releases/download/v"+version+"/"+name
                buttons.append(f"[![{label} {title}]({url})]({href})")
        out.extend(["### "+os,""," ".join(buttons) or ("Сборка готовится" if ru else "Build in progress"),""])
    out.append("Windows x86 · Codex SSH · DEB — Debian / Ubuntu · RPM — Fedora")
    (folder/("Downloads.ru.md" if ru else "Downloads.en.md")).write_text("\n".join(out)+"\n","utf8")
