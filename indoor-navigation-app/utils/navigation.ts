import { defaultFloorPlans, FloorPlan, FloorNode, FloorConnection } from '@/data/floor-plans';

export interface PathResult {
  path: string[];
  totalDistanceMeters: number;
}

export interface NavigationInstruction {
  id: string;
  stepNumber: number;
  text: string;
  distanceMeters?: number;
  heading?: string;
  landmark?: string;
  tactileGuide?: string;
  nodeId: string;
  node?: FloorNode;
}

type Neighbor = {
  nodeId: string;
  edge: FloorConnection;
  isForward: boolean;
};

const oppositeHeading: Record<string, string> = {
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
  northeast: 'southwest',
  northwest: 'southeast',
  southeast: 'northwest',
  southwest: 'northeast',
};

const getNeighbors = (plan: FloorPlan, nodeId: string): Neighbor[] => {
  return plan.connections
    .filter((connection) => connection.from === nodeId || connection.to === nodeId)
    .map((connection) => {
      if (connection.from === nodeId) {
        return {
          nodeId: connection.to,
          edge: connection,
          isForward: true,
        };
      }

      return {
        nodeId: connection.from,
        edge: connection,
        isForward: false,
      };
    });
};

export const findShortestPath = (
  plan: FloorPlan,
  startNodeId: string,
  targetNodeId: string,
): PathResult | null => {
  if (startNodeId === targetNodeId) {
    return {
      path: [startNodeId],
      totalDistanceMeters: 0,
    };
  }

  const queue: string[][] = [[startNodeId]];
  const visited = new Set<string>([startNodeId]);

  while (queue.length > 0) {
    const path = queue.shift();
    if (!path) {
      break;
    }

    const current = path[path.length - 1];
    if (current === targetNodeId) {
      const totalDistanceMeters = computeDistance(plan, path);
      return { path, totalDistanceMeters };
    }

    for (const neighbor of getNeighbors(plan, current)) {
      if (!visited.has(neighbor.nodeId)) {
        visited.add(neighbor.nodeId);
        queue.push([...path, neighbor.nodeId]);
      }
    }
  }

  return null;
};

const computeDistance = (plan: FloorPlan, path: string[]): number => {
  let total = 0;
  for (let i = 0; i < path.length - 1; i += 1) {
    const edge = plan.connections.find(
      (connection) =>
        (connection.from === path[i] && connection.to === path[i + 1]) ||
        (connection.to === path[i] && connection.from === path[i + 1]),
    );
    if (edge) {
      total += edge.distanceMeters;
    }
  }
  return total;
};

const resolveHeading = (edge: FloorConnection, isForward: boolean): string | undefined => {
  if (isForward) {
    return edge.forward.heading;
  }

  if (edge.reverse?.heading) {
    return edge.reverse.heading;
  }

  return oppositeHeading[edge.forward.heading] ?? undefined;
};

const buildNarrative = (edge: FloorConnection, isForward: boolean): Pick<NavigationInstruction, 'text' | 'landmark' | 'tactileGuide' | 'distanceMeters' | 'heading'> => {
  const descriptor = isForward ? edge.forward : edge.reverse ?? null;

  if (descriptor) {
    return {
      text: descriptor.narrative,
      landmark: descriptor.landmark,
      tactileGuide: descriptor.tactileGuide,
      distanceMeters: edge.distanceMeters,
      heading: descriptor.heading,
    };
  }

  return {
    text: `Proceed ${edge.distanceMeters} meters toward ${isForward ? edge.to : edge.from}.`,
    distanceMeters: edge.distanceMeters,
    heading: resolveHeading(edge, isForward),
  };
};

export const buildInstructions = (
  plan: FloorPlan,
  path: string[],
  destinationNodeId: string,
): NavigationInstruction[] => {
  const instructions: NavigationInstruction[] = [];

  for (let index = 0; index < path.length - 1; index += 1) {
    const current = path[index];
    const next = path[index + 1];
    const edge = plan.connections.find(
      (connection) =>
        (connection.from === current && connection.to === next) ||
        (connection.to === current && connection.from === next),
    );

    if (!edge) {
      continue;
    }

    const isForward = edge.from === current && edge.to === next;
    const narrative = buildNarrative(edge, isForward);
    const node = plan.nodes[next];

    instructions.push({
      id: `${edge.id}-${index}`,
      stepNumber: instructions.length + 1,
      text: narrative.text,
      distanceMeters: narrative.distanceMeters,
      heading: narrative.heading,
      landmark: narrative.landmark ?? node?.audioCue,
      tactileGuide: narrative.tactileGuide ?? node?.tactileGuide,
      nodeId: next,
      node,
    });
  }

  const destinationNode = plan.nodes[destinationNodeId];
  if (destinationNode) {
    instructions.push({
      id: `${destinationNodeId}-arrival`,
      stepNumber: instructions.length + 1,
      text: `You have arrived at ${destinationNode.label}.`,
      nodeId: destinationNodeId,
      node: destinationNode,
    });
  }

  return instructions;
};

export const getDefaultPlan = (): FloorPlan => defaultFloorPlans[0];

