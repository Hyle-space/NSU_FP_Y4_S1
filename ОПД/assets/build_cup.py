"""Ребристый одноразовый стакан по фотографии ведущего; самостоятельная GLB-модель.
Без внешних библиотек. python assets/build_cup.py обновляет ribbed-cup.glb.
"""
from pathlib import Path
import math,struct,json

def create():
    profile=[(0,.012),(.252,.012),(.267,0),(.276,.012),(.276,.031)]
    def radius(y):
        r=.27+.102*y
        if .10<y<.72:
            r+=.0065*max(0,math.cos((y-.115)/.046*math.tau))**4
        return r
    ys=[.035+i*.91/112 for i in range(113)]
    profile += [(radius(y),y) for y in ys]
    profile += [(.371,.956),(.386,.965),(.398,.971),(.405,.980),(.402,.991),(.392,.999),(.380,.995),(.371,.983),(.368,.969)]
    profile += [(radius(y)-.0025,y) for y in reversed(ys)]
    profile += [(.265,.038),(.247,.033),(0,.033),(0,.012)]
    pos=[];norm=[];indices=[];n=128
    for i,(r,y) in enumerate(profile):
        prev=profile[max(0,i-1)];after=profile[min(len(profile)-1,i+1)]
        dr=after[0]-prev[0];dy=after[1]-prev[1];length=math.hypot(dr,dy) or 1
        for j in range(n+1):
            a=j/n*math.tau;c=math.cos(a);s=math.sin(a)
            pos.extend([r*c,y-.5,r*s]);norm.extend([dy/length*c,-dr/length,dy/length*s])
    for i in range(len(profile)-1):
        for j in range(n):
            a=i*(n+1)+j;b=a+n+1;indices.extend([a,b,a+1,a+1,b,b+1])
    p=struct.pack('<%sf'%len(pos),*pos);q=struct.pack('<%sf'%len(norm),*norm);r=struct.pack('<%sI'%len(indices),*indices)
    binary=p+q+r
    obj={'asset':{'version':'2.0','generator':'Hyle classroom: reference-matched ribbed cup','copyright':'Original geometry created for the user from the supplied reference photograph.'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':'Ribbed disposable clear cup'}],
         'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1},'indices':2,'material':0}]}],
         'materials':[{'name':'Thin clear polypropylene','doubleSided':True,'alphaMode':'BLEND','pbrMetallicRoughness':{'baseColorFactor':[.93,.97,1,.08],'metallicFactor':0,'roughnessFactor':.1}}],
         'buffers':[{'byteLength':len(binary)}],
         'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':len(p),'target':34962},{'buffer':0,'byteOffset':len(p),'byteLength':len(q),'target':34962},{'buffer':0,'byteOffset':len(p)+len(q),'byteLength':len(r),'target':34963}],
         'accessors':[{'bufferView':0,'componentType':5126,'count':len(pos)//3,'type':'VEC3','min':[-.405,-.5,-.405],'max':[.405,.499,.405]},{'bufferView':1,'componentType':5126,'count':len(norm)//3,'type':'VEC3'},{'bufferView':2,'componentType':5125,'count':len(indices),'type':'SCALAR'}]}
    meta=json.dumps(obj,separators=(',',':')).encode();meta+=b' '*((-len(meta))%4);binary+=b'\0'*((-len(binary))%4)
    blob=struct.pack('<4sII',b'glTF',2,12+8+len(meta)+8+len(binary))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    path=Path(__file__).with_name('ribbed-cup.glb');path.write_bytes(blob)
    print(f'Cup: {len(indices)//3:,} triangles; {len(blob):,} bytes')
if __name__=='__main__':create()
