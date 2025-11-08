import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { FloorPlan, FloorNode, Room } from '@/data/floor-plans';
import { useFloorPlans } from '@/context/FloorPlanContext';
import { buildInstructions, findShortestPath, NavigationInstruction } from '@/utils/navigation';

type OptionButtonProps = {
  label: string;
  description?: string;
  isSelected?: boolean;
  onPress: () => void;
};

const OptionButton: React.FC<OptionButtonProps> = ({ label, description, isSelected, onPress }) => {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
      accessibilityHint={description}
      onPress={onPress}
      style={[styles.optionButton, isSelected ? styles.optionButtonSelected : undefined]}>
      <ThemedText type="subtitle" style={styles.optionLabel}>
        {label}
      </ThemedText>
      {!!description && <ThemedText style={styles.optionDescription}>{description}</ThemedText>}
    </Pressable>
  );
};

const formatDistance = (meters?: number) => {
  if (!meters) {
    return '';
  }
  if (meters < 1) {
    return `${Math.round(meters * 100)} cm`;
  }
  if (meters < 1000) {
    return `${meters.toFixed(0)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
};

const getStartNodes = (plan?: FloorPlan): FloorNode[] => {
  if (!plan) {
    return [];
  }
  const candidates = Object.values(plan.nodes).filter(
    (node) => node.isDefaultStart || node.type === 'entrance' || node.type === 'intersection',
  );
  if (candidates.length > 0) {
    return candidates;
  }
  return Object.values(plan.nodes);
};

const getRoomById = (plan: FloorPlan | undefined, roomId: string): Room | undefined => {
  return plan?.rooms.find((room) => room.id === roomId);
};

export default function NavigateScreen() {
  const { floorPlans } = useFloorPlans();

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedStartNodeId, setSelectedStartNodeId] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [instructions, setInstructions] = useState<NavigationInstruction[]>([]);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [totalDistance, setTotalDistance] = useState<number | null>(null);

  const activePlan = useMemo<FloorPlan | undefined>(
    () => floorPlans.find((plan) => plan.id === selectedPlanId) ?? floorPlans[0],
    [floorPlans, selectedPlanId],
  );

  useEffect(() => {
    if (floorPlans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(floorPlans[0].id);
    }
  }, [floorPlans, selectedPlanId]);

  useEffect(() => {
    if (!activePlan) {
      return;
    }
    const startNodes = getStartNodes(activePlan);
    const defaultStart = startNodes.find((node) => node.id === activePlan.defaultStartId);
    setSelectedStartNodeId(defaultStart?.id ?? startNodes[0]?.id ?? null);
    setSelectedRoomId(activePlan.rooms[0]?.id ?? null);
    setInstructions([]);
    setTotalDistance(null);
    setActiveStepId(null);
    setErrorMessage(null);
    Speech.stop();
  }, [activePlan]);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const announce = useCallback((message: string) => {
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  const speakInstructions = useCallback((steps: NavigationInstruction[]) => {
    if (steps.length === 0) {
      return;
    }
    Speech.stop();
    const combined = steps.map((step) => step.text).join('. ');
    Speech.speak(combined, {
      rate: 0.95,
      pitch: 1.0,
      language: 'en-US',
    });
  }, []);

  const handleGenerateRoute = useCallback(() => {
    if (!activePlan || !selectedStartNodeId || !selectedRoomId) {
      setErrorMessage('Please select a floor plan, starting point, and destination room.');
      return;
    }

    const room = getRoomById(activePlan, selectedRoomId);
    if (!room) {
      setErrorMessage('Selected room could not be found in this floor plan.');
      return;
    }

    const pathResult = findShortestPath(activePlan, selectedStartNodeId, room.nodeId);
    if (!pathResult) {
      setErrorMessage('No accessible path found between the selected points. Please choose another start point.');
      announce('Route unavailable. Pick another start location.');
      return;
    }

    const nextInstructions = buildInstructions(activePlan, pathResult.path, room.nodeId);
    setInstructions(nextInstructions);
    setActiveStepId(nextInstructions[0]?.id ?? null);
    setTotalDistance(pathResult.totalDistanceMeters);
    setErrorMessage(null);

    announce(`Route ready. ${nextInstructions.length} steps found to reach ${room.name}.`);
    if (autoSpeak) {
      speakInstructions(nextInstructions);
    }
  }, [
    activePlan,
    selectedStartNodeId,
    selectedRoomId,
    autoSpeak,
    announce,
    speakInstructions,
  ]);

  const handleSelectInstruction = useCallback(
    (instruction: NavigationInstruction) => {
      setActiveStepId(instruction.id);
      announce(instruction.text);
      Speech.stop();
      Speech.speak(instruction.text, {
        rate: 0.95,
        pitch: 1.0,
        language: 'en-US',
      });
    },
    [announce],
  );

  const startNodes = useMemo(() => getStartNodes(activePlan), [activePlan]);
  const rooms = activePlan?.rooms ?? [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedView style={styles.section} lightColor="#F4F6FB" darkColor="#1C1C1E">
        <ThemedText type="title" style={styles.sectionHeading}>
          Indoor Navigation
        </ThemedText>
        <ThemedText style={styles.leadText}>
          Select a destination and follow audio-friendly guidance tailored for visually impaired
          travelers.
        </ThemedText>
      </ThemedView>

      <ThemedView style={styles.section} lightColor="#F4F6FB" darkColor="#1C1C1E">
        <ThemedText type="subtitle" style={styles.sectionHeading}>
          Campus Map
        </ThemedText>
        <View accessibilityRole="radiogroup">
          {floorPlans.map((plan) => (
            <OptionButton
              key={plan.id}
              label={`${plan.name}`}
              description={`${plan.building} · Floor ${plan.floor}`}
              isSelected={plan.id === selectedPlanId}
              onPress={() => setSelectedPlanId(plan.id)}
            />
          ))}
        </View>
        {activePlan && (
          <View style={styles.planMeta}>
            <ThemedText style={styles.metaText}>{activePlan.description}</ThemedText>
            <ThemedText style={styles.metaText}>
              Emergency exits: {activePlan.emergencyExits?.length ?? 0}
            </ThemedText>
          </View>
        )}
      </ThemedView>

      <ThemedView style={styles.section} lightColor="#F4F6FB" darkColor="#1C1C1E">
        <ThemedText type="subtitle" style={styles.sectionHeading}>
          Starting Point
        </ThemedText>
        <View accessibilityRole="radiogroup">
          {startNodes.map((node) => (
            <OptionButton
              key={node.id}
              label={node.label}
              description={node.description}
              isSelected={node.id === selectedStartNodeId}
              onPress={() => setSelectedStartNodeId(node.id)}
            />
          ))}
        </View>
      </ThemedView>

      <ThemedView style={styles.section} lightColor="#F4F6FB" darkColor="#1C1C1E">
        <ThemedText type="subtitle" style={styles.sectionHeading}>
          Destination Room
        </ThemedText>
        <View accessibilityRole="radiogroup">
          {rooms.map((room) => (
            <OptionButton
              key={room.id}
              label={room.name}
              description={room.description}
              isSelected={room.id === selectedRoomId}
              onPress={() => setSelectedRoomId(room.id)}
            />
          ))}
        </View>
      </ThemedView>

      <ThemedView style={styles.section} lightColor="#F4F6FB" darkColor="#1C1C1E">
        <View style={styles.toggleRow}>
          <ThemedText type="subtitle" style={styles.sectionHeading}>
            Auto voice guidance
          </ThemedText>
          <Switch
            value={autoSpeak}
            onValueChange={(value) => {
              setAutoSpeak(value);
              if (!value) {
                Speech.stop();
              }
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={handleGenerateRoute}
          style={styles.primaryButton}>
          <ThemedText type="defaultSemiBold" style={styles.primaryButtonText}>
            Generate Route
          </ThemedText>
        </Pressable>
        {errorMessage && <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>}
        {totalDistance !== null && (
          <ThemedText style={styles.metaText}>
            Total distance: {formatDistance(totalDistance)}
          </ThemedText>
        )}
      </ThemedView>

      {instructions.length > 0 && (
        <ThemedView style={styles.section} lightColor="#FFFFFF" darkColor="#121212">
          <ThemedText type="subtitle" style={styles.sectionHeading}>
            Step-by-step directions
          </ThemedText>
          {instructions.map((instruction) => {
            const isSelected = instruction.id === activeStepId;
            return (
              <Pressable
                key={instruction.id}
                accessibilityRole="button"
                accessibilityHint="Double tap to hear this step."
                onPress={() => handleSelectInstruction(instruction)}
                style={[styles.instructionCard, isSelected ? styles.instructionCardActive : undefined]}>
                <ThemedText type="defaultSemiBold" style={styles.instructionStep}>
                  Step {instruction.stepNumber}
                </ThemedText>
                <ThemedText style={styles.instructionText}>{instruction.text}</ThemedText>
                {instruction.distanceMeters && (
                  <ThemedText style={styles.instructionMeta}>
                    Distance: {formatDistance(instruction.distanceMeters)}
                  </ThemedText>
                )}
                {instruction.heading && (
                  <ThemedText style={styles.instructionMeta}>
                    Heading: {instruction.heading.toUpperCase()}
                  </ThemedText>
                )}
                {instruction.landmark && (
                  <ThemedText style={styles.instructionMeta}>
                    Landmark: {instruction.landmark}
                  </ThemedText>
                )}
                {instruction.tactileGuide && (
                  <ThemedText style={styles.instructionMeta}>
                    Tactile guide: {instruction.tactileGuide}
                  </ThemedText>
                )}
              </Pressable>
            );
          })}
        </ThemedView>
      )}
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
  leadText: {
    fontSize: 18,
    lineHeight: 26,
  },
  optionButton: {
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#343A40',
    paddingVertical: 16,
    paddingHorizontal: 18,
    marginBottom: 12,
    backgroundColor: '#111111',
  },
  optionButtonSelected: {
    borderColor: '#18A0FB',
    backgroundColor: '#1C1C1E',
  },
  optionLabel: {
    fontSize: 20,
    color: '#F7F7F7',
  },
  optionDescription: {
    fontSize: 16,
    color: '#D0D0D0',
    marginTop: 6,
  },
  planMeta: {
    gap: 8,
  },
  metaText: {
    fontSize: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryButton: {
    marginTop: 16,
    borderRadius: 14,
    backgroundColor: '#18A0FB',
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 20,
    color: '#040404',
    letterSpacing: 0.3,
  },
  errorText: {
    marginTop: 12,
    color: '#FF5A5F',
    fontSize: 16,
  },
  instructionCard: {
    backgroundColor: '#18181B',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 2,
    borderColor: '#2D2D31',
    gap: 8,
  },
  instructionCardActive: {
    borderColor: '#18A0FB',
  },
  instructionStep: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  instructionText: {
    fontSize: 18,
    color: '#FFFFFF',
    lineHeight: 28,
  },
  instructionMeta: {
    fontSize: 16,
    color: '#B9BBC6',
  },
});
