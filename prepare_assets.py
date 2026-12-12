#!/usr/bin/env python3
from pathlib import Path
import base64, shutil
app=Path(__file__).resolve().parent/'app'
fontdir=Path('/usr/share/fonts/truetype/noto')
css=[]
for family in ('Noto Sans','Noto Serif'):
    font=fontdir/(family.replace(' ','')+'-Regular.ttf')
    encoded=base64.b64encode(font.read_bytes()).decode('ascii')
    css.append('@font-face{font-family:"'+family+'";src:url(data:font/ttf;base64,'+encoded+') format("truetype");font-weight:normal;}')
(app/'fonts.css').write_text('\n'.join(css)+'\n')
shutil.copyfile('/usr/share/doc/fonts-noto-core/copyright',app/'FONT-LICENSE.txt')
icons={
'icon.png':'iVBORw0KGgoAAAANSUhEUgAAAFAAAABQCAIAAAABc2X6AAABGklEQVR4nO3bMU4DMRBA0WzEUTgAoqLOFWg5SQoKCk6SNlfgDDkS3WpkFGGbsRf9/b9eRX6arFKMszw+vxz21HHrA8xOMD3B9ATTE0xPMD3B9ATTE0xPML0q8PnyMfocKd2+rr8+81D5WdH8+fbeeaIB1SBjteBYMfDJ/lZhUQ+4aMLw/4iMJYBjWfhEYVEyONb6zR+HjA0EF/0c/hxhkb/D9ATTE0xPMD3B9ATTE0xPMD3B9ATTE0xPMD3B9ATT2x24ansYN53/8L7H0+m1/uHmdemK31behIz174fnj70bGctZiA/FpzjX8m8ApOBzkbGxVx6aXvhxyNikOx73xj4HGVv8Oy08wfQE0xNMTzA9wfQE0xNMb3fgb3ggP3VZQcsjAAAAAElFTkSuQmCC',
'largeIcon.png':'iVBORw0KGgoAAAANSUhEUgAAAIIAAACCCAIAAAAFYYeqAAACJklEQVR4nO3csU0DQRBG4TOiFBeAHDmmBVIqISAgoBKntEANlES2+rUSBHd7u2/P78ttn+ZpbMnBnM6X66LRHkY/gJbFDBBmQDADghkQzIBgBgQzIJgBwQwIZkAwA4IZEMyAYAYEMyCYAcEMCGZAMAOCGRDMgGAGBDMgmAHBDAhmQDADghkQzIBgBoT1Gd5uHw2f4wB+vr9Wv/Zxywdnic/X9y1vNakto0+bMqRqOY5apdXcK80yVI60KDuNPu2VIc2YpMPoU48MiZyk8+hT7wxp+M/JwLlXRmao9FkUzugTKENqm4Q5+gTNkFZ8d/HnXpkgQ+WvRZlu9Mn/lBDMgGAGBDMgmAHBDAhmQDADghkQzIBgBgQzIJgBwQwIZkAwA4IZEMyAYAYEMyCYAcEMCGZAMAOCGRDMgGAGBDMgmAHBDAhmQDADghkQzIBgBgQzIJgBwQwIZkAwA4IZEMyAYAYEMyCYAcEMCGZAWH9PKW8Z3fOF4qfnl+1v0uasVUlyPz2aTL9ofF3s2CvSdvRpxyNvh1mR/aZf9Li1N+OKdBh96n3ykJyk8+jTyMuTkG+tgdMvEAdA+68IYfQJkSHtuiK06Re4DEWrFcGOPnEzpBUrMsX0izkyFP+vyFyjT6fz5Tr6GeQ/rAxmQDADghkQzIBgBgQzIJgBwQwIZkAwA4IZEMyAYAYEMyCYAcEMCGZAMAOCGRDMgGAGBDMgmAHBDAhmQDADwi8aqmew5zSZhAAAAABJRU5ErkJggg=='
}
for name,value in icons.items():
    (app/name).write_bytes(base64.b64decode(value))
