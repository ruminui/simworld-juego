"""Original instrumental loop: Costa de feria. No samples or borrowed melody."""
import numpy as np, wave, math
from pathlib import Path
sr=44100;bpm=132;beat=60/bpm;bars=16;N=round(sr*beat*4*bars)
mix=np.zeros((N,2),np.float64);rng=np.random.default_rng(20261223)
def add(note,start,length,amp,voice,pan):
 n=int(sr*length);t=np.arange(n)/sr;freq=440*2**((note-69)/12);phase=2*np.pi*freq*t
 attack=np.minimum(1,t/(.018 if voice=='reed' else .006));release=np.minimum(1,(length-t)/.055).clip(0,1)
 if voice=='keys':
  signal=(np.sin(phase)+.36*np.sin(2.003*phase)+.21*np.sin(3.001*phase)+.10*np.sin(4.01*phase))*np.exp(-t*4.5)
 elif voice=='reed':
  vib=.0025*np.sin(2*np.pi*5*t)*phase
  signal=.78*np.sin(phase+vib)+.24*np.sin(3*phase)+.075*np.sin(5*phase)
  attack=np.minimum(1,t/.034)
 elif voice=='bass':signal=(np.sin(phase)+.35*np.sin(2*phase)+.16*np.sin(3*phase))*np.exp(-t*4)
 else:signal=(np.sin(phase)+.38*np.sin(2.76*phase)+.14*np.sin(5.4*phase))*np.exp(-t*8)
 signal*=amp*attack*release
 # wrap note tails exactly at loop boundary
 idx=(round(start*sr)+np.arange(n))%N
 for ch,g in enumerate([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)]):np.add.at(mix[:,ch],idx,signal*g)
def brush(start,amp,pan):
 n=int(.08*sr);t=np.arange(n)/sr;x=rng.normal(0,1,n);x=np.diff(np.r_[0,x]);x*=np.exp(-t*60)*np.minimum(t/.004,1)*amp
 idx=(round(start*sr)+np.arange(n))%N
 for ch,g in enumerate([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)]):np.add.at(mix[:,ch],idx,x*g)
# Original chord changes (major ragtime-inspired), arranged in 4 phrases.
chords=[(48,[60,64,67,69]),(45,[57,60,64,67]),(50,[57,60,65,69]),(43,[59,62,65,67]),(48,[60,64,67,69]),(52,[59,62,64,68]),(45,[57,60,64,67]),(43,[59,62,65,67]),(53,[60,65,69,72]),(48,[60,64,67,69]),(50,[57,60,65,69]),(43,[59,62,65,67]),(52,[59,62,64,68]),(45,[57,60,64,67]),(50,[57,60,65,69]),(43,[59,62,65,67])]
mel=[
 [(0,76,.65),(.67,79,.32),(1.33,81,.48),(2,79,.68),(3,74,.67)],
 [(0,72,.65),(.67,76,.30),(1.33,79,.45),(2,76,.56),(3,72,.67)],
 [(0,77,.65),(.67,81,.32),(1.33,79,.52),(2,77,.6),(3,74,.66)],
 [(0,71,.56),(.67,74,.33),(1.33,77,.5),(2,74,.65),(3,71,.66)],
 [(0,76,.65),(.67,74,.34),(1.33,72,.5),(2,67,.72),(3,72,.56)],
 [(0,76,.55),(.67,80,.33),(1.33,83,.45),(2,80,.66),(3,76,.65)],
 [(0,81,.7),(1,79,.55),(2,76,.55),(2.67,72,.3),(3.33,76,.45)],
 [(0,74,.64),(.67,71,.32),(1.33,67,.70),(2.67,71,.34),(3.33,74,.43)],
 [(0,81,.6),(.67,84,.34),(1.33,81,.45),(2,77,.75),(3,79,.66)],
 [(0,76,.59),(.67,79,.35),(1.33,81,.5),(2,79,.69),(3,67,.53)],
 [(0,74,.6),(.67,77,.34),(1.33,81,.46),(2,84,.68),(3,81,.55)],
 [(0,79,.55),(.67,77,.34),(1.33,74,.5),(2,71,.60),(3,74,.67)],
 [(0,76,.6),(.67,80,.34),(1.33,83,.5),(2,86,.72),(3,83,.6)],
 [(0,81,.70),(.67,79,.34),(1.33,76,.5),(2,72,.65),(3,76,.6)],
 [(0,77,.65),(.67,74,.3),(1.33,72,.55),(2,74,.65),(3,77,.6)],
 [(0,79,.65),(.67,77,.3),(1.33,74,.5),(2,71,.6),(3,74,.5)]
]
for b,(root,notes) in enumerate(chords):
 start=b*4*beat
 for i,n in enumerate([root,root+7,root,root+7]):add(n,start+i*beat,beat*.77,.105,'bass',-.28)
 for off in [1,3]:
  for n in notes:add(n,start+off*beat,beat*.48,.041,'keys',-.34)
 for off in [.67,2.67]:add(notes[-1]+12,start+off*beat,beat*.28,.020,'bell',.45)
 for off in [1,3]:brush(start+off*beat,.018,.2)
 for off,n,dur in mel[b]:add(n,start+off*beat,dur*beat,.106,'reed',.16);add(n,start+off*beat,dur*beat*.75,.025,'keys',.4)
# Soft short echo, no external samples; circular delay preserves seamless boundary.
mix+=np.roll(mix,round(sr*.12),axis=0)*.08
mix=np.tanh(mix*1.7);mix*=.63/max(abs(mix).max(),1e-8)
path=Path(__file__).parent/'temp.wav'
with wave.open(str(path),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((mix*32767).astype('<i2').tobytes())
print('duration',N/sr,'peak',abs(mix).max(),'rms',np.sqrt((mix**2).mean()))
