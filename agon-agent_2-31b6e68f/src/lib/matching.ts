import type { DrawAuditResult, Participant, SecretAssignment } from '../types/santa';

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Validates all 7 mandatory Secret Santa assignment rules:
 * 1. Nobody receives themselves.
 * 2. Nobody receives someone from their own family.
 * 3. Every participant receives exactly one recipient.
 * 4. Every recipient is assigned exactly once.
 * 5. No duplicate recipients.
 * 6. All participants receive a valid Christmas friend.
 * 7. Complete bijection between givers and recipients.
 */
export function validateAssignments(
  participants: Participant[],
  assignments: SecretAssignment[],
): DrawAuditResult {
  const errors: string[] = [];
  const participantMap = new Map(participants.map((p) => [p.id, p]));
  const giverSet = new Set<string>();
  const recipientCounts = new Map<string, number>();

  let selfAssignments = 0;
  let sameFamilyAssignments = 0;

  for (const a of assignments) {
    const giver = participantMap.get(a.giverId);
    const recipient = participantMap.get(a.recipientId);

    if (!giver) {
      errors.push(`Unknown giver ID: ${a.giverId}`);
      continue;
    }
    if (!recipient) {
      errors.push(`Unknown recipient ID: ${a.recipientId}`);
      continue;
    }

    if (giverSet.has(a.giverId)) {
      errors.push(`Duplicate giver entry for participant ${giver.name}`);
    }
    giverSet.add(a.giverId);

    recipientCounts.set(a.recipientId, (recipientCounts.get(a.recipientId) ?? 0) + 1);

    if (a.giverId === a.recipientId) {
      selfAssignments++;
      errors.push(`Self-assignment detected for ${giver.name}`);
    } else if (giver.familyId === recipient.familyId) {
      sameFamilyAssignments++;
      errors.push(`Same-family assignment detected for ${giver.name} and ${recipient.name}`);
    }
  }

  let duplicateRecipients = 0;
  for (const [recipientId, count] of recipientCounts.entries()) {
    if (count > 1) {
      duplicateRecipients += count - 1;
      const p = participantMap.get(recipientId);
      errors.push(`Recipient ${p?.name ?? recipientId} assigned ${count} times`);
    }
  }

  let missingGivers = 0;
  let missingRecipients = 0;
  for (const p of participants) {
    if (!giverSet.has(p.id)) {
      missingGivers++;
      errors.push(`Participant ${p.name} has no assigned recipient`);
    }
    if (!recipientCounts.has(p.id)) {
      missingRecipients++;
      errors.push(`Participant ${p.name} is never assigned as a recipient`);
    }
  }

  const valid =
    participants.length > 0 &&
    assignments.length === participants.length &&
    selfAssignments === 0 &&
    sameFamilyAssignments === 0 &&
    duplicateRecipients === 0 &&
    missingGivers === 0 &&
    missingRecipients === 0 &&
    errors.length === 0;

  return {
    valid,
    totalParticipants: participants.length,
    totalAssignments: assignments.length,
    selfAssignments,
    sameFamilyAssignments,
    duplicateRecipients,
    missingGivers,
    missingRecipients,
    errors,
  };
}

/**
 * Generates a randomized valid perfect bipartite matching where:
 * - No participant is matched to themselves.
 * - No participant is matched to a member of their own family group.
 * - Every participant gives to exactly one recipient and receives from exactly one giver.
 *
 * Uses randomized vertex ordering + randomized adjacency lists with Kuhn's augmenting path algorithm,
 * guaranteeing a valid solution whenever Hall's Marriage Condition holds (max family size <= N / 2).
 */
export function generateConstrainedAssignments(
  participants: Participant[],
  maxAttempts = 100,
): SecretAssignment[] {
  if (participants.length < 2) {
    throw new Error('At least 2 participants are required for Secret Santa.');
  }

  const familyCounts = new Map<number, number>();
  for (const p of participants) {
    familyCounts.set(p.familyId, (familyCounts.get(p.familyId) ?? 0) + 1);
  }
  for (const [familyId, count] of familyCounts.entries()) {
    if (count > Math.floor(participants.length / 2)) {
      throw new Error(
        `Family ${familyId} has ${count} members out of ${participants.length}, making a no-same-family matching impossible.`,
      );
    }
  }

  const nowIso = new Date().toISOString();

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const givers = shuffleArray(participants);
    const adjacency = new Map<string, string[]>();

    for (const giver of givers) {
      const eligible = participants
        .filter((candidate) => candidate.id !== giver.id && candidate.familyId !== giver.familyId)
        .map((c) => c.id);
      adjacency.set(giver.id, shuffleArray(eligible));
    }

    // matchRight[recipientId] = giverId
    const matchRight = new Map<string, string>();

    const tryAugment = (giverId: string, visited: Set<string>): boolean => {
      const neighbors = adjacency.get(giverId) ?? [];
      for (const recipientId of neighbors) {
        if (visited.has(recipientId)) continue;
        visited.add(recipientId);

        const currentGiver = matchRight.get(recipientId);
        if (!currentGiver || tryAugment(currentGiver, visited)) {
          matchRight.set(recipientId, giverId);
          return true;
        }
      }
      return false;
    };

    let matchedCount = 0;
    for (const giver of givers) {
      if (tryAugment(giver.id, new Set<string>())) {
        matchedCount++;
      }
    }

    if (matchedCount === participants.length) {
      const assignments: SecretAssignment[] = [];
      for (const [recipientId, giverId] of matchRight.entries()) {
        assignments.push({
          giverId,
          recipientId,
          createdAt: nowIso,
          revealedAt: null,
        });
      }

      // Sort deterministically by participant order for tidy storage (matching itself is randomized)
      const orderIndex = new Map(participants.map((p, idx) => [p.id, idx]));
      assignments.sort((a, b) => (orderIndex.get(a.giverId) ?? 0) - (orderIndex.get(b.giverId) ?? 0));

      const audit = validateAssignments(participants, assignments);
      if (audit.valid) {
        return assignments;
      }
    }
  }

  throw new Error('Failed to generate a valid Secret Santa matching after maximum retries.');
}

/**
 * Returns the eligible recipients to display on the horizontal spinning wheel
 * for a given participant:
 * - Excludes themselves
 * - Excludes every member of their own family
 * - Excludes anyone already claimed/revealed by another participant's completed draw
 */
export function getEligibleRecipientsForWheel(
  giver: Participant,
  allParticipants: Participant[],
  claimedRecipientIds: Set<string>,
): Participant[] {
  const eligible = allParticipants.filter(
    (candidate) =>
      candidate.id !== giver.id &&
      candidate.familyId !== giver.familyId &&
      !claimedRecipientIds.has(candidate.id),
  );
  return shuffleArray(eligible);
}
