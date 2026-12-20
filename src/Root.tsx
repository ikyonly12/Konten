import React from 'react';
import {Composition} from 'remotion';
import {TestScene} from './scenes/TestScene';
import {InvisibleRiver, FPS, DURATION_S} from './scenes/InvisibleRiver';
export const Root: React.FC = () => (
  <>
    <Composition id="TestScene" component={TestScene}
      width={1080} height={1920} fps={30} durationInFrames={90} />
    <Composition id="InvisibleRiver" component={InvisibleRiver}
      width={1080} height={1920} fps={FPS} durationInFrames={Math.round(DURATION_S * FPS)} />
  </>
);
