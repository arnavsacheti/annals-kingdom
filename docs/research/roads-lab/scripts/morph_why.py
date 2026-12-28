exec(open('/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/morph_roads.py').read().split("if not TAG: np.savez")[0])
for q in [(1662,1299),(2534,1652),(3405,1389),(2701,1745),(1417,1094),(3440,1285),(909,538)]:
    ids=set(kt.query_ball_point(q,30))
    print('GROUP',q)
    for k,c in enumerate(chains):
        s=ids&set(c)
        if len(s)>=3:
            d=np.linalg.norm(np.diff(P[c],axis=0),axis=1) if len(c)>1 else np.array([0])
            print('  chain n',len(c),'in_text',round(float(in_text[c].mean()),2),'coh',round(coherence(P[c]),2) if len(c)>1 else None,'reg',round(float(d.std()/d.mean()),3),
                  'infinal',any(np.allclose(P[c[len(c)//2]],p) for f in final for p in f[0]),'ends',P[c[0]].round(),P[c[-1]].round())
print('==== spurs')
for q in [(909,538),(2875,1638),(1656,1568),(1430,1778)]:
    ids=set(kt.query_ball_point(q,14))
    print('Q',q)
    for k,(seq,g_,sd) in enumerate(out):
        if ids&set(seq):
            pts=P[seq]
            if len(seq)>1: print('  frag n',len(seq),'reg',round(float(regular(pts)),3),'gaps',len(g_),'used',any(np.allclose(pts[len(pts)//2],p) for f in final for p in f[0]),pts[0].round(),pts[-1].round())
    for k,c in enumerate(chains):
        if ids&set(c) and len(c)>=2: print('   linked n',len(c),'coh',round(coherence(P[c]),2),'reg',round(float(regular(P[c])),3),P[c[0]].round(),P[c[-1]].round())
for q in [(2876,1622),(1656,1552),(919,535),(1435,1780)]:
    print('ring near',q, rings[np.linalg.norm(rings-q,axis=1)<20].round(1).tolist())
