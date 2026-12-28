# Adds per-unfound notes (measured nearest ring + by-eye findings) and by-eye label reads to census.json.
import json
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
J=json.load(open(f'{R}/census/census.json'))
rings={r['id']:r for r in J['rings']}
reads=dict(r009='Ernbury',r026='Ītor Hāspira',r077='Tolēmi',r042='Pish',r102='Rhelbe',r028='Ūgdon',r154='Mānūs',r100='Nis',r125='Tasta',r128='Nhandar',
  r079='Therel',r073='Hauk',r136='Hemer',r157='Shengo',r046='Tōron',r039='Parīl',r049='Paga',r161='Rābamīth',r145='Kroton (end of word under the ring)',
  r030='Ishin',r106='Guzhub',r029='Herītor',r153='Auloron',r038='Pomos')
extra={
 ('marker','Drāmūz'):'In open water; the printed double ring r152 is 37 px up-left, and the Drāmūz anchor sits on it (1.2 px). Matches the known ~35 px error.',
 ('marker','Sjefenhold'):'Blank paper at the top edge, no symbol.',
 ('marker','Kolens'):'Blank paper near the top edge, no symbol.',
 ('marker','Ītor Hāspira'):'Marker sits on the label text. By eye, the ring for this label is orphan r026 (81 px east), not the nearer r023 (Eldae).',
 ('marker','Pomos'):'Marker sits on the label text; orphan r038 is its ring by eye.',
 ('marker','Ishin'):'Marker in water near Tōron; by eye the ring labelled Ishin is orphan r030 (947,677), 97 px away.',
 ('marker','Pish'):'Confirmed wrong: marker is on the Mūmakon lettering. By eye the ring labelled Pish is orphan r042 (1073,752), 209 px east. Nearest r039 is Parīl.',
 ('marker','Paga'):'Marker sits on the label text; orphan r049 is its ring by eye.',
 ('marker','Ūmak-nūs-Ion'):'Marker on the lettering of Iimak-nūs-Ion (ring r010 already has that marker); by eye a duplicate, mis-read name.'}
for u in J['unfound']:
    own=[m for m in J['matches'] if m['name']==u['name'] and m['src']!=u['src']]
    note=extra.get((u['src'],u['name']))
    if note is None:
        others=sorted({m['name'] for m in rings[u['ring']]['matches']})
        note=f"Nearest ring {u['ring']} at {u['dist']} px (ring minus point {u['dx']:+},{u['dy']:+}), "+(f"claimed by {', '.join(others)}" if others else f"an orphan (read by eye: {reads.get(u['ring'],'?')})")+'. '
        if own: note+=f"The same-name {own[0]['src']} matches ring {own[0]['ring']}."
        else:
            o=[k for k,v in reads.items() if v==u['name']]
            if o: note+=f"By eye the ring labelled {u['name']} is orphan {o[0]}."
            elif u['name']=='Paga': pass
    elif u['src']=='marker': pass
    u['note']=note
J['label_reads_by_eye']=reads
J['name_flags_by_eye']=["Marker and anchor 'Paril' (1.0 px from r040) sit on the ring labelled Mūmakon; the ring labelled Parīl is orphan r039 (846,732).",
  "Anchor 'Hordon' sits on Maeges' ring r151 (1140,1731); Hordon's double ring is r143 (1124,1688), where the Hordon marker is.",
  "r104 is claimed by marker 'Lepon' and anchor 'Lepon the Old' (same place, two names)."]
json.dump(J,open(f'{R}/census/census.json','w'),ensure_ascii=False,indent=1)
for u in J['unfound']: print(u['src'],'|',u['name'],'|',u['note'])
