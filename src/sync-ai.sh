python3 - <<'P'
s=open('engine.js').read();a=s.index('/*AI-START*/\n')+len('/*AI-START*/\n');b=s.index('/*AI-END*/')
open('engine.js','w').write(s[:a]+open('ai.js').read()+s[b:])
P
