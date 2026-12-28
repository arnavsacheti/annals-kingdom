import json, collections
C=json.load(open('/tmp/claude-0/s/848456082722/scratchpad/roads/census/census.json'))
T=json.load(open('/home/user/annals-kingdom/docs/anchor/anchor-correction-table.json'))
mv=set(T['summary']['verdicts']['move']); oc=set(T['summary']['verdicts']['owner call']); kp=set(T['summary']['verdicts']['keep (anchor is on the ◉; fix the marker instead)'])
U=C['unfound']
print(len(U), collections.Counter(u['src'] for u in U))
for u in U:
    n=u['name']; tag='move' if n in mv else 'owner' if n in oc else 'keep' if n in kp else '-'
    print(u['src'],n,u['x'],u['y'],u.get('ring'),u.get('dist'),tag,(u.get('note') or '')[:90])
ma=[u['name'] for u in U if u['src']=='anchor' and u['name'] in mv]
print('anchors with move verdict',len(ma))
