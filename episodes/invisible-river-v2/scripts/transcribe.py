from faster_whisper import WhisperModel
import os
m = WhisperModel(os.path.expanduser('~/workspace/production/audio-foundation/voices/whisper/models--Systran--faster-whisper-base.en/snapshots/3d3d5dee26484f91867d81cb899cfcf72b96be6c'), device='cpu', compute_type='int8')
import numpy as np
x = np.fromfile('audio/master-eq16k.raw', dtype=np.float32)
segs, info = m.transcribe(x, language='en', beam_size=5)
text = ' '.join(s.text.strip() for s in segs)
open('audio/transcript-eq-base.txt','w').write(text+'\n')
print(text)
