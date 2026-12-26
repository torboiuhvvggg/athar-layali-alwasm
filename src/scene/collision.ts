import type { ResolvedCollider, SceneDef, Vec2 } from '../types/game';

/**
 * تحويل حدود التصادم من تعريف المشهد إلى إحداثيات العالم الحقيقية.
 */
export function buildWorldColliders(scene: SceneDef): ResolvedCollider[] {
  const resolved: ResolvedCollider[] = [];

  for (const prop of scene.props) {
    if (!prop.colliders || prop.colliders.length === 0) continue;

    const propRot = prop.rotationY ?? 0;
    const cos = Math.cos(propRot);
    const sin = Math.sin(propRot);

    prop.colliders.forEach((shape, idx) => {
      const ox = shape.offsetX ?? 0;
      const oz = shape.offsetZ ?? 0;
      // Rotate local offset into world space (Three.js Y rotation: x' = x*cos + z*sin, z' = -x*sin + z*cos)
      const worldX = prop.x + ox * cos + oz * sin;
      const worldZ = prop.z - ox * sin + oz * cos;
      const rotationY = shape.kind === 'box' ? (shape.rotationY ?? propRot) : 0;

      resolved.push({
        id: `${prop.id}_c${idx}`,
        label: prop.label,
        shape,
        worldX,
        worldZ,
        rotationY,
      });
    });
  }

  return resolved;
}

export function clampToPlayableBounds(
  pos: Vec2,
  bounds: SceneDef['playableBounds'],
  radius: number
): Vec2 {
  return {
    x: Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, pos.x)),
    z: Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, pos.z)),
  };
}

/**
 * يدفع دائرة اللاعب خارج أي مجسم دائري أو صندوقي مائل دون اختراق أو تعليق.
 */
export function resolveCirclePosition(
  input: Vec2,
  radius: number,
  colliders: ResolvedCollider[],
  bounds: SceneDef['playableBounds']
): { pos: Vec2; collided: boolean; hitLabel: string | null } {
  let x = input.x;
  let z = input.z;
  let collided = false;
  let hitLabel: string | null = null;

  // Iterative solver handles corners between two adjacent obstacles cleanly
  for (let pass = 0; pass < 4; pass++) {
    for (const col of colliders) {
      if (col.shape.kind === 'circle') {
        const dx = x - col.worldX;
        const dz = z - col.worldZ;
        const minDist = radius + col.shape.radius;
        const distSq = dx * dx + dz * dz;

        if (distSq < minDist * minDist) {
          collided = true;
          hitLabel = col.label;
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = minDist - dist;
            x += (dx / dist) * push;
            z += (dz / dist) * push;
          } else {
            // Exactly centered inside obstacle: push south (+Z)
            z += minDist;
          }
        }
      } else {
        // Circle vs oriented bounding box (OBB)
        const cos = Math.cos(col.rotationY);
        const sin = Math.sin(col.rotationY);
        const dx = x - col.worldX;
        const dz = z - col.worldZ;

        // Transform world delta into box local coordinates (inverse Y rotation)
        const localX = dx * cos - dz * sin;
        const localZ = dx * sin + dz * cos;

        const hw = col.shape.halfWidth;
        const hd = col.shape.halfDepth;

        const closestX = Math.max(-hw, Math.min(hw, localX));
        const closestZ = Math.max(-hd, Math.min(hd, localZ));

        const diffX = localX - closestX;
        const diffZ = localZ - closestZ;
        const distSq = diffX * diffX + diffZ * diffZ;

        if (distSq < radius * radius) {
          collided = true;
          hitLabel = col.label;
          let pushLocalX = 0;
          let pushLocalZ = 0;

          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pushLocalX = (diffX / dist) * push;
            pushLocalZ = (diffZ / dist) * push;
          } else {
            // Center of player is inside the box — push out via shortest face
            const penX = hw - Math.abs(localX);
            const penZ = hd - Math.abs(localZ);
            if (penX < penZ) {
              pushLocalX = (localX >= 0 ? 1 : -1) * (penX + radius);
            } else {
              pushLocalZ = (localZ >= 0 ? 1 : -1) * (penZ + radius);
            }
          }

          // Transform push vector back to world coordinates
          x += pushLocalX * cos + pushLocalZ * sin;
          z += -pushLocalX * sin + pushLocalZ * cos;
        }
      }
    }

    const clamped = clampToPlayableBounds({ x, z }, bounds, radius);
    if (clamped.x !== x || clamped.z !== z) {
      collided = true;
      x = clamped.x;
      z = clamped.z;
    }
  }

  return { pos: { x, z }, collided, hitLabel };
}

/**
 * يعيد أقرب نقطة صالحة للمشي عند النقر فوق عائق أو خارج حدود الساحة.
 */
export function resolveTargetPoint(
  rawTarget: Vec2,
  radius: number,
  colliders: ResolvedCollider[],
  bounds: SceneDef['playableBounds']
): { pos: Vec2; wasAdjusted: boolean; hitLabel: string | null } {
  const result = resolveCirclePosition(rawTarget, radius, colliders, bounds);
  const dx = result.pos.x - rawTarget.x;
  const dz = result.pos.z - rawTarget.z;
  const wasAdjusted = dx * dx + dz * dz > 0.015;
  return {
    pos: result.pos,
    wasAdjusted,
    hitLabel: result.hitLabel,
  };
}
