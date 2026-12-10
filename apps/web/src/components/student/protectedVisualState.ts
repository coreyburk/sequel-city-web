import type { AttemptSnapshot, RuntimeQueryResponse } from "../../api/types";
import samuelBreakthroughAvatar from "../../assets/avatars/avatar-samuel-breakthrough-discovered.png";
import samuelConfirmedAvatar from "../../assets/avatars/avatar-samuel-confirmed-clue.png";
import samuelLeadUnlockedAvatar from "../../assets/avatars/avatar-samuel-lead-unlocked.png";
import samuelNeutralAvatar from "../../assets/avatars/avatar-samuel-mentor-neutral.png";
import samuelSkepticalAvatar from "../../assets/avatars/avatar-samuel-skeptical-misread.png";
import breakthroughScene from "../../assets/scenes/scene-breakthrough.png";
import crimeLedgerScene from "../../assets/scenes/scene-crime-ledger.png";
import misfireScene from "../../assets/scenes/scene-misfire.png";
import murderBoardScene from "../../assets/scenes/scene-murder-board.png";
import recordsVaultScene from "../../assets/scenes/scene-records-vault.png";
import briefingDeskScene from "../../assets/scenes/scene-samuel-briefing-desk.png";
import evidenceReviewScene from "../../assets/scenes/scene-samuel-evidence-board-review.png";

export type ProtectedSamuelVisualState =
  | "neutral"
  | "skeptical"
  | "confirmed"
  | "breakthrough"
  | "lead-unlocked";

export type ProtectedMomentumModifier = "building" | "caution" | "breakthrough";

export type ProtectedVisualState = {
  samuelVisualState: ProtectedSamuelVisualState;
  samuelAvatarSrc: string;
  momentumModifier: ProtectedMomentumModifier;
  studentScene: {
    visual: string;
    imageSrc: string;
    alt: string;
  };
};

export type ProtectedVisualStateInput = {
  activeView: "briefing" | "workbench" | "case-board";
  status: AttemptSnapshot["status"];
  completedCount: number;
  completionMode?: NonNullable<AttemptSnapshot["task"]>["completionMode"];
  hasVisibleError: boolean;
  workbenchResult?: RuntimeQueryResponse | null;
  workbenchFeedbackTone?: "success" | "advisory" | null;
  briefingSceneFallback?: { imageSrc: string; alt: string } | null;
};

// Pure presentation helper driven strictly from server-owned snapshot and current feedback.
export function deriveProtectedVisualState(
  input: ProtectedVisualStateInput
): ProtectedVisualState {
  const workbenchFeedback =
    input.activeView === "workbench" ? input.workbenchResult?.feedback : undefined;
  const workbenchFailed =
    input.activeView === "workbench" &&
    input.workbenchResult !== null &&
    input.workbenchResult !== undefined &&
    (!input.workbenchResult.success ||
      workbenchFeedback?.severity === "error" ||
      workbenchFeedback?.category === "blocked");

  if (input.hasVisibleError || workbenchFailed) {
    return {
      samuelVisualState: "skeptical",
      samuelAvatarSrc: samuelSkepticalAvatar,
      momentumModifier: "caution",
      studentScene: {
        visual: "misfire",
        imageSrc: misfireScene,
        alt: "Case records flagged for a second look under a desk lamp"
      }
    };
  }

  if (input.status === "completed") {
    return {
      samuelVisualState: "breakthrough",
      samuelAvatarSrc: samuelBreakthroughAvatar,
      momentumModifier: "breakthrough",
      studentScene:
        input.activeView === "case-board"
          ? {
              visual: "breakthrough",
              imageSrc: evidenceReviewScene,
              alt: "Completed case notes arranged on the evidence board"
            }
          : {
              visual: "breakthrough",
              imageSrc: breakthroughScene,
              alt: "Case dossier illuminated after completing the investigation"
            }
    };
  }

  if (input.activeView === "briefing") {
    return {
      samuelVisualState: "neutral",
      samuelAvatarSrc: samuelNeutralAvatar,
      momentumModifier: "building",
      studentScene: {
        visual: "briefing-desk",
        imageSrc: input.briefingSceneFallback?.imageSrc ?? briefingDeskScene,
        alt:
          input.briefingSceneFallback?.alt ??
          "Detective briefing desk with open case files"
      }
    };
  }

  if (input.activeView === "workbench") {
    if (workbenchFeedback?.evidence === "proved") {
      return {
        samuelVisualState: "lead-unlocked",
        samuelAvatarSrc: samuelLeadUnlockedAvatar,
        momentumModifier: "breakthrough",
        studentScene: {
          visual: "breakthrough",
          imageSrc: breakthroughScene,
          alt: "Freshly uncovered case trail illuminated on the detective desk"
        }
      };
    }

    if (
      input.workbenchFeedbackTone === "success" ||
      workbenchFeedback?.evidence === "ready-to-log"
    ) {
      return {
        samuelVisualState: "confirmed",
        samuelAvatarSrc: samuelConfirmedAvatar,
        momentumModifier: "building",
        studentScene: {
          visual: "records-vault",
          imageSrc: recordsVaultScene,
          alt: "Confirmed records filed in the city archive"
        }
      };
    }

    if (input.completedCount > 0) {
      return {
        samuelVisualState: "neutral",
        samuelAvatarSrc: samuelNeutralAvatar,
        momentumModifier: "building",
        studentScene: {
          visual: "records-vault",
          imageSrc: recordsVaultScene,
          alt: "City records archive open on the detective workbench"
        }
      };
    }

    return {
      samuelVisualState: "neutral",
      samuelAvatarSrc: samuelNeutralAvatar,
      momentumModifier: "building",
      studentScene: {
        visual: "crime-ledger",
        imageSrc: crimeLedgerScene,
        alt: "Crime ledger dossier under a desk lamp"
      }
    };
  }

  if (input.completionMode === "verify") {
    return {
      samuelVisualState: "lead-unlocked",
      samuelAvatarSrc: samuelLeadUnlockedAvatar,
      momentumModifier: "breakthrough",
      studentScene: {
        visual: "murder-board",
        imageSrc: murderBoardScene,
        alt: "Evidence board pinned with connected leads ready for theory review"
      }
    };
  }

  return {
    samuelVisualState: input.completedCount > 0 ? "confirmed" : "neutral",
    samuelAvatarSrc:
      input.completedCount > 0 ? samuelConfirmedAvatar : samuelNeutralAvatar,
    momentumModifier: "building",
    studentScene: {
      visual: "evidence-review",
      imageSrc: evidenceReviewScene,
      alt: "Case notes laid out for evidence review"
    }
  };
}
