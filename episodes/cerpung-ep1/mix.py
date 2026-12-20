#!/usr/bin/env python3
"""Cerpung EP1 audio mix: Pocket TTS VO + procedural music/SFX/ambience, ducking.
Deterministic (seeded). Output premaster 48k stereo 30.0s; loudnorm done by ffmpeg after."""
import json, os, subprocess, math
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 30.0; N = int(SR*DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(20261220)

LINES = [  # id, file, speaker, set, gap_after
 ("01","01-theo.wav","THEO",1,0.22),("02","02-theo.wav","THEO",1,0.28),
 ("03","03-mrs_alvarez.wav","MRS_ALVAREZ",1,0.18),("04","04-theo.wav","THEO",1,0.42),
 ("05","05-theo.wav","THEO",2,0.22),("06","06-pip.wav","PIP",2,0.32),
 ("07","07-theo.wav","THEO",2,0.28),("08","08-pip.wav","PIP",2,0.48),
 ("09","09-theo.wav","THEO",2,0.32),("10","10-pip.wav","PIP",2,0.65),
 ("11","11-theo.wav","THEO",3,0.28),("12","12-pip.wav","PIP",3,0.22),
 ("13","13-theo.wav","THEO",3,0.42),("14","14-pip.wav","PIP",3,0.0),
]
POST = {  # rubberband pitch ratio, tempo, gain dB
 "THEO": (2**(2.0/12), 1.12, 1.5),
 "PIP": (2**(1.0/12), 1.10, 2.0),
 "MRS_ALVAREZ": (1.0, 1.10, 0.0),
}

def process_line(fn, spk):
    src = os.path.join(HERE,"audio-lines",fn); dst = f"/tmp/ep1-{fn}"
    pitch, tempo, gdb = POST[spk]
    formant = "preserved"
    subprocess.run(["ffmpeg","-y","-v","error","-i",src,"-af",
        f"rubberband=pitch={pitch:.4f}:tempo={tempo}:formant={formant}:pitchq=quality,aresample={SR},volume={gdb}dB",
        dst], check=True)
    x,_ = sf.read(dst); x = x.astype(np.float64)
    idx = np.where(np.abs(x) > 0.015)[0]
    a = max(0, idx[0]-int(0.05*SR)); b = min(len(x), idx[-1]+int(0.09*SR))
    x = x[a:b]
    # gentle fades
    f = int(0.008*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f)
    return x

vo = np.zeros(N); timeline=[]; t=0.06
clips={}
for lid,fn,spk,st,gap in LINES:
    clips[lid]=process_line(fn,spk)
speech=sum(len(c) for c in clips.values())/SR
gaps=sum(g for *_,g in LINES)
target_end=28.55
scale=max(0.7,(target_end-0.06-speech)/gaps) if gaps else 1
print(f"speech {speech:.2f}s gaps {gaps:.2f} scale {scale:.2f}")
set_bounds={}
for lid,fn,spk,st,gap in LINES:
    c=clips[lid]; s=int(t*SR)
    if st not in set_bounds: set_bounds[st]=t
    seg=c.copy()
    if spk=="PIP" and st==2:  # underpass echo
        d=int(0.095*SR); echo=np.zeros(len(seg)+d); echo[:len(seg)]+=seg; echo[d:]+=seg*0.16; seg=echo
    vo[s:s+len(seg)]+=seg[:N-s]
    timeline.append({"id":lid,"speaker":spk,"set":st,"start":round(t,3),"end":round(t+len(c)/SR,3)})
    t+=len(c)/SR+gap*scale
print("last end",timeline[-1]["end"],"set_bounds",set_bounds)

def lp(x,fc,order=2):
    return sosfilt(butter(order,fc,btype="low",fs=SR,output="sos"),x)
def hp(x,fc,order=2):
    return sosfilt(butter(order,fc,btype="high",fs=SR,output="sos"),x)
def env(n,a=0.01,d=None):
    e=np.ones(n); fa=int(a*SR); e[:fa]=np.linspace(0,1,fa)
    fd=int((d or a)*SR); e[-fd:]*=np.linspace(1,0,fd); return e
def place(buf,sig,start,gain=1.0,pan=0.0):
    s=int(start*SR)
    if s>=N: return
    e=min(N,s+len(sig)); sig=sig[:e-s]*gain
    buf[s:e,0]+=sig*math.sqrt((1-pan)/2*2)*0.7071*math.sqrt(2)
    buf[s:e,1]+=sig*math.sqrt((1+pan)/2*2)*0.7071*math.sqrt(2)

# ---- music: pluck arpeggio + pad + bass, Am F C G -> lift, 112 BPM 8ths
music=np.zeros((N,2))
chords=[(220.0,[440,523.25,659.25,880]),(174.61,[349.23,440,523.25,698.46]),
        (261.63,[523.25,659.25,783.99,1046.5]),(196.0,[392,493.88,587.33,783.99])]
step=60/112/2; bar=step*8
def pluck(f,dur=0.55):
    n=int(dur*SR); tt=np.arange(n)/SR
    return (np.sin(2*np.pi*f*tt)+0.45*np.sin(4*np.pi*f*tt)+0.18*np.sin(6*np.pi*f*tt))*np.exp(-tt*7)*0.5
def pad(freqs,dur):
    n=int(dur*SR); tt=np.arange(n)/SR; y=np.zeros(n)
    for f in freqs:
        for det in (-3,3):
            y+=np.sin(2*np.pi*f*2**(det/1200)*tt)
    return lp(y/len(freqs)/2,1400)*env(n,0.4,0.4)*0.16
def bass(f,dur):
    n=int(dur*SR); tt=np.arange(n)/SR
    return np.sin(2*np.pi*f/2*tt)*env(n,0.02,0.15)*0.30
bt=0.0; bi=0
while bt < DUR:
    root,notes=chords[bi%4]
    # final bar: resolve C major sparkle
    if bt>26.5: root,notes=chords[2]
    place(music,pad(notes[:3],bar+0.3),bt,0.9)
    place(music,bass(root,bar*0.95),bt,0.8)
    for i in range(8):
        f=notes[[0,1,2,3,2,1,2,3][i]]
        place(music,pluck(f),bt+i*step,0.34,pan=(-0.25 if i%2 else 0.25))
    bt+=bar; bi+=1
# shadow motif chime at payoff (line 11) + final
for st0 in (28.62,):
    for i,f in enumerate([659.25,783.99,1046.5]):
        place(music,pluck(f,0.9),st0+i*0.13,0.5)

# duck music under VO (-5 dB, smoothed)
vo_env=lp(np.abs(vo),18); vo_env/= (vo_env.max()+1e-9)
duck=1-0.72*np.clip(vo_env*2.6,0,1)
music*=duck[:,None]
# dynamic arc: quieter hook, dip before payoff, lift at payoff/final
tt=np.arange(N)/SR; arc=np.ones(N)*0.85
arc[tt<6.85]=0.68
dip=(tt>timeline[9]["end"]-0.2)&(tt<timeline[10]["start"]+0.3); arc[dip]=0.30
arc[tt>=timeline[11]["start"]]=1.18
arc[tt>=timeline[13]["start"]]=1.05
arc=lp(arc,2.0); music*=arc[:,None]

# ---- ambience per set + SFX (all synthesized, seeded)
amb=np.zeros((N,2)); sfx=np.zeros((N,2))
b2=set_bounds.get(2,9.5); b3=set_bounds.get(3,20.5)
noise=rng.standard_normal(N)
# set1: morning traffic wash + birds
seg=lp(noise,420)*0.05; seg[int(b2*SR):]=0; place(amb,seg,0,1)
for bt0 in rng.uniform(0.3,b2-0.3,14):
    n=int(0.16*SR); tt=np.arange(n)/SR; f0=rng.uniform(2400,3800)
    chirp=np.sin(2*np.pi*(f0*tt+900*tt**2))*env(n,0.02,0.06)*0.05
    place(amb,chirp,bt0,1,pan=rng.uniform(-0.7,0.7))
# set2: underpass hum + drips
hum=np.sin(2*np.pi*100*np.arange(N)/SR)*0.012+lp(noise,300)*0.035
hum[:int(b2*SR)]=0; hum[int(b3*SR):]=0; place(amb,hum,0,1)
for dt0 in rng.uniform(b2+0.4,b3-0.4,9):
    n=int(0.22*SR); tt=np.arange(n)/SR
    drip=np.sin(2*np.pi*(1500-2600*tt)*tt)*np.exp(-tt*22)*0.10
    place(sfx,drip,dt0,1,pan=rng.uniform(-0.6,0.6))
# set3: rooftop wind
wind=lp(rng.standard_normal(N),650)
wind*= (0.5+0.5*np.sin(2*np.pi*0.13*np.arange(N)/SR))**2
wind[:int(b3*SR)]=0; place(amb,wind*0.055,0,1)
# crossfades at set bounds (0.5s)
for b in (b2,b3):
    s=int((b-0.25)*SR); e=int((b+0.25)*SR)
    amb[s:e]*=np.linspace(1,0.55,e-s)[:,None]  # dip through transition
# SFX: paper note, school bell, whooshes, footsteps, trip thud, sparkle
def whoosh(dur=0.7):
    n=int(dur*SR); y=hp(lp(rng.standard_normal(n),2600),300)
    return y*env(n,0.25,0.3)*0.22
place(sfx,whoosh(),b2-0.35,1); place(sfx,whoosh(0.9),b3-0.4,1)
paper=hp(rng.standard_normal(int(0.35*SR)),2500)*env(int(0.35*SR),0.03,0.15)*0.10
place(sfx,paper,timeline[1]["start"]+0.15,1,pan=-0.3)
bell_t=np.arange(int(1.2*SR))/SR
bell=(np.sin(2*np.pi*1568*bell_t)+0.5*np.sin(2*np.pi*2093*bell_t))*np.exp(-bell_t*3.2)*0.10
place(sfx,bell,timeline[3]["end"]+0.05,1,pan=0.4)
for ft in np.arange(timeline[4]["start"],timeline[6]["start"],0.34):  # running steps set2
    n=int(0.07*SR); th=lp(rng.standard_normal(n),500)*env(n,0.005,0.05)*0.20
    place(sfx,th,ft,1,pan=rng.uniform(-0.3,0.3))
for ft in np.arange(b3+0.2,DUR-0.6,0.55):  # gravel steps rooftop, slow
    n=int(0.09*SR); th=hp(lp(rng.standard_normal(n),1800),500)*env(n,0.005,0.06)*0.07
    place(sfx,th,ft,1,pan=rng.uniform(-0.4,0.4))

mix=np.zeros((N,2))
mix[:,0]+=vo*1.18; mix[:,1]+=vo*1.18
mix+=music*0.50+amb*0.7+sfx*0.9
# tail: gentle decay last 0.5s, no hard cut (loop-friendly)
mix[int(29.5*SR):]*=np.linspace(1,0.25,int(0.5*SR))[:,None]
sf.write(os.path.join(HERE,"premaster.wav"),mix,SR,subtype="PCM_16")
json.dump({"timeline":timeline,"set_bounds":{str(k):round(v,3) for k,v in set_bounds.items()},
           "speech_s":round(speech,2),"gap_scale":round(scale,3)},
          open(os.path.join(HERE,"timeline.json"),"w"),indent=1)
print("premaster written, peak",round(float(np.max(np.abs(mix))),3))
