#!/usr/bin/env python3
"""ElevenLabs VO for cerpung library benchmark iterasi 3 (user-authorized,
API direct). Key ONLY from env EL_API_KEY at runtime; never written.
Casting: ORTIZ=Jessica, WALTER=Liam, CHAIR=Brian.
Speaker ids stay maya/ben/ceo internally (scene data reuse)."""
import json, os, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ["EL_API_KEY"]
VOICES = {"MAYA": "cgSgspJ2msm6clMCkdW9",   # Jessica
          "BEN": "TX3LPaxmHKxFdv7VOQHJ",    # Liam
          "CEO": "nPczCjzI2devNBz1zQrb"}    # Brian
LINES = [
 ("01","MAYA",(0.15,2.6),"Two hundred forty-one thousand dollars. For one book.",[("Two",0)],"hook"),
 ("02","BEN",(2.85,4.95),"It was ten cents a day!",[("ten",0)],"excited"),
 ("03","MAYA",(5.25,7.25),"In nineteen eighty-six. Watch.",[("eighty-six",0)],"excited"),
 ("04","BEN",(7.5,9.35),"I borrowed it for one weekend!",[("weekend",0)],"neutral"),
 ("05","MAYA",(9.6,12.9),"The charter adds five hundred dollars. Every month.",[("five",0)],"neutral"),
 ("06","BEN",(13.15,15.65),"Five hundred? For forty years?",[("forty",0)],"excited"),
 ("07","MAYA",(15.9,18.45),"Four hundred eighty months of fees.",[("eighty",0)],"neutral"),
 ("08","CEO",(19.05,22.2),"Stop! That fine is worth more than this building!",[("building",0)],"payoff"),
 ("09","BEN",(22.45,24.2),"More than the library?",[("library",0)],"excited"),
 ("10","CEO",(24.45,27.15),"This building? Two hundred thousand dollars.",[("Two",0)],"neutral"),
 ("11","MAYA",(27.4,29.3),"So we waive the fine?",[("waive",0)],"neutral"),
 ("12","CEO",(29.95,33.35),"The charter forbids it. The town must collect.",[("collect",0)],"payoff"),
 ("13","BEN",(33.6,35.35),"I have eleven dollars.",[("eleven",0)],"excited"),
 ("14","CEO",(35.6,37.9),"Then we pay you... with the library.",[("library",0)],"payoff"),
 ("15","MAYA",(38.15,39.95),"Walter, you own the library.",[("own",0)],"warm"),
 ("16","BEN",(40.5,42.45),"First rule: fines are gone. Forever.",[("gone",0)],"payoff"),
 ("17","MAYA",(44.0,45.45),"Who owes who?",[("owes",0)],"payoff"),
]

def synth(spk, text):
    import subprocess, tempfile
    body = json.dumps({
        "text": text, "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.38, "similarity_boost": 0.8,
                           "style": 0.55, "use_speaker_boost": True},
    })
    for attempt in range(6):
        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
            out = tf.name
        r = subprocess.run(["curl", "-sS", "--http1.1", "--retry", "3",
            "--retry-all-errors", "-o", out, "-w", "%{http_code}",
            "-H", f"xi-api-key: {KEY}", "-H", "Content-Type: application/json",
            "-d", body,
            f"https://api.elevenlabs.io/v1/text-to-speech/{VOICES[spk]}?output_format=mp3_44100_128"],
            capture_output=True, text=True, timeout=180)
        data = open(out, "rb").read() if os.path.exists(out) else b""
        print(" attempt", attempt, "http", r.stdout.strip(), "bytes", len(data), flush=True)
        if r.stdout.strip() == "200" and len(data) > 3000:
            return data
    raise RuntimeError("EL synth failed: " + data[:200].decode("utf-8", "replace"))

os.makedirs(os.path.join(HERE, "audio-el"), exist_ok=True)
os.makedirs(os.path.join(HERE, "audio-phrases"), exist_ok=True)
report = {"engine": "elevenlabs eleven_multilingual_v2 (user-authorized)",
          "casting": {"MAYA": "Jessica (Ms. Ortiz)", "BEN": "Liam (Walter)",
                      "CEO": "Brian (Council Chair)"}, "lines": []}
for lid, spk, (w0, w1), text, hl, gclass in LINES:
    audio = synth(spk, text)
    fn = f"{lid}-{spk.lower()}.mp3"
    open(os.path.join(HERE, "audio-el", fn), "wb").write(audio)
    print(lid, spk, len(audio), "bytes", text, flush=True)
    report["lines"].append({
        "id": lid, "speaker": spk, "window": [w0, w1], "text": text,
        "highlights": [{"word": w, "occ": o} for w, o in hl],
        "gain_class": gclass,
        "chunks": [{"file": fn, "text": text, "pause_after": 0,
                    "hl_pos": "first", "words": len(text.split())}]})
json.dump(report, open(os.path.join(HERE, "audio-phrases", "phrases.json"), "w"), indent=1)
print("done")
