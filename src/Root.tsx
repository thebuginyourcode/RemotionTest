import React from 'react';
import {Composition} from 'remotion';
import {Short} from './Short';
import {TOTAL_FRAMES} from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Short"
      component={Short}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
