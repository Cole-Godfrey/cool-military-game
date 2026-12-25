# exports the rest-pose horse, mane, tail and eyes as plain arrays plus its textures
import bpy, sys, json, os
import numpy as np
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src, load_ui=False, use_scripts=False)
for im in bpy.data.images:
    if im.packed_file and im.size[0] > 0:
        im.filepath_raw = os.path.join(out, im.name.split('.')[0] + '.png'); im.file_format = 'PNG'; im.save()
res = {}
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    m = o.data; m.calc_loop_triangles()
    mw = np.array(o.matrix_world) if o.name != 'Plane' else np.eye(4)
    v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    v = (np.c_[v, np.ones(len(v))] @ mw.T)[:, :3]
    t = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', t)
    l = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('loops', l)
    uv = np.zeros((len(m.loops), 2), np.float32)
    if m.uv_layers: a = np.empty(len(m.loops) * 2, np.float32); m.uv_layers[0].data.foreach_get('uv', a); uv = a.reshape(-1, 2)
    res[o.name] = dict(pos=v.round(5).ravel().tolist(), tris=t.tolist(), uv=uv[l].round(5).ravel().tolist())
    print(o.name, v.min(0), v.max(0))
json.dump(res, open(os.path.join(out, 'horse.json'), 'w'))
