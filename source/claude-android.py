# MIT License
# 
# Copyright (c) 2026 MyBasic LLC
# 
# Permission is hereby granted, free of charge, to any person obtaining a copy
# of this software and associated documentation files (the "Software"), to deal
# in the Software without restriction, including without limitation the rights
# to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
# copies of the Software, and to permit persons to whom the Software is
# furnished to do so, subject to the following conditions:
# 
# The above copyright notice and this permission notice shall be included in all
# copies or substantial portions of the Software.
# 
# THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
# FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
# AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
# LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
# OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
# SOFTWARE.
"""Optional read-only helper. Python 3 and Google's adb on a trusted computer.
Only use on your own USB-connected Android device with existing authorization.
Run python3 claude-android.py in a private directory. No internet required.
Review this script first. It changes no settings. Keep the resulting file private.
"""
import subprocess, re, json, datetime, os, hashlib
from pathlib import Path
def shell(cmd):
    r=subprocess.run(['adb','-d','shell',cmd],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=60)
    if r.returncode: raise SystemExit('Read failed. Check that exactly one authorized Android phone is connected.')
    return r.stdout.decode('utf8','replace').strip()
pkg='com.anthropic.claude'
uid=re.fullmatch(r'package:com\.anthropic\.claude uid:(\d+)',shell('pm list packages -U com.anthropic.claude'))
if not uid or shell('pm list packages --uid '+uid[1]) not in ('package:'+pkg,uid[0]):
    raise SystemExit('No unique Claude installation in the current profile. Nothing saved.')
data={'format':'paper-trail-android-1','package':pkg}
data['captured']=datetime.datetime.strptime(shell('date "+%Y-%m-%d %H:%M:%S %z"'),'%Y-%m-%d %H:%M:%S %z').isoformat()
details=shell("dumpsys package com.anthropic.claude | grep -E '^[ ]*(versionName|firstInstallTime|lastUpdateTime)='")
for k,v in re.findall(r'\b(versionName|firstInstallTime|lastUpdateTime)=([0-9.: -]+)',details):
    if k not in data:data[k]=v.strip()
if 'versionName' not in data: raise SystemExit('No readable version. Nothing saved.')
data['ops']=[]
for line in shell('cmd appops get com.anthropic.claude').splitlines():
    m=re.match(r'^([A-Z_]+): [a-z]+;',line)
    if not m:continue
    for field,ago in re.findall(r'\b(time|rejectTime)=\+([0-9dhms]+) ago',line):
        parts=re.findall(r'(\d+)(ms|d|h|m|s)',ago)
        if not parts or ''.join(a+b for a,b in parts)!=ago:continue
        ms=sum(int(a)*dict(d=86400000,h=3600000,m=60000,s=1000,ms=1)[b] for a,b in parts)
        data['ops'].append([m[1],field,ms])
# Filter on the phone before output. No addresses, network names, contents or other apps.
rows=shell("""dumpsys netstats --uid --full | awk -v u=%s '
/^UID stats:/{a=1;next}
/^[^ ]/{a=0;b=0}
/^ *ident=/{b=(a && index($0," uid=" u " ") && / tag=0x0$/);d=0}
b && /NetworkStatsHistory:/ {split($2,x,"=");d=x[2]}
b && / st=/ && d>0 {print d,$1,$2,$4}'""" % uid[1])
data['traffic']=[]
for row in rows.splitlines():
    m=re.fullmatch(r'(\d+) st=(\d+) rb=(\d+) tb=(\d+)',row)
    if m and int(m[1])<=86400 and len(m[2])==10:data['traffic'].append(list(map(int,m.groups())))
if shell('pm list packages -U com.anthropic.claude')!=uid[0]:raise SystemExit('Device or installation changed.')
os.umask(0o077)
out=Path('PRIVATE-claude-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'.json')
with out.open('x') as f:json.dump(data,f,indent=2)
print(out.name,'|',len(data['ops']),'timed operation entries |',len(data['traffic']),'network rows')
print('SHA-256',hashlib.sha256(out.read_bytes()).hexdigest())
