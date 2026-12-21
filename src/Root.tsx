import React from 'react';
import {Composition} from 'remotion';
import {TestScene} from './scenes/TestScene';
import {InvisibleRiver, FPS, DURATION_S} from './scenes/InvisibleRiver';
import {CerpungStoryTest, CERPS_FPS, CERPS_FRAMES} from './scenes/CerpungStoryTest';
import {CerpungMotionTest, MOTION_FPS, MOTION_FRAMES} from './scenes/CerpungMotionTest';
import {CerpungV3, V3_FPS, V3_FRAMES} from './scenes/CerpungV3';
import {CerpungV4, V4_FPS, V4_FRAMES} from './scenes/CerpungV4';
import {CerpungBenchmark, BENCH_FPS, BENCH_FRAMES} from './scenes/CerpungBenchmark';
import {CerpungGrandma, GRANDMA_FPS, GRANDMA_FRAMES} from './scenes/CerpungGrandma';
import {CerpungTvReturn, TVRET_FPS, TVRET_FRAMES} from './scenes/CerpungTvReturn';
import {CerpungVending, VEND_FPS, VEND_FRAMES} from './scenes/CerpungVending';
import {CerpungParking, PARK_FPS, PARK_FRAMES} from './scenes/CerpungParking';
import {CerpungLibrary, LIB_FPS, LIB_FRAMES} from './scenes/CerpungLibrary';
import {CerpungTrain, TRAIN_FPS, TRAIN_FRAMES} from './scenes/CerpungTrain';
import {CerpungFilm3D, FILM_FPS, FILM_FRAMES} from './scenes/CerpungFilm3D';
import {CerpungFilmScene, SCENE_FPS, SCENE_FRAMES} from './scenes/CerpungFilmScene';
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
    <Composition id="CerpungV3" component={CerpungV3}
      width={1080} height={1920} fps={V3_FPS} durationInFrames={V3_FRAMES} />
    <Composition id="CerpungV4" component={CerpungV4}
      width={1080} height={1920} fps={V4_FPS} durationInFrames={V4_FRAMES} />
    <Composition id="CerpungBenchmark" component={CerpungBenchmark}
      width={1080} height={1920} fps={BENCH_FPS} durationInFrames={BENCH_FRAMES} />
    <Composition id="CerpungGrandma" component={CerpungGrandma}
      width={1080} height={1920} fps={GRANDMA_FPS} durationInFrames={GRANDMA_FRAMES} />
    <Composition id="CerpungTvReturn" component={CerpungTvReturn}
      width={1080} height={1920} fps={TVRET_FPS} durationInFrames={TVRET_FRAMES} />
    <Composition id="CerpungVending" component={CerpungVending}
      width={1080} height={1920} fps={VEND_FPS} durationInFrames={VEND_FRAMES} />
    <Composition id="CerpungParking" component={CerpungParking}
      width={1080} height={1920} fps={PARK_FPS} durationInFrames={PARK_FRAMES} />
    <Composition id="CerpungLibrary" component={CerpungLibrary}
      width={1080} height={1920} fps={LIB_FPS} durationInFrames={LIB_FRAMES} />
    <Composition id="CerpungTrain" component={CerpungTrain}
      width={1080} height={1920} fps={TRAIN_FPS} durationInFrames={TRAIN_FRAMES} />
    <Composition id="CerpungFilm3D" component={CerpungFilm3D}
      width={1080} height={1920} fps={FILM_FPS} durationInFrames={FILM_FRAMES} />
    <Composition id="CerpungFilmScene" component={CerpungFilmScene}
      width={1080} height={1920} fps={SCENE_FPS} durationInFrames={SCENE_FRAMES} />
    <Composition id="CerpungV3Day" component={CerpungV3}
      width={1080} height={1920} fps={V3_FPS} durationInFrames={V3_FRAMES}
      defaultProps={{condition: 'day' as const}} />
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
