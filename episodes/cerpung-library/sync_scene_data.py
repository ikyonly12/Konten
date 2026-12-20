#!/usr/bin/env python3
"""Inject caption-words.json + vo-envelope.json into cerpungLibraryData.ts."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "..", "src", "scenes", "cerpungLibraryData.ts")
words = json.load(open(os.path.join(HERE, "caption-words.json")))["words"]
env = json.load(open(os.path.join(HERE, "vo-envelope.json")))["speakers"]
wts = ",\n  ".join(
    "{line: '%s', speaker: '%s', word: %s, start: %.3f, end: %.3f, highlight: %s}"
    % (w["line"], w["speaker"].lower(), json.dumps(w["word"]),
       w["start"], w["end"], "true" if w["highlight"] else "false")
    for w in words)
words_ts = ("export const WORDS: {line: string; speaker: Who; word: string; "
            "start: number; end: number; highlight: boolean}[] = [\n  "
            + wts + ",\n];")
env_ts = ("export const VO_ENVELOPE: Record<Who, number[]> = {\n"
          + ",\n".join(f"  {k.lower()}: [{','.join(str(v) for v in vals)}]"
                       for k, vals in env.items()) + ",\n};")
s = open(DATA).read()
s = re.sub(r"// __WORDS_START__.*?// __WORDS_END__",
           "// __WORDS_START__\n" + words_ts + "\n// __WORDS_END__", s, flags=re.S)
s = re.sub(r"// __ENVELOPE_START__.*?// __ENVELOPE_END__",
           "// __ENVELOPE_START__\n" + env_ts + "\n// __ENVELOPE_END__", s, flags=re.S)
open(DATA, "w").write(s)
print(f"synced {len(words)} words, envelope frames "
      + str({k: len(v) for k, v in env.items()}))
