"""Rebuild the editable source and web asset with rust-blender-mcp (stdio)."""
import json
from math import pi, sin, cos, exp
from pathlib import Path
import sys
import subprocess
import tomllib

root = Path(__file__).resolve().parents[1]
config = root / '.codex/config.toml'
command = tomllib.loads(config.read_text())['mcp_servers']['blender']['command'] if config.exists() else 'rust-blender-mcp'
server = subprocess.Popen([command, '--factory-startup', '--exec', 'off', 'serve'],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding='utf-8')
seq = 0

def rpc(method, params, notify=False):
    global seq
    seq += 1
    req = dict(jsonrpc='2.0', method=method, params=params)
    if not notify:
        req['id'] = seq
    server.stdin.write(json.dumps(req) + '\n')
    server.stdin.flush()
    if not notify:
        for line in server.stdout:
            msg = json.loads(line)
            if msg.get('id') == seq:
                if 'error' in msg:
                    raise RuntimeError(msg['error'])
                return msg['result']
        raise RuntimeError('MCP server closed')

def call(tool, **args):
    if tool != 'session':
        args['instance'] = pid
    reply = rpc('tools/call', dict(name=tool, arguments=args))
    if reply.get('isError'):
        raise RuntimeError(str(reply['content'])[:650])
    print(tool, reply['content'][0]['text'][:180], flush=True)
    return reply.get('structuredContent')

def ringmesh(rows):
    n = len(rows[0])
    faces = []
    for i in range(len(rows)-1):
        for j in range(n):
            a, b = i*n+j, i*n+(j+1)%n
            faces.append([a,b,b+n,a+n])
    faces += [list(reversed(range(n))),list(range(n*(len(rows)-1),n*len(rows)))]
    return [v for row in rows for v in row], faces

def vessel(profile, nose=False):
    rows = []
    for r,z in profile:
        row = []
        for i in range(96):
            a = i*pi/48
            k = max(0,-cos(a))**27 * max(0,(z-.74)/.91)**2 if nose else 0
            row.append([r*cos(a)-.36*k,r*sin(a),z+.105*k])
        rows.append(row)
    return ringmesh(rows)

def mesh(name, data, color, location=(0,0,0), roughness=.4, **material):
    verts,faces = data
    call('mesh_edit', op='set_geometry', objects=[name], location=location,
         verts=[[round(x,6) for x in v] for v in verts], faces=faces, smooth=True)
    call('material', action='set', name=name+' finish', objects=[name],
         base_color=color, roughness=roughness, **material)

def build():
    call('object',action='delete',objects=['Cube','Camera','Light'])
    mesh('Glass', vessel([(.05,.002),(.87,.002),(.93,.009),(.969,.029),(.994,.075),
        (1,.127),(1,2.185),(.997,2.20),(.988,2.211),(.975,2.215),(.961,2.211),
        (.953,2.20),(.951,2.185),(.951,.226),(.943,.192),(.914,.164),(.86,.153),(.05,.153)]),
        [.98,.97,.945],roughness=.07,transmission=1,ior=1.46)
    mesh('Drink', vessel([(.05,0),(.86,0),(.91,.008),(.944,.029),(.949,.046),
        (.949,.982),(.948,1),(.935,.996),(.89,.995),(.05,.995)]),
        [.42,.16,.05],(0,0,.154),.27)
    mesh('Foam', vessel([(.04,0),(.93,0),(.948,.045),(.948,.91),(.934,.963),(.83,.994),
        (.48,1.018),(.04,1.024)]), [.99,.86,.68],(0,0,1.154),.73)
    # Follow a sinuous crease over the flat side of a roasted bean.
    rows = []
    for i in range(1,32):
        a = (i/32-.5)*pi
        row = []
        for j in range(64):
            t = j*pi/32
            x = cos(a)*cos(t)
            y = sin(a)
            groove = exp(-((x-.083*sin(4*y))/.095)**2)*max(0,sin(t))
            row.append([.123*x*(1+.055*sin(5*t+2*y)),.194*y,-.087*cos(a)*sin(t)+.047*groove])
        rows.append(row)
    mesh('Bean', ringmesh(rows), [.095,.031,.012],(-1.45,-.41,.09),.43)
    verts,faces = vessel([(.04,0),(.666,0),(.706,.024),(.72,.09),(.704,.47),
        (.67,.87),(.63,1.11),(.58,1.38),(.569,1.62),(.566,1.65),(.544,1.65),
        (.541,1.62),(.55,1.38),(.6,1.11),(.64,.87),(.67,.47),(.671,.08),(.04,.08)],True)
    handle=[]
    for i in range(33):
        a = i*pi/32
        x,z=.56+.62*sin(a),.88+.57*cos(a)
        handle.append([[x+.04*cos(j*pi/8)*sin(a),.12*sin(j*pi/8),z+.04*cos(j*pi/8)*cos(a)] for j in range(16)])
    hv,hf = ringmesh(handle)
    faces.extend([[v+len(verts) for v in reversed(face)] for face in hf])
    mesh('Pitcher',(verts+hv,faces),[.71,.65,.59],(2,0,0),.23,metallic=1)
    call('object',action='create',kind='empty',name='Spout',location=[1.08,0,1.755])
    call('object',action='parent',objects=['Spout'],parent='Pitcher')
    call('object',action='transform',objects=['Drink'],scale=[1,1,1.68])
    call('object',action='transform',objects=['Foam'],scale=[1,1,.215],location=[0,0,1.826])
    call('file', action='save_as',path=str(root/'assets/kopi.blend'),verify=True,compress=True)
    call('file',action='export',path=str(root/'public/kopi.glb'))

def build_cups():
    call('object',action='delete',objects=['Cube','Camera','Light'])
    for i,(name,spec) in enumerate(cups.items()):
        r,h=spec['radius'],spec['height']
        def wall(t):
            return r*(spec['foot']+(1-spec['foot'])*t**spec['curve'])
        # Keep the curved inner wall concentric with the animated liquid.
        steps=[(j/24)**2 for j in range(25)]
        base=wall(0)
        profile=[(.04,.002),(base-.055,.002),(base-.02,.013),(base,.045)]
        profile+=[(wall(t),.13+t*(h-.157)) for t in steps]
        profile+=[(r-.026+.026*cos(j*pi/8),h-.027+.027*sin(j*pi/8)) for j in range(1,9)]
        profile+=[(wall(t)-.052,.13+t*(h-.157)) for t in reversed(steps[:-1])]
        profile+=[(base-.075,.13),(.04,.13)]
        verts,faces=vessel(profile)
        if spec['handle']:
            rows=[]
            for j in range(49):
                a=j*pi/48
                t=.51+.30*cos(a)+.055*sin(2*a)
                x=wall(t)-.028+spec['handle']*sin(a)
                z=.13+t*(h-.157)
                width=.084+.022*abs(cos(a))**6
                rows.append([[x+width*sin(a)*cos(b*pi/12),width*1.12*sin(b*pi/12),z+width*cos(a)*cos(b*pi/12)] for b in range(24)])
            hv,hf=ringmesh(rows)
            faces.extend([[v+len(verts) for v in reversed(face)] for face in hf])
            verts+=hv
        mesh(name,(verts,faces),[.98,.97,.945],((i%4-1.5)*4,(i//4)*4,.09 if spec['plate'] else 0),.07,transmission=1,ior=1.46)
    mesh('Saucer',vessel([(.02,0),(.48,0),(.50,.014),(.51,.033),(.68,.046),(.84,.083),(.975,.15),(1,.18),(.997,.20),(.986,.211),(.962,.213),(.925,.198),(.83,.157),(.66,.105),(.54,.091),(.48,.098),(.46,.09),(.02,.09)]),[.98,.92,.81],roughness=.22)
    call('file', action='save_as',path=str(root/'assets/cups.blend'),verify=True,compress=True)
    call('file',action='export',path=str(root/'public/cups.glb'))

cups=json.loads((root/'src/cups.json').read_text())
cup_mode='--cups' in sys.argv
pid = None
try:
    rpc('initialize',dict(protocolVersion='2025-06-18',capabilities={},clientInfo=dict(name='sela-model',version='1')))
    rpc('notifications/initialized',{},True)
    pid=call('session',action='launch',headless=True,factory_startup=True)['pid']
    if '--verify' not in sys.argv:
        build_cups() if cup_mode else build()
        call('session',action='close',pid=pid)
        pid=None
        pid=call('session',action='launch',headless=True,factory_startup=True)['pid']
    call('object', action='delete', objects=['Cube','Light','Camera'])
    call('file',action='import',path=str(root/('public/cups.glb' if cup_mode else 'public/kopi.glb')))
    info=rpc('tools/call',dict(name='scene',arguments=dict(instance=pid)))
    overview=info['content'][0]['text']
    print(overview)
    expected=[*cups,'Saucer'] if cup_mode else ['Glass','Pitcher','Drink','Bean','Foam','Spout']
    assert all(obj in overview for obj in expected)
finally:
    if pid:
        call('session',action='close',pid=pid)
    server.stdin.close()
    server.wait(timeout=12)
