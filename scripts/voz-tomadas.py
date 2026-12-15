# Several takes of the lines given, the one with the shortest pause inside kept (owner, 15/12: the voice
# paused where no one pauses, and a take differs from the next). Then bring them in with voz-radio.py:
#   python scripts/voz-tomadas.py <id,id,...> para-gerar-eventos/voz-radio/gravadas
#   python scripts/voz-radio.py --importar <tmp>/melhores
import json,sys,re,subprocess,shutil,tempfile
from pathlib import Path
import torch,torchaudio
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
ids=sys.argv[1].split(','); seeds=[7,3,42]
G=Path(sys.argv[2]); ROOT=Path(__file__).resolve().parent.parent
d={x['id']:x for x in json.load(open(ROOT/'tools/voz-radio/falas.json',encoding='utf-8')) if x['lang']=='pt'}
def maxpause(f):
    out=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=noise=-38dB:d=0.25','-f','null','-'],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',out)]; du=[float(x) for x in re.findall(r'silence_duration: ([\d.]+)',out)]
    h,m,s=re.search(r'Duration: (\d+):(\d+):([\d.]+)',out).groups(); total=float(s)
    return max([x for a,x in zip(st,du) if a>0.15 and a+x<total-0.1],default=0)
model=ChatterboxMultilingualTTS.from_pretrained(device='cpu')
tmp=Path(tempfile.gettempdir()); out=tmp/'tomadas'; best=tmp/'melhores'; out.mkdir(exist_ok=True); best.mkdir(exist_ok=True)
for i in ids:
    c=d[i]; res=[]
    for seed in seeds:
        torch.manual_seed(seed)
        wav=model.generate(c['say'],language_id='pt',audio_prompt_path=str(G/f"referencia {c['who']}.wav"))
        f=out/f"{i}-{seed}.wav"; torchaudio.save(str(f),wav,model.sr)
        res.append((maxpause(str(f)),seed,f))
    res.sort(); shutil.copy(res[0][2],best/f"{i}.wav")
    print(i,c['who'],c['say'],[(round(a,2),b) for a,b,_ in res],flush=True)
