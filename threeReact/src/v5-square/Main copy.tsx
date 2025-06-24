import { memo, useCallback, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

import { InstancedMesh, BufferGeometry, BoxGeometry, Matrix4 } from "three";

// size of the cube
const size = 5;
// how many points we are gonna show
const totalNrPoints = 5000;

const instanceArgs = [new BoxGeometry(1, 1, 1), undefined, totalNrPoints];
const matrix = new Matrix4();
const { PI, sin, tan, cos, atan, atan2, abs } = Math;

const Main = () => {
  const meshRef = useRef<InstancedMesh<BufferGeometry>>();
  /** an array of vectors.
   * # Concept
   * ## Goal:
   * You know the formula for evenly distributed points on a sphere in a certain ratio like by the golden ratio?
   * That but on a cube, but with a creative solution to bypass the impossible distribution.
   *
   * ## Version 1.0 (currently implemented):
   * - it's know to be hard to impossible to exactly distribute points on a cube by a ratio like the golden ratio
   * - here we let a virtual ball bounce off inside of inside a virtual the cube (pure mathematical)
   * - each time it bounces of we save the coordinates as the list of vectors. It bounces of with a small increment in angle, not in a realistic way, but in a way that will create semi-random scatters
   * - one we change the angle, we can already calculate the position where it would intersect with the virtual cube so we can loop it very easily
   *
   * ## Version 2.0 (todo)
   * extract the edges of the cube out of a larger structure
   * - eg. at point [0,0,0] you start growing a 3D tree structure. It cranches of, but in a logical way. Could even do it by the golder ratio.
   * - then we just (as before) find the points where the structure (or tree) intersects with a virtual cube and we have our points mapped on a sphere
   * - it wont be evenly everywhere as the tree is rounded, but this should not be distinguishable
   */
  const stored = useMemo<Array<[number, number, number]>>(() => {
    const points: Array<[number, number, number]> = [];
    let x = size / 2;
    let y = size / 2;
    let z = 0; // initial z-coordinate (ball starts at the origin)
    let iterations = 0;
    while (points.length < totalNrPoints) {
      // just some safety
      if (++iterations > totalNrPoints * 2) {
        console.log("ESCAPED", iterations);
        break;
      }

      let angle = PI / 4; // initial angle

      if (x <= 0 || x >= size) {
        // hit left or right boundary
        const interceptX = size - abs(x);
        const dy = sin(angle) * interceptX;
        y += dy;
        z -= dy; // update z-coordinate based on y-movement

        if (
          (atan2(y, x) > angle - PI / 6 && atan2(y, x) < angle + PI / 6) ||
          abs(x) < size * 0.1
        ) {
          break;
        } else {
          angle += PI / 2; // change direction randomly
        }
      } else if (y <= 0 || y >= size) {
        // hit top or bottom boundary
        const interceptY = size - abs(y);
        const dx = cos(angle) * interceptY;
        x += dx;
        z -= dx; // update z-coordinate based on x-movement

        if (
          (atan2(y, x) > angle - PI / 6 && atan2(y, x) < angle + PI / 6) ||
          abs(y) < size * 0.1
        ) {
          break;
        } else {
          angle += PI / 2; // change direction randomly
        }
      } else {
        // Update position using simple trigonometry and bouncing effect
        const dx = (cos(angle) * size) / 2;
        const dy = (sin(angle) * size) / 2;
        x += dx;
        y += dy;
        z -= dy; // update z-coordinate based on movement

        if (abs(x) < size * 0.1 && abs(y) < size * 0.1) {
          break;
        }
      }

      points.push([x, y, z]);
    }
    return points;
  }, []);

  const updateMesh = useCallback(() => {
    if (meshRef.current) {
      stored.forEach(([x, y, z], i) => {
        matrix.makeTranslation(x, y, z);
        meshRef.current?.setMatrixAt(i, matrix);
      });

      meshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [meshRef.current, stored]);

  useFrame(({ camera, clock }) => {
    if (clock.elapsedTime === 0) {
      camera.position.set(
        27.93771499972516,
        296.7564658994582,
        258.0343295270578
      );
      camera.matrix.set(
        0.9986302147500634,
        2.6020852139652106e-18,
        -0.052322979542857216,
        0,
        -0.014529007841019695,
        0.9606738320457113,
        -0.27729892959361374,
        0,
        0.05026531726148601,
        0.27767929059007684,
        0.9593579152005751,
        0,
        54.77996543127063,
        354.9240327460401,
        620.4445858958193,
        1
      );
    }

    (window as any).c = camera;
    (window as any).s = stored;

    requestAnimationFrame(updateMesh);
  });

  return (
    <instancedMesh ref={meshRef as any} args={instanceArgs as any}>
      <meshStandardMaterial />
    </instancedMesh>
  );
};

export default memo(Main);
