import * as THREE from 'three';

export const LOGO_A_VIEWBOX = '0 0 828 900';

export const LOGO_A_PATHS = {
  rightLeg: 'M 414 0 L 828 900 L 704 900 L 354 128 Z',
  leftLeg: 'M 336 170 L 358 222 L 48 900 L 0 900 Z',
  diamond: 'M 376 546 L 496 614 L 376 680 L 256 614 Z',
} as const;

type Point2D = readonly [number, number];

const RIGHT_LEG_VERTICES: readonly Point2D[] = [
  [414, 0],
  [828, 900],
  [704, 900],
  [354, 128],
];

const LEFT_LEG_VERTICES: readonly Point2D[] = [
  [336, 170],
  [358, 222],
  [48, 900],
  [0, 900],
];

const DIAMOND_VERTICES: readonly Point2D[] = [
  [376, 546],
  [496, 614],
  [376, 680],
  [256, 614],
];

function toThreePoint([x, y]: Point2D): [number, number] {
  const nx = (x - 414) / 450;
  const ny = (450 - y) / 450;
  return [nx, ny];
}

function buildShape(vertices: readonly Point2D[]): THREE.Shape {
  const shape = new THREE.Shape();
  vertices.forEach((pt, idx) => {
    const [x, y] = toThreePoint(pt);
    if (idx === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  });
  shape.closePath();
  return shape;
}

export interface LogoAThreeShapes {
  readonly rightLeg: THREE.Shape;
  readonly leftLeg: THREE.Shape;
  readonly diamond: THREE.Shape;
}

export function createLogoAThreeShapes(): LogoAThreeShapes {
  return {
    rightLeg: buildShape(RIGHT_LEG_VERTICES),
    leftLeg: buildShape(LEFT_LEG_VERTICES),
    diamond: buildShape(DIAMOND_VERTICES),
  };
}
