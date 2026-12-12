#!/usr/bin/env python3
import pathlib, tempfile, shutil, json, tarfile, subprocess
root=pathlib.Path(__file__).resolve().parent
app='org.leaftv.reader'; service=app+'.service'; version='0.2.0'
with tempfile.TemporaryDirectory() as td:
 t=pathlib.Path(td); data=t/'data'; control=t/'control'; control.mkdir()
 for kind,src,name in [('applications','app',app),('services','service',service)]:
  dest=data/'usr/palm'/kind/name; dest.parent.mkdir(parents=True,exist_ok=True); shutil.copytree(root/src,dest)
 p=data/'usr/palm/packages'/app;p.mkdir(parents=True);(p/'packageinfo.json').write_text(json.dumps({'id':app,'version':version,'app':app,'services':[service],'vendor':'Leaf TV','loc_name':'Leaf TV Reader','package_format_version':2}))
 (control/'control').write_text('Package: '+app+'\nVersion: '+version+'\nArchitecture: all\nMaintainer: Leaf TV\nDescription: Offline EPUB reader for webOS TV\nSection: misc\nPriority: optional\nInstalled-Size: '+str(sum(f.stat().st_size for f in data.rglob('*') if f.is_file())//1024)+'\n')
 for name,folder in [('control',control),('data',data)]:
  with tarfile.open(t/(name+'.tar.gz'),'w:gz',format=tarfile.GNU_FORMAT) as tar:
   for f in sorted(folder.iterdir()):tar.add(f,arcname='./'+f.name)
 (t/'debian-binary').write_text('2.0\n');out=root.parent/(app+'_'+version+'_all.ipk');out.unlink(missing_ok=True);subprocess.run(['ar','rc',str(out),'debian-binary','control.tar.gz','data.tar.gz'],cwd=t,check=True)
 print(out)
