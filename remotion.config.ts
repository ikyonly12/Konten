import {Config} from '@remotion/cli/config';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
// No GPU on this VM: WebGL needs ANGLE+SwiftShader software fallback,
// which modern Chrome only allows with --enable-unsafe-swiftshader.
Config.setChromiumOpenGlRenderer('angle');
Config.setChromiumFlags({'enable-unsafe-swiftshader': true, 'use-angle': 'swiftshader'});
const pw = path.join(os.homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome');
if (process.env.REMOTION_BROWSER_EXECUTABLE) Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
else if (fs.existsSync(pw)) Config.setBrowserExecutable(pw);
Config.setVideoImageFormat('jpeg'); // perf: JPEG frames (SwiftShader)
Config.setOverwriteOutput(true);
Config.setConcurrency(3); // measured on this VM; override with --concurrency
