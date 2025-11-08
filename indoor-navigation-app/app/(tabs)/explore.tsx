import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { FloorPlan } from '@/data/floor-plans';
import { useFloorPlans } from '@/context/FloorPlanContext';

type Feedback = {
  kind: 'success' | 'error';
  message: string;
} | null;

const SAMPLE_PLAN = `{
  "id": "science-hall-floor-1",
  "name": "Science Hall — Floor 1",
  "building": "Science Hall",
  "campus": "Central Campus",
  "floor": 1,
  "description": "Ground floor with lecture theatres and accessible restrooms.",
  "defaultStartId": "main-entrance",
  "nodes": {
    "main-entrance": {
      "id": "main-entrance",
      "label": "South Entrance Lobby",
      "type": "entrance",
      "floor": 1,
      "isDefaultStart": true
    },
    "room-104": {
      "id": "room-104",
      "label": "Room 104 - Physics Classroom",
      "type": "room",
      "floor": 1
    }
  },
  "rooms": [
    {
      "id": "SCI-104",
      "name": "Physics Classroom",
      "nodeId": "room-104",
      "floor": 1
    }
  ],
  "connections": [
    {
      "id": "entrance-to-104",
      "from": "main-entrance",
      "to": "room-104",
      "distanceMeters": 12,
      "forward": {
        "heading": "north",
        "narrative": "Head straight twelve meters; Room 104 is the first door on the left"
      }
    }
  ]
}`;

const validateFloorPlan = (plan: any): string[] => {
  const errors: string[] = [];

  if (!plan || typeof plan !== 'object') {
    return ['Floor plan must be a JSON object.'];
  }

  const requiredStringFields: (keyof FloorPlan)[] = [
    'id',
    'name',
    'building',
    'campus',
    'description',
    'defaultStartId',
  ];

  requiredStringFields.forEach((field) => {
    if (typeof plan[field] !== 'string' || plan[field].trim().length === 0) {
      errors.push(`Missing or invalid "${field}" field.`);
    }
  });

  if (typeof plan.floor !== 'number') {
    errors.push('Missing numeric "floor" field.');
  }

  if (!plan.nodes || typeof plan.nodes !== 'object') {
    errors.push('"nodes" must be an object keyed by node id.');
  }

  if (!Array.isArray(plan.rooms)) {
    errors.push('"rooms" must be an array with at least one room.');
  } else if (plan.rooms.length === 0) {
    errors.push('Provide at least one room in the "rooms" array.');
  }

  if (!Array.isArray(plan.connections)) {
    errors.push('"connections" must be an array describing hallway links.');
  }

  if (plan.nodes && typeof plan.nodes === 'object') {
    if (!plan.nodes[plan.defaultStartId]) {
      errors.push(`defaultStartId "${plan.defaultStartId}" is not present in nodes.`);
    }
  }

  if (Array.isArray(plan.rooms) && plan.nodes) {
    plan.rooms.forEach((room: any, index: number) => {
      if (!room.nodeId || !plan.nodes[room.nodeId]) {
        errors.push(`Room at index ${index} references missing nodeId "${room.nodeId}".`);
      }
    });
  }

  if (Array.isArray(plan.connections) && plan.nodes) {
    plan.connections.forEach((connection: any, index: number) => {
      if (!connection.from || !plan.nodes[connection.from]) {
        errors.push(`Connection at index ${index} has unknown "from" node "${connection.from}".`);
      }
      if (!connection.to || !plan.nodes[connection.to]) {
        errors.push(`Connection at index ${index} has unknown "to" node "${connection.to}".`);
      }
      if (!connection.forward || typeof connection.forward.narrative !== 'string') {
        errors.push(`Connection "${connection.id ?? index}" requires a forward narrative.`);
      }
    });
  }

  return errors;
};

const sanitizeFloorPlan = (candidate: any): FloorPlan => {
  const plan = candidate as FloorPlan;
  return {
    ...plan,
    floor: Number(plan.floor),
  };
};

export default function FloorPlansScreen() {
  const { floorPlans, addFloorPlan } = useFloorPlans();
  const [jsonInput, setJsonInput] = useState('');
  const [feedback, setFeedback] = useState<Feedback>(null);

  const sortedPlans = useMemo(
    () => [...floorPlans].sort((a, b) => a.name.localeCompare(b.name)),
    [floorPlans],
  );

  const handleImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      const plans = Array.isArray(parsed) ? parsed : [parsed];

      const errors: string[] = [];
      const validPlans: FloorPlan[] = [];

      plans.forEach((candidate, index) => {
        const planErrors = validateFloorPlan(candidate);
        if (planErrors.length > 0) {
          planErrors.forEach((message) => {
            errors.push(`Plan ${index + 1}: ${message}`);
          });
        } else {
          validPlans.push(sanitizeFloorPlan(candidate));
        }
      });

      if (errors.length > 0) {
        setFeedback({
          kind: 'error',
          message: errors.join('\n'),
        });
        return;
      }

      validPlans.forEach((plan) => addFloorPlan(plan));
      setFeedback({
        kind: 'success',
        message: `Imported ${validPlans.length} floor plan${validPlans.length > 1 ? 's' : ''} successfully.`,
      });
      setJsonInput('');
    } catch {
      setFeedback({
        kind: 'error',
        message: 'Unable to parse JSON. Ensure the data is valid JSON.',
      });
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedView style={styles.section} lightColor="#F4F6FB" darkColor="#1C1C1E">
        <ThemedText type="title" style={styles.sectionHeading}>
          Floor Plan Manager
        </ThemedText>
        <ThemedText style={styles.bodyText}>
          Import custom campus floor plans to generate accessible directions. Paste a JSON payload
          matching the expected schema and we&apos;ll validate the data before adding it to the
          navigation experience.
        </ThemedText>
      </ThemedView>

      <ThemedView style={styles.section} lightColor="#FFFFFF" darkColor="#1C1C1E">
        <ThemedText type="subtitle" style={styles.sectionHeading}>
          Paste floor plan JSON
        </ThemedText>
        <TextInput
          accessibilityLabel="Floor plan JSON input"
          accessibilityHint="Paste JSON describing a building floor plan"
          multiline
          value={jsonInput}
          onChangeText={setJsonInput}
          placeholder="Paste floor plan JSON here..."
          placeholderTextColor="#7C7C7C"
          style={styles.textArea}
          textAlignVertical="top"
        />
        <View style={styles.buttonRow}>
          <Pressable
            accessibilityRole="button"
            onPress={handleImport}
            style={[styles.button, styles.primaryButton]}>
            <ThemedText type="defaultSemiBold" style={styles.buttonText}>
              Validate & Save
            </ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setJsonInput('')}
            style={[styles.button, styles.secondaryButton]}>
            <ThemedText type="defaultSemiBold" style={styles.secondaryButtonText}>
              Clear
            </ThemedText>
          </Pressable>
        </View>
        {feedback && (
          <ThemedText
            style={[
              styles.feedback,
              feedback.kind === 'success' ? styles.feedbackSuccess : styles.feedbackError,
            ]}>
            {feedback.message}
          </ThemedText>
        )}
        <ThemedText style={styles.hintText}>Sample payload:</ThemedText>
        <ThemedText style={styles.codeBlock}>{SAMPLE_PLAN}</ThemedText>
      </ThemedView>

      <ThemedView style={styles.section} lightColor="#F4F6FB" darkColor="#121212">
        <ThemedText type="subtitle" style={styles.sectionHeading}>
          Loaded floor plans
        </ThemedText>
        {sortedPlans.map((plan) => (
          <View key={plan.id} style={styles.planCard} accessibilityRole="summary">
            <ThemedText type="defaultSemiBold" style={styles.planTitle}>
              {plan.name}
            </ThemedText>
            <ThemedText style={styles.planMeta}>
              {plan.building} · Floor {plan.floor} · {plan.rooms.length} rooms ·{' '}
              {plan.connections.length} connections
            </ThemedText>
            <ThemedText style={styles.planDescription}>{plan.description}</ThemedText>
            <View style={styles.listBlock}>
              <ThemedText type="defaultSemiBold" style={styles.listHeading}>
                Rooms
              </ThemedText>
              {plan.rooms.map((room) => (
                <ThemedText key={room.id} style={styles.listItem}>
                  {room.name} — node {room.nodeId}
                </ThemedText>
              ))}
            </View>
            <View style={styles.listBlock}>
              <ThemedText type="defaultSemiBold" style={styles.listHeading}>
                Accessible nodes
              </ThemedText>
              {Object.values(plan.nodes)
                .filter((node) => node.type !== 'intersection')
                .map((node) => (
                  <ThemedText key={node.id} style={styles.listItem}>
                    {node.label} ({node.type})
                  </ThemedText>
                ))}
            </View>
          </View>
        ))}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 24,
    rowGap: 24,
  },
  section: {
    borderRadius: 16,
    padding: 20,
    gap: 12,
    rowGap: 12,
  },
  sectionHeading: {
    fontSize: 24,
    letterSpacing: 0.4,
  },
  bodyText: {
    fontSize: 18,
    lineHeight: 26,
  },
  textArea: {
    minHeight: 180,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#2F2F30',
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
    backgroundColor: '#1B1B1E',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    rowGap: 12,
  },
  button: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#18A0FB',
  },
  secondaryButton: {
    borderWidth: 2,
    borderColor: '#7C7C80',
  },
  buttonText: {
    fontSize: 18,
    color: '#040404',
  },
  secondaryButtonText: {
    fontSize: 18,
  },
  feedback: {
    fontSize: 16,
    lineHeight: 22,
  },
  feedbackSuccess: {
    color: '#00C853',
  },
  feedbackError: {
    color: '#FF5A5F',
  },
  hintText: {
    fontSize: 16,
    color: '#C0C0C7',
  },
  codeBlock: {
    fontFamily: 'monospace',
    backgroundColor: '#121214',
    borderRadius: 12,
    padding: 16,
    fontSize: 13,
    lineHeight: 18,
    color: '#EAEAEA',
  },
  planCard: {
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#2F2F30',
    padding: 16,
    gap: 10,
    rowGap: 10,
    backgroundColor: '#18181B',
  },
  planTitle: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  planMeta: {
    fontSize: 16,
    color: '#B9BBC6',
  },
  planDescription: {
    fontSize: 16,
    lineHeight: 24,
    color: '#E8E8ED',
  },
  listBlock: {
    gap: 6,
  },
  listHeading: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  listItem: {
    fontSize: 15,
    color: '#C6C7D2',
  },
});
