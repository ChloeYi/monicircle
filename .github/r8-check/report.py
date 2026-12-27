import zipfile,struct,json,re,os,glob
z=zipfile.ZipFile('/tmp/app.aab')
tot=0;cls=0
for n in z.namelist():
    if re.match(r'base/dex/classes\d*\.dex$',n):
        d=z.read(n);tot+=len(d);cls+=struct.unpack_from('<I',d,0x60)[0]
print(f'R8CHECK dex_mb={tot/1e6:.2f} classes={cls}')
for n in z.namelist():
    if n.endswith('r8.json'):
        j=json.loads(z.read(n));print('R8CHECK r8json',json.dumps({k:v for k,v in j.items() if k in('options','stats','version','baselineProfileRewriting','resourceOptimization')})[:3000])
print('R8CHECK metadata',[n for n in z.namelist() if 'BUNDLE-METADATA' in n][:20])
same=diff=0;inits={}
cur=None
want=('WorkDatabase_Impl','OverwritingInputMerger')
for l in open('/tmp/mapping.txt',errors='replace'):
    if l.startswith('#'):continue
    if not l.startswith(' '):
        m=re.match(r'(\S+) -> (\S+):',l)
        if not m: continue
        a,b=m.groups();cur=a
        if a==b:same+=1
        else:diff+=1
        if a.endswith(want):print('R8CHECK class',a,'->',b)
print(f'R8CHECK renamed={diff} kept_name={same} renamed_pct={100*diff/max(1,same+diff):.1f}')
if os.path.exists('/tmp/configuration.txt'):
    t=open('/tmp/configuration.txt',errors='replace').read()
    print('R8CHECK dont',sorted(set(re.findall(r'^\s*-dont(?:optimize|obfuscate|shrink)\b',t,re.M))))
    for r in sorted(set(re.findall(r'^\s*-keep[^\n{]*\*\*[^\n{]*\{\s*\*;\s*\}',t,re.M)))[:60]:print('R8CHECK broad',r.strip())
