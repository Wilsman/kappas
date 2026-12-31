import { useMemo, useState } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { DEFAULT_GAME_MODE, type GameMode } from "@/utils/gameMode";
import { EndingSelector } from "./EndingSelector";
import { EndingFlowView } from "./EndingFlowView";
import { StorylineMapView } from "./StorylineMapView";
import { endingInfos } from "./endingData";
import {
  getRouteOptions,
  type RouteOption,
  type RouteSetup,
} from "./routeComparison";
import {
  loadRouteSetup,
  loadStorylineRoute,
  saveRouteSetup,
  saveStorylineRoute,
} from "./storylineRouteStorage";

type ViewMode = "selector" | "ending" | "fullMap";

interface StorylineContainerProps {
  completedNodes: Set<string>;
  onToggleNode: (id: string) => void;
  onBack?: () => void;
  viewMode?: ViewMode;
  selectedEndingId?: string | null;
  gameMode?: GameMode;
  onViewChange?: (view: ViewMode, endingId?: string | null) => void;
}

export function StorylineContainer({
  completedNodes,
  onToggleNode,
  onBack,
  viewMode: externalViewMode,
  selectedEndingId: externalSelectedEndingId,
  gameMode = DEFAULT_GAME_MODE,
  onViewChange,
}: StorylineContainerProps) {
  // Use URL-controlled state if provided, otherwise fall back to internal state
  const viewMode = externalViewMode || "selector";
  const selectedEndingId = externalSelectedEndingId || null;
  const [routeSetup, setRouteSetup] = useState(loadRouteSetup);
  const routeOptions = useMemo(
    () => getRouteOptions(routeSetup, gameMode),
    [routeSetup, gameMode]
  );

  const handleRouteSetupChange = (setup: RouteSetup) => {
    setRouteSetup(setup);
    saveRouteSetup(setup);
  };

  const handleSelectEnding = (endingId: string) => {
    if (onViewChange) {
      onViewChange("ending", endingId);
    }
  };

  const handleViewFullMap = () => {
    if (onViewChange) {
      onViewChange("fullMap");
    }
  };

  // Keep following the ending the player was just reading about
  const handleTraceEndingOnMap = () => {
    const ending = endingInfos.find((info) => info.id === selectedEndingId);
    if (ending) {
      saveStorylineRoute({
        ...loadStorylineRoute(),
        targetId: ending.endingNodeIds[0],
      });
    }
    handleViewFullMap();
  };

  const handleShowRoute = (option: RouteOption) => {
    saveStorylineRoute({
      targetId: option.ending.endingNodeIds[0],
      caseChoice: option.caseChoice,
    });
    handleViewFullMap();
  };

  const handleBackToSelector = () => {
    if (onViewChange) {
      onViewChange("selector");
    }
  };

  const handleBackFromFullMap = () => {
    if (onBack) {
      onBack();
    } else if (onViewChange) {
      onViewChange("selector");
    }
  };

  if (viewMode === "selector") {
    return (
      <div className="h-full min-h-0 w-full">
        <EndingSelector
          gameMode={gameMode}
          routeOptions={routeOptions}
          routeSetup={routeSetup}
          onRouteSetupChange={handleRouteSetupChange}
          onShowRoute={handleShowRoute}
          onSelectEnding={handleSelectEnding}
          onViewFullMap={handleViewFullMap}
        />
      </div>
    );
  }

  if (viewMode === "ending" && selectedEndingId) {
    return (
      <div className="h-full min-h-0 w-full">
        <ReactFlowProvider>
          <EndingFlowView
            endingId={selectedEndingId}
            onBack={handleBackToSelector}
            onNavigateToEnding={handleSelectEnding}
            onNavigateToFullMap={handleTraceEndingOnMap}
          />
        </ReactFlowProvider>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 w-full">
      <ReactFlowProvider>
        <StorylineMapView
          completedNodes={completedNodes}
          onToggleNode={onToggleNode}
          routeOptions={routeOptions}
          onBack={handleBackFromFullMap}
          onNavigateToEnding={handleSelectEnding}
          onCompareEndings={handleBackToSelector}
        />
      </ReactFlowProvider>
    </div>
  );
}
