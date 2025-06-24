import { memo, useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  InstancedMesh,
  BufferGeometry,
  BoxGeometry,
  Matrix4,
  Vector3,
  LineSegments,
  EdgesGeometry,
  Quaternion,
} from "three";

// Cube size
const cubeSize = 5;
// Number of splitting planes to visualize
const totalPlanes = 500;
// Bounding box for point distribution
const bound = 10;

const Main = () => {
  const meshRef = useRef<InstancedMesh<BufferGeometry>>();
  const cubeRef = useRef<LineSegments>(null);

  /** Array of splitting plane transformations for a 3D k-d tree.
   * # Concept
   * ## Goal:
   * Visualize a 3D k-d tree structure with evenly distributed points, growing from [0,0,0] beyond a cube's boundaries.
   *
   * ## Implementation:
   * - Generate evenly distributed points in a [-10, 10]^3 bounding box using a grid-like pattern.
   * - Build a 3D k-d tree by recursively splitting along x, y, z axes cyclically, using the median point along the split axis.
   * - Each split creates a plane (x=const, y=const, or z=const), visualized as a thin white rectangular prism.
   * - Planes are oriented perpendicular to the split axis and positioned at the split point.
   * - The cube is a wireframe with black edges, centered at [0,0,0], side length 5.
   */
  const planes = useMemo(() => {
    const matrices: Matrix4[] = [];

    // Generate evenly distributed points
    const points: Vector3[] = [];
    const gridSize = Math.ceil(Math.cbrt(totalPlanes * 2)); // Approximate grid size
    const step = (2 * bound) / gridSize;
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        for (let k = 0; k < gridSize; k++) {
          points.push(
            new Vector3(
              -bound + i * step + (Math.random() - 0.5) * step * 0.2,
              -bound + j * step + (Math.random() - 0.5) * step * 0.2,
              -bound + k * step + (Math.random() - 0.5) * step * 0.2
            )
          );
        }
      }
    }

    // k-d tree node
    interface Node {
      point: Vector3;
      axis: "x" | "y" | "z";
      left: Node | null;
      right: Node | null;
    }

    // Build k-d tree
    const buildKdTree = (pts: Vector3[], depth: number): Node | null => {
      if (pts.length === 0) return null;
      if (pts.length === 1) {
        const axis = ["x", "y", "z"][depth % 3] as "x" | "y" | "z";
        return { point: pts[0], axis, left: null, right: null };
      }

      const axis = ["x", "y", "z"][depth % 3] as "x" | "y" | "z";
      pts.sort((a, b) => a[axis] - b[axis]);
      const medianIdx = Math.floor(pts.length / 2);
      const medianPoint = pts[medianIdx];

      // Create splitting plane
      if (matrices.length < totalPlanes) {
        const matrix = new Matrix4();
        matrix.makeTranslation(medianPoint.x, medianPoint.y, medianPoint.z);
        const size = bound * 2;
        if (axis === "x") {
          matrix.scale(new Vector3(0.05, size, size)); // Thin in x
          const quat = new Quaternion().setFromUnitVectors(
            new Vector3(0, 0, 1),
            new Vector3(1, 0, 0)
          );
          matrix.premultiply(new Matrix4().makeRotationFromQuaternion(quat));
        } else if (axis === "y") {
          matrix.scale(new Vector3(size, 0.05, size)); // Thin in y
          const quat = new Quaternion().setFromUnitVectors(
            new Vector3(0, 0, 1),
            new Vector3(0, 1, 0)
          );
          matrix.premultiply(new Matrix4().makeRotationFromQuaternion(quat));
        } else {
          matrix.scale(new Vector3(size, size, 0.05)); // Thin in z
          // No rotation needed (aligned with z)
        }
        matrices.push(matrix);
      }

      return {
        point: medianPoint,
        axis,
        left: buildKdTree(pts.slice(0, medianIdx), depth + 1),
        right: buildKdTree(pts.slice(medianIdx + 1), depth + 1),
      };
    };

    buildKdTree(points, 0);
    return matrices;
  }, []);

  // Update instanced mesh
  useFrame(() => {
    if (meshRef.current) {
      planes.forEach((matrix, i) => {
        meshRef.current?.setMatrixAt(i, matrix);
      });
      meshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      {/* k-d tree splitting planes */}
      <instancedMesh
        ref={meshRef as any}
        args={[new BoxGeometry(1, 1, 1), undefined, planes.length] as any}
      >
        <meshStandardMaterial color="white" />
      </instancedMesh>
      {/* Cube wireframe */}
      <lineSegments ref={cubeRef}>
        <edgesGeometry args={[new BoxGeometry(cubeSize, cubeSize, cubeSize)]} />
        <lineBasicMaterial color="black" linewidth={2} />
      </lineSegments>
    </>
  );
};

export default memo(Main);
