#!/usr/bin/env python3
"""Cerpung train 65s mix. VO Pocket (rosa=fantine, milo=marius) + Kokoro (elias, vex, wren); ElevenLabs key unavailable. Per-speaker pitch to F0
bands, highlight chunks +1.8/-0.7dB, radio/whisper FX, pizzicato tension
music w/ total drop at pin pull, snow wind + rail click-clack ambience
(speed-profile synced, never stops before split), diegetic SFX (signal
bell, pin, switch, padlocks, brake key, truck flee), ducking, macro arc,
limiter + ONE linear gain to -14 LUFS. Run: tts-torch-venv python mix.py"""
import json, math, os, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR=48000; DUR=65.0; N=int(SR*DUR)
HERE=os.path.dirname(os.path.abspath(__file__))
rng=np.random.default_rng(20261221)
TARGET_RMS={"hook":0.125,"excited":0.118,"neutral":0.110,"warm":0.110,
            "payoff":0.128,"whisper":0.090,"radio":0.112}
PITCH={"VEX":0.92,"ELIAS":0.94,"ROSA":1.05,"WREN":1.22,"MILO":1.36}
SILENCE_CAP=0.5

def cap_silence(x,cap_s):
    thr=0.015;cap=int(cap_s*SR);loud=np.abs(x)>thr;out=[];i=0
    while i<len(x):
        j=i
        while j<len(x) and loud[j]==loud[i]: j+=1
        run=x[i:j]
        if not loud[i] and len(run)>cap:
            keep=cap//2;run=np.concatenate([run[:keep],run[-keep:]])
        out.append(run);i=j
    return np.concatenate(out) if out else x

def ffmpeg_af(x,af,tag,sr_in=SR):
    src,dst=f"/tmp/train-{tag}-in.wav",f"/tmp/train-{tag}-out.wav"
    sf.write(src,x,sr_in,subtype="PCM_16")
    subprocess.run(["ffmpeg","-y","-v","error","-i",src,"-af",af,dst],check=True)
    y,_=sf.read(dst);return y.astype(np.float64)

def process_chunk(fn,hl_pos):
    x,sr0=sf.read(os.path.join(HERE,"audio-phrases",fn))
    x=ffmpeg_af(x.astype(np.float64),
        f"aresample={SR},highpass=f=70,equalizer=f=4000:t=o:w=1:g=1.5",
        fn.replace(".wav",""),sr_in=sr0)
    idx=np.where(np.abs(x)>0.015)[0]
    a=max(0,idx[0]-int(0.01*SR));b=min(len(x),idx[-1]+int(0.03*SR))
    x=cap_silence(x[a:b],SILENCE_CAP)
    x=x*10**((1.8 if hl_pos else -0.7)/20)
    f=int(0.008*SR);x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f)
    return x

spec=json.load(open(os.path.join(HERE,"lines.json")))
vo=np.zeros(N);timeline=[]
for li,rec in enumerate(spec["lines"]):
    lid,spk=rec["id"],rec["speaker"];w0,w1=rec["window"]
    parts=[process_chunk(f"{lid}-{spk.lower()}-p{pi}.wav",c[2])
           for pi,c in enumerate(rec["chunks"])]
    pauses=[c[1] for c in rec["chunks"]]
    buf=[]
    for part,pause in zip(parts,pauses):
        buf.append(part)
        if pause: buf.append(np.zeros(int(pause*SR)))
    line=np.concatenate(buf)
    # tempo fit into window (cap 1.28; stretch slow payoff lines to 0.88)
    dur=len(line)/SR;win=w1-w0;fit=1.0
    if dur>win: fit=min(1.28,dur/win)
    elif dur<win*0.72: fit=max(0.88,dur/(win*0.85))
    af=f"rubberband=tempo={fit:.3f}:pitch={PITCH[spk]:.3f}:formant=preserved:pitchq=quality"
    if rec["gain_class"]=="radio": af+=",highpass=f=250,lowpass=f=3800"
    if rec["gain_class"]=="whisper": af+=",lowpass=f=6000"
    line=ffmpeg_af(line,af,f"line{lid}")
    mask=np.abs(line)>0.015
    rms=float(np.sqrt(np.mean(line[mask]**2)))+1e-9
    gain=min(6.0,max(0.5,TARGET_RMS[rec["gain_class"]]/rms))
    line=line*gain
    s=int(w0*SR);e=min(N,s+len(line));vo[s:e]+=line[:e-s]
    timeline.append({"id":lid,"speaker":spk,"start":w0,
        "end":round(w0+len(line)/SR,3),"window":[w0,w1],"text":rec["text"],
        "highlights":rec["highlights"],"gain_class":rec["gain_class"],
        "fit_tempo":round(fit,3),"pitch":PITCH[spk]})
    print(lid,spk,w0,"->",timeline[-1]["end"],f"fit x{fit:.2f}")
sf.write(os.path.join(HERE,"vo-stem.wav"),vo,SR,subtype="PCM_16")
json.dump(timeline,open(os.path.join(HERE,"timeline.json"),"w"),indent=1)

FPS=30;FRAMES=int(DUR*FPS);spf=SR//FPS
frame_rms=np.sqrt(np.mean(vo[:FRAMES*spf].reshape(FRAMES,spf)**2,axis=1))
envelope={}
for spk in ("ELIAS","VEX","ROSA","WREN","MILO"):
    vals=np.zeros(FRAMES)
    for t in timeline:
        if t["speaker"]!=spk: continue
        a,b=int(t["start"]*FPS),min(FRAMES,int(math.ceil(t["end"]*FPS)))
        seg=np.clip(frame_rms[a:b]/0.22,0,1)
        for i in range(1,len(seg)): seg[i]=max(seg[i],0.6*seg[i-1])
        vals[a:b]=np.maximum(vals[a:b],seg)
    envelope[spk]=[round(float(v),3) for v in vals]
json.dump({"fps":FPS,"frames":FRAMES,"source":"vo-stem.wav frame RMS/0.22",
           "speakers":envelope},open(os.path.join(HERE,"vo-envelope.json"),"w"),indent=1)
print("envelope",{k:sum(v>0.06 for v in vals) for k,vals in envelope.items()})

def lp(x,fc,o=2): return sosfilt(butter(o,fc,btype="low",fs=SR,output="sos"),x)
def hp(x,fc,o=2): return sosfilt(butter(o,fc,btype="high",fs=SR,output="sos"),x)
def env(n,a=0.01,d=None):
    e=np.ones(n);fa=int(a*SR);e[:fa]=np.linspace(0,1,fa)
    fd=int((d or a)*SR);e[-fd:]=np.linspace(1,0,fd);return e
def place(buf,sig,start,gain=1.0,pan=0.0):
    s=int(start*SR)
    if s>=N: return
    e=min(N,s+len(sig));sig=sig[:e-s]*gain
    buf[s:e,0]+=sig*math.sqrt(1-pan)*0.7071
    buf[s:e,1]+=sig*math.sqrt(1+pan)*0.7071
tt=np.arange(N)/SR
def speed_at(t):
    if t<31.5: return 1.0
    if t<37.5: return 1+(0.45-1)*(t-31.5)/6
    if t<53: return 0.45
    if t<57.5: return 0.45+(0.08-0.45)*(t-53)/4.5
    return 0.03

# ---- music: pizzicato strings Dm tension -> warm major at station ----
music=np.zeros((N,2))
def pluck(f,dur=0.42,bright=1.0):
    n=int(dur*SR);t2=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t2)+0.45*bright*np.sin(4*np.pi*f*t2)
            +0.18*bright*np.sin(6*np.pi*f*t2))*np.exp(-t2*9)*0.5
def pad(freqs,dur):
    n=int(dur*SR);t2=np.arange(n)/SR;y=np.zeros(n)
    for f in freqs:
        for det in (-3,3): y+=np.sin(2*np.pi*f*2**(det/1200)*t2)
    return lp(y/len(freqs)/2,1400)*env(n,0.4,0.4)*0.16
def bass(f,dur):
    n=int(dur*SR);t2=np.arange(n)/SR
    return np.sin(2*np.pi*f/2*t2)*env(n,0.02,0.15)*0.30
def bell(f=1568,dur=1.6,gain=0.16):
    n=int(dur*SR);t2=np.arange(n)/SR;y=np.zeros(n)
    for mult,amp,dec in [(1,1,3.2),(2.76,0.55,5.5),(5.4,0.28,9),(8.9,0.12,14)]:
        y+=amp*np.sin(2*np.pi*f*mult*t2)*np.exp(-t2*dec)
    return y*gain
tense=[(146.83,[293.66,349.23,440.0,587.33]),   # Dm
       (116.54,[233.08,293.66,349.23,466.16]),  # Bb
       (174.61,[349.23,440.0,523.25,698.46]),   # F
       (110.0,[220.0,277.18,329.63,440.0])]     # A
warm=[(174.61,[349.23,440.0,523.25,698.46]),(130.81,[261.63,329.63,392.0,523.25]),
      (146.83,[293.66,349.23,440.0,587.33]),(116.54,[233.08,293.66,349.23,466.16])]
step=60/132/2;bar=step*8;bt,bi=0.0,0
while bt<DUR:
    root,notes=(warm if bt>=57.5 else tense)[bi%4]
    place(music,pad(notes[:3],bar+0.3),bt,0.85)
    place(music,bass(root,bar*0.95),bt,0.8)
    for i in range(8):
        place(music,pluck(notes[[0,1,2,3,2,1,2,3][i]]),bt+i*step,0.30,
              pan=(-0.25 if i%2 else 0.25))
    bt+=bar;bi+=1
for t0 in (8.6,25.0,44.6):  # bell motif (quiet, musical — not the signal bell)
    place(music,bell(1174.7,1.2,0.05),t0,1,pan=0.2)
for i,f in enumerate([698.46,880.0,1046.5]):  # arrival sparkle
    place(music,pluck(f,0.9),57.7+i*0.14,0.45)
for i,f in enumerate([587.33,698.46,880.0]):  # memory-line warmth
    place(music,pluck(f,1.1),59.7+i*0.16,0.4)
# duck under VO
vo_abs=np.abs(vo);follow=np.zeros(N);level=0.0
a_att=1-math.exp(-1/(0.012*SR));a_rel=1-math.exp(-1/(0.250*SR));hop=SR//1000
for i in range(0,N,hop):
    peak=float(vo_abs[i:i+hop].max())
    level+=(a_att if peak>level else a_rel)*(peak-level)
    follow[i:i+hop]=level
music*=(1-0.80*np.clip(follow/0.35,0,1))[:,None]
arc=np.ones(N)*0.85
arc[tt<7.5]=0.72;arc[(tt>=7.5)&(tt<18.5)]=0.62
arc[(tt>=18.5)&(tt<27)]=0.80;arc[(tt>=27)&(tt<40)]=1.0
arc[(tt>=40)&(tt<42)]=0.07                      # TOTAL DROP at pin pull
arc[(tt>=42)&(tt<49)]=1.05;arc[(tt>=49)&(tt<55)]=0.95
arc[(tt>=55)&(tt<57.5)]=0.55;arc[(tt>=57.5)&(tt<62)]=1.15
arc[tt>=62]=0.45;arc[tt>=63.5]=0.22
music*=lp(arc,2.0)[:,None]

# ---- ambience: snow wind + rail click-clack + rumble + steam ----
amb=np.zeros((N,2));sfx=np.zeros((N,2))
wind=lp(rng.standard_normal(N),650)
wind_env=0.35+0.65*np.clip(0.5+0.5*np.sin(2*np.pi*0.07*tt+1.0),0,1)
ext=np.ones(N)*0.45
for a,b,g in [(14.5,16.5,1.0),(29,42,1.0),(47,49,0.9),(55,59.5,0.8)]:
    ext[int(a*SR):int(b*SR)]=g
place(amb,wind*wind_env*lp(ext,1.0)*0.05,0,1)
place(amb,lp(rng.standard_normal(N),180)*0.035,0,1)  # car rumble
def click(gain=0.10):
    n=int(0.07*SR);t2=np.arange(n)/SR
    return (lp(rng.standard_normal(n),900)*np.exp(-t2*55)
            +np.sin(2*np.pi*95*t2)*np.exp(-t2*40)*0.6)*gain
phase=0.0;tcur=0.0
while tcur<57.5:  # click-clack pairs, tempo follows speed, never stops pre-split
    sp=speed_at(tcur);interval=0.58/max(sp,0.12)
    g=0.10*min(1.0,0.35+sp)
    place(amb,click(g),tcur,1,pan=-0.15)
    place(amb,click(g*0.85),tcur+0.11/max(sp,0.3),1,pan=0.15)
    tcur+=interval
def hiss(dur=0.8,gain=0.05):
    n=int(dur*SR);return hp(rng.standard_normal(n),2500)*env(n,0.12,0.35)*gain
for t0,g in [(5.8,0.05),(16.8,0.07),(31.8,0.08),(37.8,0.06),(53.9,0.09),(57.6,0.08)]:
    place(amb,hiss(1.0,g),t0,1,pan=0.3)

# ---- diegetic SFX ----
def thud(gain=0.16,dur=0.25):
    n=int(dur*SR);t2=np.arange(n)/SR
    return lp(rng.standard_normal(n),300)*np.exp(-t2*16)*gain
def clank(f=740,gain=0.14,dur=0.5):
    n=int(dur*SR);t2=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t2)*np.exp(-t2*14)
            +np.sin(2*np.pi*f*2.7*t2)*0.5*np.exp(-t2*22)
            +hp(rng.standard_normal(n),3000)*0.25*np.exp(-t2*30))*gain
def rattle(dur=0.5,gain=0.07):
    n=int(dur*SR);y=hp(rng.standard_normal(n),3500)
    gate=(rng.random(n)>0.82).astype(float)
    return y*np.convolve(gate,np.ones(160)/160,mode="same")*env(n,0.03,0.12)*gain
def meow(gain=0.07,dur=0.42,f0=720,f1=480):
    n=int(dur*SR);t2=np.arange(n)/SR
    f=f0+(f1-f0)*(t2/dur)**1.4;ph=2*np.pi*np.cumsum(f)/SR
    return lp(np.sin(ph)+0.35*np.sin(2*ph),2200)*env(n,0.05,0.16)*gain
def creak(dur=0.9,gain=0.06):
    n=int(dur*SR);t2=np.arange(n)/SR
    f=140+60*np.sin(2*np.pi*1.7*t2)
    return lp(np.sin(2*np.pi*np.cumsum(f)/SR),700)*env(n,0.15,0.3)*gain
place(sfx,thud(0.22),0.08,1,pan=0.1);place(sfx,clank(520,0.10),0.12,1,pan=-0.2)  # hook jolt
place(sfx,bell(2093,0.7,0.045),8.55,1,pan=0.25)        # Elias taps signal bell (plant)
place(sfx,meow(0.06),17.0,1,pan=0.3)                   # Biscuit, once, at hatch
place(sfx,rattle(0.4,0.06),23.1,1,pan=0.4)             # dining door handle (near-caught)
place(sfx,bell(3136,0.35,0.02),24.25,1,pan=0.2)        # collar bell muffled by cloth
for i in range(3): place(sfx,thud(0.13),27.6+i*0.45,1,pan=-0.2+0.2*i)  # money bags
place(sfx,rattle(0.7,0.08),34.25,1,pan=0.25)           # throttle chain
place(sfx,clank(1180,0.12,0.3),34.95,1,pan=0.25)       # throttle padlock
for i,t0 in enumerate([38.4,39.2]):                    # Elias snow crunch steps
    place(sfx,lp(rng.standard_normal(int(0.22*SR)),500)*env(int(0.22*SR),0.02,0.12)*0.16,t0,1,pan=-0.2)
place(sfx,bell(1568,1.8,0.20),40.02,1,pan=-0.1)        # SIGNAL BELL (the payoff sound)
place(sfx,bell(1568,1.8,0.17),40.48,1,pan=-0.1)
place(sfx,clank(660,0.18,0.6),40.85,1,pan=0.2)         # pin pulled
place(sfx,clank(440,0.16,0.8),41.3,1,pan=0)            # coupling separates
place(sfx,rattle(0.8,0.07),41.35,1,pan=0.2)            # chains
place(sfx,creak(0.8,0.07),45.45,1,pan=-0.25)           # switch lever
place(sfx,clank(520,0.18,0.6),45.75,1,pan=-0.25)
place(sfx,clank(1320,0.12,0.3),46.25,1,pan=-0.2)       # switch padlock
place(sfx,clank(1760,0.08,0.35),46.55,1,pan=-0.15)     # handle taken
place(sfx,creak(0.6,0.08),49.55,1,pan=0.2)             # Vex brake lever in vain
place(sfx,clank(2093,0.07,0.25),50.2,1,pan=0.2)        # empty keyhole click
place(sfx,clank(1568,0.10,0.3),53.45,1,pan=-0.2)       # Milo key in + turn
place(sfx,hiss(1.4,0.10),53.8,1,pan=0)                 # brake sparks/hiss
place(sfx,creak(1.1,0.07),56.4,1,pan=0.3)              # weak bridge creaks
place(sfx,thud(0.26,0.5),56.85,1,pan=0)                 # snow buffer stop
# truck: engine start + flee pan right, fading
n=int(2.2*SR);t2=np.arange(n)/SR
eng=lp(np.sin(2*np.pi*(55+38*t2/2.2)*t2)+0.5*np.sin(2*np.pi*(110+76*t2/2.2)*t2),500)
eng*=env(n,0.08,0.7)*0.14
place(sfx,eng,56.1,1,pan=-0.3);place(sfx,eng*0.6,56.9,1,pan=0.45)
mur=hp(lp(rng.standard_normal(N),900),300)
mur_env=np.zeros(N);q0,q1=int(57.7*SR),int(59.6*SR)
mur_env[q0:q1]=np.linspace(0,1,q1-q0)**0.6
mur_env[int(59.0*SR):q1]*=np.linspace(1,0.1,q1-int(59.0*SR))
place(amb,mur*mur_env*0.045,0,1)                       # platform relief murmur
place(sfx,meow(0.05,0.35,820,640),58.6,1,pan=0.3)      # Biscuit happy
place(sfx,hp(rng.standard_normal(int(0.5*SR)),1800)*env(int(0.5*SR),0.08,0.25)*0.06,62.25,1,pan=-0.1)  # map paper
place(sfx,thud(0.08,0.15),63.0,1,pan=0.2)              # paw tap on map dot
place(sfx,bell(1568,1.4,0.035),64.55,1,pan=-0.1)       # loop bell echo
for t0 in (5.5,31.55):                                 # radio static bursts
    place(sfx,hp(rng.standard_normal(int(0.18*SR)),1200)*env(int(0.18*SR),0.01,0.08)*0.05,t0,1)

mix=np.stack([vo,vo],axis=1)+music+amb+sfx
seg_gain=np.ones(N)
for a,b,g in [(0,7.5,0.90),(7.5,18.5,0.88),(18.5,27,0.96),(27,40,1.08),
              (40,42,0.98),(42,49,1.12),(49,55,1.05),(55,57.5,0.95),
              (57.5,62,1.06),(62,65,0.80)]:
    seg_gain[int(a*SR):int(b*SR)]=g
mix*=lp(seg_gain,1.5)[:,None]
print("premaster peak",round(float(np.max(np.abs(mix))),3))
sf.write(os.path.join(HERE,"premaster.wav"),mix,SR,subtype="PCM_16")

pre=os.path.join(HERE,"premaster.wav");master=os.path.join(HERE,"master-65s.wav")
def measure(path):
    out=subprocess.run(["ffmpeg","-i",path,"-af",
        "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json","-f","null","-"],
        capture_output=True,text=True).stderr
    m=json.loads(out[out.rindex("{"):out.rindex("}")+1])
    return float(m["input_i"]),float(m["input_tp"]),float(m["input_lra"])
limit=0.42
for _ in range(5):
    limited="/tmp/train-limited.wav"
    subprocess.run(["ffmpeg","-y","-v","error","-i",pre,"-af",
        f"alimiter=limit={limit}:attack=2:release=80:level=false",
        "-c:a","pcm_s16le",limited],check=True)
    li,ltp,llra=measure(limited);gain_db=-14.0-li
    print(f"limited limit={limit:.3f} I={li:.2f} TP={ltp:.2f} LRA={llra:.2f} "
          f"-> gain {gain_db:+.2f} dB, predicted TP {ltp+gain_db:.2f}")
    if ltp+gain_db<=-1.6: break
    limit*=0.82
subprocess.run(["ffmpeg","-y","-v","error","-i",limited,"-af",
    f"volume={gain_db:.3f}dB","-c:a","pcm_s16le",master],check=True)
for ext,args in [("mp3",["-c:a","libmp3lame","-b:a","192k"]),
                 ("m4a",["-c:a","aac","-b:a","192k","-ar","48000"])]:
    subprocess.run(["ffmpeg","-y","-v","error","-i",master,*args,
        os.path.join(HERE,f"master-65s.{ext}")],check=True)
mi,mtp,mlra=measure(master)
print(f"MASTER 65.0s I={mi:.2f} LUFS TP={mtp:.2f} dBTP LRA={mlra:.2f} LU")
json.dump({"duration_s":DUR,"lufs_i":mi,"true_peak_dbtp":mtp,"lra_lu":mlra},
          open(os.path.join(HERE,"master-stats.json"),"w"),indent=1)
