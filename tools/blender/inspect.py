import bpy, sys
path = sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=path, load_ui=False, use_scripts=False)
for o in bpy.data.objects:
    print(o.type, o.name, 'loc', [round(v, 2) for v in o.location], 'scale', [round(v, 2) for v in o.scale], 'dim', [round(v, 2) for v in o.dimensions], 'parent', o.parent.name if o.parent else None)
    if o.type == 'MESH':
        m = o.data
        print('  verts', len(m.vertices), 'polys', len(m.polygons), 'uv', [u.name for u in m.uv_layers], 'groups', len(o.vertex_groups), 'mods', [(x.type, x.name) for x in o.modifiers], 'mats', [x.name for x in m.materials if x])
        print('  vg', [g.name for g in o.vertex_groups][:60])
    if o.type == 'ARMATURE':
        for b in o.data.bones: print('  ', b.name, '<-', b.parent.name if b.parent else None, [round(v, 2) for v in b.head_local], [round(v, 2) for v in b.tail_local])
for i in bpy.data.images: print('IMG', i.name, list(i.size), i.filepath, 'packed', bool(i.packed_file))
print('ACTIONS', [a.name for a in bpy.data.actions])
