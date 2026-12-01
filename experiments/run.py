import os, sys, subprocess, time, resource, json, pathlib
name=sys.argv[1]
p=pathlib.Path('experiments')/name
p.mkdir(parents=True,exist_ok=True)
env=os.environ.copy()
env.update(MAKEFUN_INPUT_DIR='../../kit/practice/input',MAKEFUN_OUTPUT_DIR=str(p/'output'),MAKEFUN_REFERENCE_DIR='../../kit/practice/reference',MAKEFUN_SCORES_DIR=str(p/'scores'))
node=os.environ.get('EXPERIMENT_NODE','node')
t=time.monotonic()
with (p/'run.txt').open('w') as f:
 subprocess.run(['taskset','-c','0',node,sys.argv[2] if len(sys.argv)>2 else 'main.ts'],env=env,stdout=f,check=True)
elapsed=time.monotonic()-t
subprocess.run([node,'../../kit/program/scorer/score.ts'],env=env,check=True)
metrics={'wall_seconds':elapsed,'max_rss_kib':resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,'node':subprocess.check_output([node,'--version'],text=True).strip()}
(p/'metrics.json').write_text(json.dumps(metrics)+'\n')
print((p/'run.txt').read_text(),(p/'scores/scores.json').read_text(),metrics,flush=True)
with open('REPORT.md','a') as f:
 f.write('\n### '+name+'\n\n```text\n'+(p/'run.txt').read_text()+'```\n\nOfficial scorer: `'+(p/'scores/scores.json').read_text().strip()+'`.\n\nSingle-core measurement: `'+json.dumps(metrics)+'`.\n')
