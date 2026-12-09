import type { ActionId, MotionId } from './logic';

/** How long the pet's performance lasts, in seconds. */
export const MOTION_SECONDS = 3;
/** How long a level 2 action lasts after the motion, in seconds. */
export const ACTION_SECONDS = 2;

export interface Pose {
  x: number;
  y: number;
  rot: number;
  sx: number;
  sy: number;
  /** A small ground shake in units, for the stomp only. */
  shake: number;
}

const TAU = Math.PI * 2;

/**
 * Where the pet's plain shape is `t` seconds into a motion, relative to its resting place. Pure, so a test can check that
 * the six motions look different: hop arcs up and down, waddle rocks side to side, swish sways in a wave, flap beats twice
 * fast and lifts, slide crawls low with no bounce, and stomp thumps down with a small shake.
 */
export function pose(motion: MotionId, t: number): Pose {
  const p: Pose = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, shake: 0 };
  switch (motion) {
    case 'hop': {
      const k = Math.abs(Math.sin((Math.PI * t) / 1.1));
      p.y = -70 * k;
      p.sy = 1 + 0.12 * k - 0.1 * (1 - k);
      p.sx = 1 - 0.06 * k + 0.1 * (1 - k);
      break;
    }
    case 'waddle':
      p.rot = 0.28 * Math.sin((TAU * t) / 0.9);
      p.x = 34 * Math.sin((TAU * t) / 1.8);
      break;
    case 'swish':
      p.x = 46 * Math.sin((TAU * t) / 1.6);
      p.rot = 0.3 * Math.cos((TAU * t) / 1.6);
      p.y = 10 * Math.sin((TAU * t) / 0.8);
      break;
    case 'flap': {
      const beat = Math.max(0, Math.sin((TAU * t) / 1.0));
      p.sx = 1 + 0.35 * Math.sin((TAU * t) / 0.25) * beat;
      p.y = -34 * Math.sin((Math.PI * t) / MOTION_SECONDS);
      break;
    }
    case 'slide':
      p.x = -60 + (120 * t) / MOTION_SECONDS;
      p.sy = 0.9;
      p.sx = 1.08;
      break;
    case 'stomp': {
      const k = Math.max(0, Math.sin((TAU * t) / 1.0));
      p.y = -16 * k;
      p.sy = 1 - 0.1 * (1 - k);
      p.shake = k < 0.05 ? 5 * Math.sin(t * 90) : 0;
      break;
    }
  }
  return p;
}

/** A level 2 action's pose: the shape's pose, the prop beside it (in stage units) and whether its eyes are closed. */
export interface ActionPose extends Pose {
  prop: 'none' | 'leaf' | 'ball';
  px: number;
  py: number;
  eyesClosed: boolean;
}
/** The ball's and the leaf's radius in stage units, so a test can keep the prop inside the stage. */
export const PROP_R = 20;

/**
 * Where the shape and its prop are `t` seconds into an action. Pure, like `pose`. Eat: a leaf sits beside the shape, which
 * leans in and munches (squashing twice). Sleep: it sinks low and wide, closes its eyes and breathes slowly. Play: a ball
 * drops beside it and bounces off it twice; the shape only tilts as the ball touches it. None moves the shape across the
 * stage, so the action never looks like one of the six motions.
 */
export function actionPose(action: ActionId, t: number): ActionPose {
  const p: ActionPose = {
    x: 0,
    y: 0,
    rot: 0,
    sx: 1,
    sy: 1,
    shake: 0,
    prop: 'none',
    px: 0,
    py: 0,
    eyesClosed: false,
  };
  switch (action) {
    case 'eat': {
      const lean = Math.min(1, t / 0.4);
      const m = t > 0.4 && t < 1.6 ? Math.abs(Math.sin((Math.PI * (t - 0.4)) / 0.6)) : 0;
      p.x = 18 * lean;
      p.rot = 0.22 * lean;
      p.sy = 1 - 0.16 * m;
      p.sx = 1 + 0.1 * m;
      p.prop = 'leaf';
      p.px = 98;
      p.py = 20;
      break;
    }
    case 'sleep': {
      const s = Math.min(1, t / 0.5);
      const breath = Math.sin((2 * Math.PI * t) / 1.6);
      p.y = 20 * s;
      p.sy = 1 - 0.24 * s + 0.05 * s * breath;
      p.sx = 1 + 0.2 * s - 0.03 * s * breath;
      p.eyesClosed = t >= 0.3;
      break;
    }
    case 'play': {
      // The ball falls in for 0.4 s, then two bounces of 0.8 s each; it touches the shape's side at each landing.
      const drop = Math.min(1, t / 0.4);
      const k = t > 0.4 ? Math.abs(Math.sin((Math.PI * (t - 0.4)) / 0.8)) : 1 - drop;
      const touch = t > 0.4 ? 1 - k : 0;
      p.prop = 'ball';
      p.px = 98 - 8 * touch;
      p.py = 56 - 150 * k;
      p.rot = -0.2 * touch * touch;
      break;
    }
  }
  return p;
}
