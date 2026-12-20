import React from 'react';
import {Composition} from 'remotion';
import {TestScene} from './scenes/TestScene';
import {InvisibleRiver, FPS, DURATION_S} from './scenes/InvisibleRiver';
import {CerpungStoryTest, CERPS_FPS, CERPS_FRAMES} from './scenes/CerpungStoryTest';
import {CerpungMotionTest, MOTION_FPS, MOTION_FRAMES} from './scenes/CerpungMotionTest';
export const Root: React.FC = () => (
  <>
    <Composition id="TestScene" component={TestScene}
      width={1080} height={1920} fps={30} durationInFrames={90} />
    <Composition id="InvisibleRiver" component={InvisibleRiver}
      width={1080} height={1920} fps={FPS} durationInFrames={Math.round(DURATION_S * FPS)} />
    <Composition id="CerpungStoryTest" component={CerpungStoryTest}
      width={1080} height={1920} fps={CERPS_FPS} durationInFrames={CERPS_FRAMES} />
    <Composition id="CerpungMotionTest" component={CerpungMotionTest}
      width={1080} height={1920} fps={MOTION_FPS} durationInFrames={MOTION_FRAMES} />
    <Composition id="CerpungDay" component={CerpungStoryTest}
      width={1080} height={1920} fps={CERPS_FPS} durationInFrames={60}
      defaultProps={{condition: 'day' as const}} />
    <Composition id="CerpungDusk" component={CerpungStoryTest}
      width={1080} height={1920} fps={CERPS_FPS} durationInFrames={60}
      defaultProps={{condition: 'dusk' as const}} />
    <Composition id="CerpungInterior" component={CerpungStoryTest}
      width={1080} height={1920} fps={CERPS_FPS} durationInFrames={60}
      defaultProps={{condition: 'interior' as const}} />
  </>
);
