export type CardinalDirection = 'north' | 'south' | 'east' | 'west' | 'northeast' | 'northwest' | 'southeast' | 'southwest';

export type FloorNodeType =
  | 'entrance'
  | 'intersection'
  | 'room'
  | 'elevator'
  | 'stairs'
  | 'restroom'
  | 'service';

export interface FloorNode {
  id: string;
  label: string;
  type: FloorNodeType;
  floor: number;
  description?: string;
  tactileGuide?: string;
  audioCue?: string;
  isDefaultStart?: boolean;
}

export interface Room {
  id: string;
  name: string;
  nodeId: string;
  description?: string;
  floor: number;
  tags?: string[];
}

export interface ConnectionInstruction {
  heading: CardinalDirection;
  narrative: string;
  landmark?: string;
  tactileGuide?: string;
}

export interface FloorConnection {
  id: string;
  from: string;
  to: string;
  distanceMeters: number;
  forward: ConnectionInstruction;
  reverse?: ConnectionInstruction;
  accessibleFeatures?: string[];
  notes?: string;
}

export interface FloorPlan {
  id: string;
  name: string;
  building: string;
  campus: string;
  floor: number;
  description: string;
  defaultStartId: string;
  nodes: Record<string, FloorNode>;
  rooms: Room[];
  connections: FloorConnection[];
  emergencyExits?: string[];
}

const engineeringFloorTwo: FloorPlan = {
  id: 'engineering-floor-2',
  name: 'Engineering Building — Floor 2',
  building: 'Engineering Building',
  campus: 'North Campus',
  floor: 2,
  description:
    'Second floor with access to accessible classrooms, labs, and student support offices. Includes tactile guides and audio beacons.',
  defaultStartId: 'main-elevator-lobby',
  nodes: {
    'main-elevator-lobby': {
      id: 'main-elevator-lobby',
      label: 'Main Elevator Lobby',
      type: 'entrance',
      floor: 2,
      description: 'Elevator lobby with tactile floor tiles and audible elevator chime.',
      tactileGuide: 'Raised tactile strip leading east toward the information desk.',
      audioCue: 'Elevator chime and soft music from the lobby.',
      isDefaultStart: true,
    },
    'info-desk': {
      id: 'info-desk',
      label: 'Information Desk',
      type: 'intersection',
      floor: 2,
      description: 'Central desk staffed with student assistants.',
      tactileGuide: 'Tactile strip continues east, tactile map mounted on desk front.',
      audioCue: 'Quiet conversation and a soft fountain nearby.',
    },
    'hallway-a': {
      id: 'hallway-a',
      label: 'Hallway A Junction',
      type: 'intersection',
      floor: 2,
      description: 'Four-way junction with contrasting floor textures.',
      tactileGuide: 'Perpendicular tactile strip crossing the hallway.',
    },
    'collaboration-zone': {
      id: 'collaboration-zone',
      label: 'Collaboration Zone',
      type: 'intersection',
      floor: 2,
      description: 'Open seating with soft carpet and power outlets.',
      audioCue: 'Soft HVAC hum and occasional group discussions.',
    },
    'room-220': {
      id: 'room-220',
      label: 'Room 220 - Accessibility Services',
      type: 'room',
      floor: 2,
      description: 'Office offering accessibility accommodations and support staff.',
      audioCue: 'Quiet white noise machine.',
    },
    'room-221': {
      id: 'room-221',
      label: 'Room 221 - Inclusive Design Lab',
      type: 'room',
      floor: 2,
      description: 'Lab with assistive technology prototypes and student projects.',
      audioCue: 'Soft beeps from assistive devices.',
    },
    'room-222': {
      id: 'room-222',
      label: 'Room 222 - Seminar Classroom',
      type: 'room',
      floor: 2,
      description: 'Seminar room with movable desks and large display.',
    },
    'restroom-2a': {
      id: 'restroom-2a',
      label: 'Accessible Restroom',
      type: 'restroom',
      floor: 2,
      description: 'Single-stall restroom with automatic door.',
      audioCue: 'Subtle air vent noise.',
    },
    'east-stairwell': {
      id: 'east-stairwell',
      label: 'East Stairwell',
      type: 'stairs',
      floor: 2,
      description: 'Well-lit stairwell with continuous handrail.',
    },
  },
  rooms: [
    {
      id: 'ENG-220',
      name: 'Accessibility Services (Room 220)',
      nodeId: 'room-220',
      description: 'Main office for accessibility support on floor 2.',
      floor: 2,
      tags: ['support', 'services', 'appointments'],
    },
    {
      id: 'ENG-221',
      name: 'Inclusive Design Lab (Room 221)',
      nodeId: 'room-221',
      description: 'Research lab focusing on inclusive technology and universal design.',
      floor: 2,
      tags: ['lab', 'research'],
    },
    {
      id: 'ENG-222',
      name: 'Seminar Classroom (Room 222)',
      nodeId: 'room-222',
      description: 'Seminar-style classroom with hybrid learning setup.',
      floor: 2,
      tags: ['classroom'],
    },
  ],
  connections: [
    {
      id: 'main-to-info',
      from: 'main-elevator-lobby',
      to: 'info-desk',
      distanceMeters: 6,
      forward: {
        heading: 'east',
        narrative: 'Exit the elevators and move straight six meters following the tactile strip to the information desk',
        landmark: 'Desk with tactile campus map on the front panel',
        tactileGuide: 'Continuous raised strip underfoot',
      },
      reverse: {
        heading: 'west',
        narrative: 'Face the elevators and walk six meters along the tactile strip back to the lobby',
        landmark: 'Soft elevator chime ahead',
        tactileGuide: 'Continuous raised strip guiding you back',
      },
      accessibleFeatures: ['level-floor', 'tactile-strip'],
    },
    {
      id: 'info-to-hallway-a',
      from: 'info-desk',
      to: 'hallway-a',
      distanceMeters: 8,
      forward: {
        heading: 'east',
        narrative: 'Continue straight past the information desk for eight meters until you feel the textured intersection underfoot',
        landmark: 'Contrasting floor texture indicating the junction',
        tactileGuide: 'Raised strip ends at the junction, perpendicular strip crosses your path',
      },
      reverse: {
        heading: 'west',
        narrative: 'Head west from the junction eight meters back to the information desk',
        landmark: 'Fountain sounds on the left as you arrive',
        tactileGuide: 'Raised strip resumes two meters before the desk',
      },
      accessibleFeatures: ['level-floor', 'wayfinding-texture'],
    },
    {
      id: 'hallway-a-to-collab',
      from: 'hallway-a',
      to: 'collaboration-zone',
      distanceMeters: 5,
      forward: {
        heading: 'north',
        narrative: 'Turn left to go north for five meters; the flooring changes to carpet at the collaboration zone',
        landmark: 'Soft seating area with low conversation',
        tactileGuide: 'Edge of carpet signals arrival',
      },
      reverse: {
        heading: 'south',
        narrative: 'Leave the collaboration zone heading south for five meters to reach the textured junction',
        landmark: 'Feel the tactile strip at the junction under your feet',
      },
      accessibleFeatures: ['wide-corridor'],
    },
    {
      id: 'collab-to-room-220',
      from: 'collaboration-zone',
      to: 'room-220',
      distanceMeters: 3,
      forward: {
        heading: 'east',
        narrative: 'Take the first doorway on your right after three meters; the door has braille signage for Room 220',
        landmark: 'Braille signage on the door frame at shoulder height',
      },
      reverse: {
        heading: 'west',
        narrative: 'Exit Room 220 and turn left, heading west three meters to re-enter the collaboration zone carpet',
        landmark: 'Open seating area just ahead',
      },
      accessibleFeatures: ['automatic-door'],
    },
    {
      id: 'hallway-a-to-room-221',
      from: 'hallway-a',
      to: 'room-221',
      distanceMeters: 4,
      forward: {
        heading: 'north',
        narrative: 'From the junction, continue north four meters; Room 221 is on your left with sliding doors',
        landmark: 'Sliding door with audible chime when opening',
      },
      reverse: {
        heading: 'south',
        narrative: 'Exit Room 221, turn right, and head south four meters back to the junction',
        landmark: 'Tactile strip crossing at the junction',
      },
      accessibleFeatures: ['sliding-door', 'wide-entry'],
    },
    {
      id: 'hallway-a-to-room-222',
      from: 'hallway-a',
      to: 'room-222',
      distanceMeters: 6,
      forward: {
        heading: 'south',
        narrative: 'Face south at the junction and walk six meters; Room 222 is the second door on the right',
        landmark: 'Door with tactile numbers at shoulder height',
      },
      reverse: {
        heading: 'north',
        narrative: 'Exit Room 222, turn left, and walk north six meters back to the junction',
        landmark: 'Intersection floor texture underfoot',
      },
      accessibleFeatures: ['braille-signage'],
    },
    {
      id: 'hallway-a-to-restroom',
      from: 'hallway-a',
      to: 'restroom-2a',
      distanceMeters: 7,
      forward: {
        heading: 'east',
        narrative: 'Head east from the junction for seven meters; the accessible restroom is the door ahead',
        landmark: 'Automatic door button on the right wall',
      },
      reverse: {
        heading: 'west',
        narrative: 'Leave the restroom, turn around, and follow the corridor west seven meters back to the junction',
        landmark: 'Textured intersection floor underfoot signals arrival',
      },
      accessibleFeatures: ['automatic-door', 'wide-corridor'],
    },
    {
      id: 'hallway-a-to-east-stairs',
      from: 'hallway-a',
      to: 'east-stairwell',
      distanceMeters: 9,
      forward: {
        heading: 'east',
        narrative: 'Continue east from the junction nine meters to reach the east stairwell',
        landmark: 'Metal handrail and air flow indicating stairwell door',
      },
      reverse: {
        heading: 'west',
        narrative: 'Exit the stairwell and go west nine meters back to the main junction',
        landmark: 'Perpendicular tactile strip at the junction',
      },
      accessibleFeatures: ['handrails'],
    },
  ],
  emergencyExits: ['east-stairwell'],
};

export const defaultFloorPlans: FloorPlan[] = [engineeringFloorTwo];

