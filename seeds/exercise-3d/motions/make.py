"""make.py <clone> [ids]: builds the male clips of z_calistenia and puts them in the clone's catalogue."""
import os, sys, json, shutil, time
from pathlib import Path
src = Path(sys.argv[1]); shutil.copy(Path(__file__).parent / 'z_calistenia.py', src / 'motions/sets/z_calistenia.py'); sys.path.insert(0, str(src / 'motions')); os.chdir(src)
import build, lib, mistakes
from concurrent.futures import ProcessPoolExecutor
def main():
    want = sys.argv[2:]; mine = [i for i, e in enumerate(lib.ALL) if e['set'] == 'z_calistenia']; pick = [i for i in mine if not want or lib.ALL[i]['id'] in want]; t = time.time()
    with ProcessPoolExecutor(6) as pool:
        for line in pool.map(build.build, [(i, 'male') for i in pick]): print(line)
    f = build.DATA / 'catalog.json'; ids = {lib.ALL[i]['id'] for i in mine}; rest = [e for e in json.loads(f.read_text()) if e['id'] not in ids and e.get('set') != 'z_calistenia']
    f.write_text(json.dumps(rest + [dict(id=e['id'], name=e['name'], muscles=[dict(name=m, share=s) for m, s in e['muscles']], mistakes=[dict(id=m[0], label=m[1], region=m[2]) for m in mistakes.of(e)], frames=round(e['seconds'] * build.FPS), fps=build.FPS, set=e['set']) for i in mine for e in [lib.ALL[i]] if (build.DATA / f"clips/{e['id']}-male.bin").exists()], indent=1)); print(len(pick), 'built', round(time.time() - t), 's')
if __name__ == '__main__': main()
